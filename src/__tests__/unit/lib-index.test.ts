import { describe, it, expect, vi } from 'vitest';
import {
  fetchTokensForDeck,
  importParsedDeck,
  importDeck,
  importDeckFromUrl,
  createSampleDeck,
} from '../../lib/index';

describe('lib/index', () => {
  it('returns null deck when parsed input has no cards', async () => {
    const res = await importParsedDeck({
      cardNames: [],
      scryfallIds: [],
      rawDecklist: '',
      source: 'text',
    });
    expect(res).toEqual({ deck: null, missingCards: [] });
  });

  it('imports deck from text, URL, and creates sample deck', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/api/deck-proxy')) {
        return {
          ok: true,
          json: async () => ({ body: '1 Dragon Fodder' }),
        } as Response;
      }
      if (url.includes('/cards/collection')) {
        return {
          ok: true,
          json: async () => ({
            data: [
              {
                id: 'c1',
                name: 'Dragon Fodder',
                all_parts: [
                  { object: 'related_card', id: 'tok1', component: 'token', name: 'Goblin', type_line: 'Token Creature — Goblin', uri: '' },
                ],
              },
            ],
            not_found: [],
          }),
        } as Response;
      }
      return { ok: true, json: async () => ({ data: [] }) } as Response;
    });

    const fetched = await fetchTokensForDeck(['Dragon Fodder']);
    expect(fetched.missingCards).toEqual([]);

    const imported = await importDeck('1 Dragon Fodder', 'My Goblins', 'manabox');
    expect(imported.deck?.name).toBe('My Goblins');
    expect(imported.deck?.source).toBe('manabox');

    const fromUrl = await importDeckFromUrl('https://www.mtggoldfish.com/deck/1234', 'Goldfish Goblins');
    expect(fromUrl.deck?.name).toBe('Goldfish Goblins');

    const sample = createSampleDeck('Test Sample', []);
    expect(sample.name).toBe('Test Sample');
    expect(sample.rawDecklist).toBe('Sample deck');
  });
});
