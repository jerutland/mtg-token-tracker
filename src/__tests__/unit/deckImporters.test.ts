import { describe, it, expect, vi, beforeEach } from 'vitest';

const capMocks = vi.hoisted(() => ({
  isNativePlatform: vi.fn(() => false),
  httpGet: vi.fn(),
}));

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: capMocks.isNativePlatform,
  },
  CapacitorHttp: {
    get: capMocks.httpGet,
  },
}));

import {
  detectDeckUrlProvider,
  extractCommanderName,
  isCsvDecklist,
  parseCsvDecklist,
  parseCockatriceXml,
  parseTextDecklist,
  fetchDeckFromUrl,
} from '../../lib/deckImporters';

const UUID_1 = '11111111-2222-3333-4444-555555555555';
const UUID_2 = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';

describe('deckImporters', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    capMocks.isNativePlatform.mockReset().mockReturnValue(false);
    capMocks.httpGet.mockReset();
  });

  describe('detectDeckUrlProvider', () => {
    it('detects all supported providers and rejects unknown/invalid URLs', () => {
      expect(detectDeckUrlProvider('https://archidekt.com/decks/123456/baylen')).toBe('archidekt');
      expect(detectDeckUrlProvider('https://www.moxfield.com/decks/AbCd_123-x')).toBe('moxfield');
      expect(detectDeckUrlProvider('https://deckstats.net/decks/123/456-my-deck')).toBe('deckstats');
      expect(detectDeckUrlProvider('https://www.mtggoldfish.com/deck/999999')).toBe('mtggoldfish');
      expect(detectDeckUrlProvider('https://manabox.app/decks/abc123')).toBe('manabox');
      expect(detectDeckUrlProvider('https://example.com/decks/123')).toBeNull();
      expect(detectDeckUrlProvider('not a url')).toBeNull();
    });
  });

  describe('extractCommanderName', () => {
    it('extracts commander from ManaBox and comment headers', () => {
      expect(
        extractCommanderName('[COMMANDER]\n1 Baylen, the Haymaker (BLB) 205\n[CREATURES]\n1 Llanowar Elves')
      ).toBe('Baylen, the Haymaker');
      expect(extractCommanderName('// Commander\n\n1 Jetmir, Nexus of Revels')).toBe(
        'Jetmir, Nexus of Revels'
      );
      expect(extractCommanderName('[COMMANDER]\n[CREATURES]\n1 Elf')).toBeUndefined();
      expect(extractCommanderName('1 Forest\n1 Plains')).toBeUndefined();
    });
  });

  describe('CSV & Cockatrice & Text parsing', () => {
    it('detects and parses ManaBox RFC-4180 CSV with BOM, quoted commas, Scryfall IDs, and sideboard filtering', () => {
      const csv = `\uFEFFName,Set code,Quantity,Scryfall ID,ManaBox ID,Board\r\n"Baylen, the Haymaker",BLB,1,${UUID_1},100,mainboard\r\n"Cadira, ""Caller""",CLB,1,not-a-uuid,101,mainboard\r\nFarewell,NEO,1,${UUID_2},102,sideboard\r\n`;

      expect(isCsvDecklist(csv)).toBe(true);
      expect(isCsvDecklist('1 Sol Ring\n1 Forest')).toBe(false);

      const parsed = parseCsvDecklist(csv, 'baylen_tokens.csv', true);
      expect(parsed.source).toBe('manabox');
      expect(parsed.suggestedName).toBe('baylen tokens');
      expect(parsed.scryfallIds).toEqual([UUID_1]);
      expect(parsed.cardNames).toEqual(['Cadira, "Caller"']);

      // Include sideboard
      const withSb = parseCsvDecklist(csv, undefined, false);
      expect(withSb.scryfallIds).toEqual([UUID_1, UUID_2]);

      // Empty CSV (< 2 rows)
      expect(parseCsvDecklist('Name,Quantity').cardNames).toEqual([]);
    });

    it('parses Cockatrice .cod XML files', () => {
      const xml = `<?xml version="1.0" encoding="UTF-8"?>
      <cockatrice_deck version="1">
        <deckname>Token Army</deckname>
        <zone name="main">
          <card number="1" name="Baylen, the Haymaker"/>
          <card number="1" name="Dragon Fodder"/>
          <card number="1" name="dragon fodder"/>
        </zone>
        <zone name="side">
          <card number="1" name="Rest in Peace"/>
        </zone>
      </cockatrice_deck>`;

      const parsed = parseCockatriceXml(xml, 'fallback.cod');
      expect(parsed.suggestedName).toBe('Token Army');
      expect(parsed.cardNames).toEqual(['Baylen, the Haymaker', 'Dragon Fodder']);
      expect(parsed.source).toBe('file');
    });

    it('auto-detects CSV, XML, ManaBox text, file text, and plain text in parseTextDecklist', () => {
      const manabox = '[COMMANDER]\n1 Baylen, the Haymaker (BLB) 205\n[CREATURES]\n1 Raise the Alarm';
      const p1 = parseTextDecklist(manabox);
      expect(p1.source).toBe('manabox');
      expect(p1.suggestedName).toBe('Baylen, the Haymaker');

      const p2 = parseTextDecklist('1 Forest\n1 Plains', 'my_deck.txt');
      expect(p2.source).toBe('file');
      expect(p2.suggestedName).toBe('my deck');

      const p3 = parseTextDecklist('1 Forest\n1 Plains');
      expect(p3.source).toBe('text');

      const pCsv = parseTextDecklist('Card Name,Quantity,Scryfall ID\nSol Ring,1,' + UUID_1);
      expect(pCsv.scryfallIds).toEqual([UUID_1]);

      const pXml = parseTextDecklist('<cockatrice_deck><card name="Sol Ring"/></cockatrice_deck>', 'a.cod');
      expect(pXml.cardNames).toEqual(['Sol Ring']);
    });
  });

  describe('fetchDeckFromUrl', () => {
    it('rejects ManaBox URLs and unsupported URLs with helpful errors', async () => {
      await expect(fetchDeckFromUrl('https://manabox.app/decks/xyz')).rejects.toThrow(/ManaBox share links/i);
      await expect(fetchDeckFromUrl('https://google.com')).rejects.toThrow(/Unsupported URL/i);
    });

    it('parses Archidekt, Moxfield, Deckstats, and MTGGoldfish over web proxy', async () => {
      capMocks.isNativePlatform.mockReturnValue(false);

      // Archidekt
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          body: JSON.stringify({
            name: 'Archidekt Baylen',
            categories: [{ name: 'Maybeboard', includedInDeck: false }],
            cards: [
              { quantity: 1, categories: ['Commander'], card: { uid: UUID_1, oracleCard: { name: 'Baylen, the Haymaker' } } },
              { quantity: 1, categories: ['Tokens'], card: { uid: 'bad', oracleCard: { name: 'Dragon Fodder' } } },
              { quantity: 1, categories: ['Maybeboard'], card: { uid: UUID_2, oracleCard: { name: 'Excluded' } } },
            ],
          }),
        }),
      } as Response);

      const arch = await fetchDeckFromUrl('https://archidekt.com/decks/123456/baylen');
      expect(arch.suggestedName).toBe('Archidekt Baylen');
      expect(arch.scryfallIds).toEqual([UUID_1]);
      expect(arch.cardNames).toEqual(['Dragon Fodder']);

      // Moxfield
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          body: JSON.stringify({
            name: 'Moxfield Tokens',
            boards: {
              commanders: { cards: { a: { quantity: 1, card: { scryfall_id: UUID_1, name: 'Baylen' } } } },
              mainboard: { cards: { b: { quantity: 2, card: { scryfall_id: 'none', name: 'Raise the Alarm' } } } },
            },
          }),
        }),
      } as Response);

      const mox = await fetchDeckFromUrl('https://www.moxfield.com/decks/AbCd123');
      expect(mox.suggestedName).toBe('Moxfield Tokens');
      expect(mox.scryfallIds).toEqual([UUID_1]);
      expect(mox.cardNames).toEqual(['Raise the Alarm']);

      // Deckstats
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: true,
        json: async () => ({ body: '1 Dragon Fodder\n1 Raise the Alarm' }),
      } as Response);

      const ds = await fetchDeckFromUrl('https://deckstats.net/decks/12/34-baylen-tokens');
      expect(ds.suggestedName).toBe('Baylen Tokens');
      expect(ds.cardNames).toEqual(['Dragon Fodder', 'Raise the Alarm']);

      // MTGGoldfish
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: true,
        json: async () => ({ body: '1 Secure the Wastes' }),
      } as Response);

      const gf = await fetchDeckFromUrl('https://www.mtggoldfish.com/deck/999888');
      expect(gf.suggestedName).toBe('MTGGoldfish Deck');
      expect(gf.cardNames).toEqual(['Secure the Wastes']);

      // Proxy error
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: 'Private deck' }),
      } as Response);
      await expect(fetchDeckFromUrl('https://archidekt.com/decks/123')).rejects.toThrow('Private deck');
    });

    it('uses CapacitorHttp on native platform and handles 403 / non-2xx errors', async () => {
      capMocks.isNativePlatform.mockReturnValue(true);

      capMocks.httpGet.mockResolvedValueOnce({
        status: 200,
        data: { name: 'Native Archidekt', cards: [] },
        headers: {},
        url: '',
      });
      const res = await fetchDeckFromUrl('https://archidekt.com/decks/555');
      expect(res.suggestedName).toBe('Native Archidekt');

      capMocks.httpGet.mockResolvedValueOnce({
        status: 403,
        data: '',
        headers: {},
        url: '',
      });
      await expect(fetchDeckFromUrl('https://moxfield.com/decks/xyz')).rejects.toThrow(/blocked automated fetch/i);

      capMocks.httpGet.mockResolvedValueOnce({
        status: 404,
        data: '',
        headers: {},
        url: '',
      });
      await expect(fetchDeckFromUrl('https://www.mtggoldfish.com/deck/123')).rejects.toThrow(/HTTP 404/);
    });
  });
});
