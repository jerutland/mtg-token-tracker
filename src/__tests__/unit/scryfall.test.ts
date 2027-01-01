import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  parseDecklist,
  batchFetchCards,
  processTokens,
  fetchScryfallTokenSets,
  fetchSetTokenPrintings,
  fetchTokenArtPrintings,
  applySetArtToDeckTokens,
  type ScryfallCard,
} from '../../lib/scryfall';
import type { TokenDefinition } from '../../types';

function makeResponse(body: unknown, ok = true, status = 200, statusText = 'OK'): Response {
  return {
    ok,
    status,
    statusText,
    json: async () => body,
  } as Response;
}

describe('scryfall', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('parseDecklist', () => {
    it('parses ManaBox sections, strips set/collector/foil/tags, and skips sideboard/maybeboard/tokens', () => {
      const list = `
        [COMMANDER]
        1 Baylen, the Haymaker (BLB) 205 *F* #Commander

        [CREATURES]
        1 Cadira, Caller of the Small [CLB] 269
        4x Sol Ring <123> [CMM]
        1 sol ring

        // Sideboard
        1 Rest in Peace
        // Mainboard
        1 Dragon Fodder

        Sideboard:
        1 Farewell

        [MAYBEBOARD]
        1 Anointed Procession

        [TOKENS]
        1 Rabbit

        Deck:
        SB: 1 Stony Silence
        1 Raise the Alarm #Tokens
      `;

      expect(parseDecklist(list, true)).toEqual([
        'Baylen, the Haymaker',
        'Cadira, Caller of the Small',
        'Sol Ring',
        'Dragon Fodder',
        'Raise the Alarm',
      ]);

      // When excludeSideboard is false, SB lines and sideboard sections are included
      const withSideboard = parseDecklist(list, false);
      expect(withSideboard).toContain('Rest in Peace');
      expect(withSideboard).toContain('Farewell');
      expect(withSideboard).toContain('Stony Silence');
    });

    it('handles plain comment headers and empty lines gracefully', () => {
      expect(parseDecklist('\n# Comment\n// Commander\n1 Krenko, Mob Boss\n\n')).toEqual([
        'Krenko, Mob Boss',
      ]);
    });
  });

  describe('batchFetchCards', () => {
    it('batches >75 identifiers, falls back to fuzzy lookup, and reports missing cards', async () => {
      const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
        const url = String(input);
        if (url.endsWith('/cards/collection')) {
          return makeResponse({
            data: [{ id: 'c1', name: 'Card 1' }],
            not_found: [{ name: 'Typo Card' }, { name: 'Nonexistent Card' }],
          });
        }
        if (url.includes('fuzzy=Typo')) {
          return makeResponse({ id: 'c-fuzzy', name: 'Typo Card Fixed' });
        }
        return makeResponse({}, false, 404, 'Not Found');
      });

      const names = Array.from({ length: 76 }, (_, i) => `Card ${i + 1}`);
      const res = await batchFetchCards(names, ['uuid-1', 'uuid-1']);

      expect(res.cards.some((c) => c.id === 'c-fuzzy')).toBe(true);
      expect(res.missingCards).toContain('Nonexistent Card');
      expect(fetchMock).toHaveBeenCalled();
    });

    it('throws on Scryfall collection HTTP error and handles network failure on fuzzy fallback', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        makeResponse({}, false, 500, 'Server Error')
      );
      await expect(batchFetchCards(['Sol Ring'])).rejects.toThrow('Scryfall API error (500)');

      vi.spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(makeResponse({ data: [], not_found: [{ name: 'Broken Card' }] }))
        .mockRejectedValueOnce(new Error('network down'));

      const res = await batchFetchCards(['Broken Card']);
      expect(res.missingCards).toEqual(['Broken Card']);
    });
  });

  describe('processTokens', () => {
    it('returns empty array when no token parts exist', async () => {
      expect(await processTokens([{ id: '1', name: 'Forest' }])).toEqual([]);
    });

    it('fetches, deduplicates by gameplay signature, handles double-faced tokens, and sorts', async () => {
      const deckCards: ScryfallCard[] = [
        {
          id: 'card-a',
          name: 'Generator A',
          all_parts: [
            { object: 'related_card', id: 'tok-rabbit-1', component: 'token', name: 'Rabbit', type_line: 'Token Creature', uri: '' },
            { object: 'related_card', id: 'tok-rabbit-2', component: 'token', name: 'Rabbit', type_line: 'Token Creature', uri: '' },
            { object: 'related_card', id: 'tok-angel', component: 'token', name: 'Angel', type_line: 'Token Creature', uri: '' },
            { object: 'related_card', id: 'tok-treasure', component: 'token', name: 'Treasure', type_line: 'Token Artifact', uri: '' },
            { object: 'related_card', id: 'tok-powerstone', component: 'token', name: 'Powerstone', type_line: 'Token Artifact', uri: '' },
            { object: 'related_card', id: 'tok-dfc', component: 'token', name: 'Incubator // Phyrexian', type_line: 'Token Artifact', uri: '' },
            { object: 'related_card', id: 'not-token', component: 'combo_piece', name: 'Other', type_line: 'Instant', uri: '' },
          ],
        },
      ];

      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        makeResponse({
          data: [
            // Duplicate Rabbit without art first, then with art — should keep art
            {
              id: 'tok-rabbit-1',
              name: 'Rabbit',
              type_line: 'Token Creature — Rabbit',
              colors: ['W'],
              power: '1',
              toughness: '1',
              set: 'tblb',
              set_name: 'Bloomburrow Tokens',
            },
            {
              id: 'tok-rabbit-2',
              name: 'Rabbit',
              type_line: 'Token Creature — Rabbit',
              colors: ['W'],
              power: '1',
              toughness: '1',
              image_uris: { art_crop: 'https://img/rabbit.jpg', large: 'https://img/rabbit-full.jpg' },
              artist: 'Artist A',
              set: 'tblb',
              set_name: 'Bloomburrow Tokens',
            },
            {
              id: 'tok-angel',
              name: 'Angel',
              type_line: 'Token Creature — Angel',
              oracle_text: 'Flying',
              colors: ['W', 'R'],
              power: '4',
              toughness: '4',
              image_uris: { art_crop: 'https://img/angel.jpg' },
            },
            {
              id: 'tok-treasure',
              name: 'Treasure',
              type_line: 'Token Artifact — Treasure',
              oracle_text: '{T}, Sacrifice this artifact: Add one mana.',
              colors: [],
              image_uris: { art_crop: 'https://img/treasure.jpg' },
            },
            {
              id: 'tok-powerstone',
              name: 'Powerstone',
              type_line: 'Token Artifact — Powerstone',
              oracle_text: '{T}: Add {C}.',
              colors: ['U'],
            },
            {
              id: 'tok-dfc',
              name: 'Incubator // Phyrexian',
              card_faces: [
                { name: 'Incubator', type_line: 'Token Artifact — Incubator', oracle_text: '{2}: Transform.', colors: ['B'], artist: 'DFC Art' },
                { name: 'Phyrexian', type_line: 'Token Artifact Creature — Phyrexian', colors: ['G'], power: '0', toughness: '0' },
              ],
            },
          ],
        })
      );

      const tokens = await processTokens(deckCards);
      expect(tokens.map((t) => t.name)).toEqual([
        'Angel',
        'Incubator // Phyrexian',
        'Powerstone',
        'Rabbit',
        'Treasure',
      ]);
      const rabbit = tokens.find((t) => t.name === 'Rabbit')!;
      expect(rabbit.artUri).toBe('https://img/rabbit.jpg');
      expect(rabbit.setCode).toBe('TBLB');
      expect(tokens.find((t) => t.name === 'Powerstone')?.behavior).toBe('tappable');
      expect(tokens.find((t) => t.name === 'Treasure')?.behavior).toBe('consumable');
    });

    it('throws when token collection request fails', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(makeResponse({}, false, 503, 'Down'));
      await expect(
        processTokens([
          {
            id: 'c1',
            name: 'A',
            all_parts: [{ object: 'related_card', id: 't1', component: 'token', name: 'T', type_line: 'Token', uri: '' }],
          },
        ])
      ).rejects.toThrow('Scryfall token fetch error (503)');
    });
  });

  describe('token sets and art printings', () => {
    it('fetches and caches token sets from Scryfall', async () => {
      const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        makeResponse({
          data: [
            { code: 'tblb', parent_set_code: 'blb', name: 'Bloomburrow Tokens', set_type: 'token', card_count: 25, released_at: '2024-08-02' },
            { code: 'blb', name: 'Bloomburrow', set_type: 'expansion', card_count: 280, released_at: '2024-08-02' },
            { code: 'tltc', parent_set_code: 'ltc', name: 'LOTR Tokens', set_type: 'token', card_count: 20, released_at: '2023-06-23' },
          ],
        })
      );

      const sets1 = await fetchScryfallTokenSets();
      const sets2 = await fetchScryfallTokenSets();
      expect(sets1).toHaveLength(2);
      expect(sets1[0].code).toBe('tblb');
      expect(sets1[0].name).toBe('Bloomburrow');
      expect(sets2).toBe(sets1);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('fetches set printings and per-token art printings with exact-match sorting', async () => {
      vi.spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(
          makeResponse({
            has_more: true,
            next_page: 'https://api.scryfall.com/cards/search?page=2',
            data: [
              {
                id: 'p1',
                name: 'Rabbit',
                set: 'tblb',
                set_name: 'Bloomburrow Tokens',
                power: '1',
                toughness: '1',
                colors: ['W'],
                image_uris: { art_crop: 'https://img/r1.jpg', large: 'https://img/r1-f.jpg' },
              },
            ],
          })
        )
        .mockResolvedValueOnce(
          makeResponse({
            has_more: false,
            data: [
              {
                id: 'p2',
                name: 'Treasure',
                set: 'tblb',
                set_name: 'Bloomburrow Tokens',
                colors: [],
                image_uris: { art_crop: 'https://img/tr1.jpg', large: 'https://img/tr1-f.jpg' },
              },
            ],
          })
        );

      const setPrintings = await fetchSetTokenPrintings('tblb');
      expect(setPrintings).toHaveLength(2);

      // Cached hit
      const cachedSet = await fetchSetTokenPrintings('tblb');
      expect(cachedSet).toBe(setPrintings);

      const rabbitToken: TokenDefinition = {
        scryfallId: 'orig-rabbit',
        name: 'Rabbit',
        typeLine: 'Token Creature — Rabbit',
        oracleText: '',
        colors: ['W'],
        power: '1',
        toughness: '1',
        artUri: 'https://img/old.jpg',
        fullCardUri: 'https://img/old-full.jpg',
        behavior: 'creature',
      };

      const treasureToken: TokenDefinition = {
        scryfallId: 'orig-treasure',
        name: 'Treasure',
        typeLine: 'Token Artifact — Treasure',
        oracleText: '{T}, Sacrifice this artifact: Add one mana.',
        colors: [],
        artUri: 'https://img/old-t.jpg',
        fullCardUri: 'https://img/old-tf.jpg',
        behavior: 'consumable',
      };

      const unmatchedToken: TokenDefinition = {
        scryfallId: 'orig-dragon',
        name: 'Dragon',
        typeLine: 'Token Creature — Dragon',
        oracleText: 'Flying',
        colors: ['R'],
        power: '5',
        toughness: '5',
        artUri: 'https://img/d.jpg',
        fullCardUri: 'https://img/df.jpg',
        behavior: 'creature',
      };

      const { updatedTokens, matchedCount } = applySetArtToDeckTokens(
        [rabbitToken, treasureToken, unmatchedToken],
        setPrintings
      );
      expect(matchedCount).toBe(2);
      expect(updatedTokens[0].scryfallId).toBe('orig-rabbit'); // ID preserved!
      expect(updatedTokens[0].artUri).toBe('https://img/r1.jpg');
      expect(updatedTokens[1].artUri).toBe('https://img/tr1.jpg');
      expect(updatedTokens[2].artUri).toBe('https://img/d.jpg');

      // Per-token art printings
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        makeResponse({
          has_more: false,
          data: [
            {
              id: 'alt-off',
              name: 'Rabbit',
              set: 'toth',
              set_name: 'Other Tokens',
              released_at: '2025-01-01',
              power: '2',
              toughness: '2',
              colors: ['G'],
              image_uris: { art_crop: 'https://img/off.jpg' },
            },
            {
              id: 'alt-exact',
              name: 'Rabbit',
              set: 'tblb',
              set_name: 'Bloomburrow Tokens',
              released_at: '2024-08-02',
              power: '1',
              toughness: '1',
              colors: ['W'],
              image_uris: { art_crop: 'https://img/exact.jpg' },
            },
          ],
        })
      );

      const tokenArts = await fetchTokenArtPrintings(rabbitToken);
      expect(tokenArts[0].id).toBe('alt-exact');
      expect(tokenArts[0].exactMatch).toBe(true);
      expect(tokenArts[1].id).toBe('alt-off');

      // 404 returns empty array gracefully
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(makeResponse({}, false, 404, 'Not Found'));
      const missingArts = await fetchTokenArtPrintings(unmatchedToken);
      expect(missingArts).toEqual([]);
    });
  });
});
