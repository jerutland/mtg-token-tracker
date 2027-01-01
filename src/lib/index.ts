import { TokenDefinition, Deck, DeckSource } from '../types';
import { parseDecklist, batchFetchCards, processTokens } from './scryfall';
import { extractScryfallImages, classifyTokenBehavior } from './scryfall-utils';
import {
  ParsedDeckInput,
  parseTextDecklist,
  fetchDeckFromUrl,
  detectDeckUrlProvider,
  extractCommanderName,
} from './deckImporters';

export {
  parseDecklist,
  batchFetchCards,
  processTokens,
  extractScryfallImages,
  classifyTokenBehavior,
  parseTextDecklist,
  fetchDeckFromUrl,
  detectDeckUrlProvider,
  extractCommanderName,
};
export type { ParsedDeckInput };

/**
 * Fetch all tokens for a list of card names and/or Scryfall IDs
 */
export async function fetchTokensForDeck(
  cardNames: string[],
  scryfallIds: string[] = []
): Promise<{
  tokens: TokenDefinition[];
  missingCards: string[];
}> {
  const { cards, missingCards } = await batchFetchCards(cardNames, scryfallIds);
  const tokens = await processTokens(cards);
  return { tokens, missingCards };
}

/**
 * Build a Deck from any ParsedDeckInput (text, CSV, file, or URL)
 */
export async function importParsedDeck(
  parsed: ParsedDeckInput,
  deckNameOverride?: string
): Promise<{
  deck: Deck | null;
  missingCards: string[];
}> {
  if (parsed.cardNames.length === 0 && parsed.scryfallIds.length === 0) {
    return { deck: null, missingCards: [] };
  }

  const { tokens, missingCards } = await fetchTokensForDeck(
    parsed.cardNames,
    parsed.scryfallIds
  );

  const deck: Deck = {
    id: Date.now().toString(),
    name: deckNameOverride?.trim() || parsed.suggestedName || 'Untitled Deck',
    rawDecklist: parsed.rawDecklist,
    tokens,
    createdAt: Date.now(),
    source: parsed.source,
    sourceUrl: parsed.sourceUrl,
  };

  return { deck, missingCards };
}

/**
 * Parse plaintext decklist and fetch all tokens from Scryfall
 */
export async function importDeck(
  decklist: string,
  deckName?: string,
  sourceOverride?: DeckSource
): Promise<{
  deck: Deck | null;
  missingCards: string[];
}> {
  const parsed = parseTextDecklist(decklist);
  if (sourceOverride) parsed.source = sourceOverride;
  return importParsedDeck(parsed, deckName);
}

/**
 * Fetch deck directly from a supported deck URL (Archidekt, Moxfield, Deckstats, MTGGoldfish)
 * and resolve all tokens from Scryfall.
 */
export async function importDeckFromUrl(
  url: string,
  deckNameOverride?: string
): Promise<{
  deck: Deck | null;
  missingCards: string[];
}> {
  const parsed = await fetchDeckFromUrl(url);
  return importParsedDeck(parsed, deckNameOverride);
}

/**
 * Parse and store a deck with sample data for testing
 */
export function createSampleDeck(deckName: string, tokens: TokenDefinition[]): Deck {
  return {
    id: Date.now().toString(),
    name: deckName,
    rawDecklist: 'Sample deck',
    tokens,
    createdAt: Date.now(),
  };
}
