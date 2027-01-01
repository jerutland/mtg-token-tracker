import { TokenDefinition } from '../types';
import { extractScryfallImages, classifyTokenBehavior } from './scryfall-utils';

const SCRYFALL_API = 'https://api.scryfall.com';
const BATCH_SIZE = 75;
const RATE_LIMIT_DELAY_MS = 100;

interface ScryfallPart {
  object: string;
  id: string;
  component: string;
  name: string;
  type_line: string;
  uri: string;
}

interface ScryfallCardFace {
  name: string;
  type_line?: string;
  oracle_text?: string;
  colors?: string[];
  power?: string;
  toughness?: string;
  artist?: string;
  image_uris?: Record<string, string>;
}

export interface ScryfallCard {
  id: string;
  name: string;
  set?: string;
  set_name?: string;
  collector_number?: string;
  released_at?: string;
  layout?: string;
  type_line?: string;
  oracle_text?: string;
  colors?: string[];
  power?: string;
  toughness?: string;
  artist?: string;
  image_uris?: Record<string, string>;
  card_faces?: ScryfallCardFace[];
  all_parts?: ScryfallPart[];
}

export interface ScryfallTokenSet {
  code: string;
  parentCode: string;
  name: string;
  cardCount: number;
  releasedAt: string;
  iconSvgUri?: string;
}

export interface TokenArtPrinting {
  id: string;
  name: string;
  setCode: string;
  setName: string;
  collectorNumber?: string;
  releasedAt?: string;
  artist?: string;
  artUri: string;
  fullCardUri: string;
  power?: string;
  toughness?: string;
  colors: string[];
  typeLine: string;
  exactMatch?: boolean;
}

const SECTION_HEADERS = new Set([
  'commander',
  'deck',
  'mainboard',
  'sideboard',
  'companion',
  'maybeboard',
  'considering',
  'about',
  'tokens',
  'creatures',
  'artifacts',
  'enchantments',
  'instants',
  'sorceries',
  'planeswalkers',
  'battles',
  'lands',
]);

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Parse a plaintext decklist into unique card names (excludes sideboard/maybeboard by default)
 */
export function parseDecklist(decklist: string, excludeSideboard = true): string[] {
  const seen = new Set<string>();
  const names: string[] = [];
  let skippingSection = false;

  for (const rawLine of decklist.split('\n')) {
    let line = rawLine.trim();
    if (!line) continue;

    // Bracketed ManaBox headers like [COMMANDER], [CREATURES], [SIDEBOARD], [MAYBEBOARD]
    const bracketMatch = line.match(/^\[([^\]]+)\]$/);
    if (bracketMatch) {
      const section = bracketMatch[1].trim().toLowerCase();
      skippingSection =
        excludeSideboard &&
        (section.includes('sideboard') ||
          section.includes('maybeboard') ||
          section.includes('considering') ||
          section === 'tokens');
      continue;
    }

    // Comment headers like "// Sideboard" or "// Maybeboard"
    if (line.startsWith('//') || line.startsWith('#')) {
      const commentHeader = line.replace(/^[/#\s]+/, '').replace(/:$/, '').trim().toLowerCase();
      if (
        excludeSideboard &&
        (commentHeader === 'sideboard' ||
          commentHeader === 'maybeboard' ||
          commentHeader === 'considering')
      ) {
        skippingSection = true;
      } else if (commentHeader === 'mainboard' || commentHeader === 'deck' || commentHeader === 'commander') {
        skippingSection = false;
      }
      continue;
    }

    // Plain section headers like "Commander", "Deck:", "Sideboard:"
    const headerCandidate = line.replace(/:$/, '').toLowerCase();
    if (SECTION_HEADERS.has(headerCandidate)) {
      skippingSection =
        excludeSideboard &&
        (headerCandidate === 'sideboard' ||
          headerCandidate === 'maybeboard' ||
          headerCandidate === 'considering' ||
          headerCandidate === 'tokens');
      continue;
    }

    if (skippingSection) continue;

    // Skip "SB: 1 Card" lines when excluding sideboard
    if (/^sb:\s*/i.test(line)) {
      if (excludeSideboard) continue;
      line = line.replace(/^sb:\s*/i, '').trim();
    }

    // Strip leading count: "1 ", "9 ", "10x ", "4X "
    line = line.replace(/^\d+\s*x?\s+/i, '').trim();

    // Strip trailing set code, collector number, foil markers, category tags
    // e.g. "Sol Ring (CMM) 123 *F* #Ramp", "Sol Ring [CMM] 123", "Sol Ring <123> [CMM]"
    line = line.replace(/\s+<[^>]+>\s*.*$/, '').trim();
    line = line.replace(/\s+\([A-Za-z0-9]{2,8}\)(?:\s+.*)?$/, '').trim();
    line = line.replace(/\s+\[[A-Za-z0-9]{2,8}\](?:\s+.*)?$/, '').trim();
    line = line.replace(/\s+\*[A-Za-z]+\*.*$/, '').trim();
    line = line.replace(/\s+#.*$/, '').trim();

    if (!line) continue;

    const key = line.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      names.push(line);
    }
  }

  return names;
}

/**
 * Batch fetch cards from Scryfall /cards/collection by Scryfall UUIDs and/or card names
 * with fuzzy /cards/named fallback for unmatched card names.
 */
export async function batchFetchCards(
  cardNames: string[],
  scryfallIds: string[] = []
): Promise<{
  cards: ScryfallCard[];
  missingCards: string[];
}> {
  const cards: ScryfallCard[] = [];
  const notFoundNames: string[] = [];

  type Identifier = { id: string } | { name: string };
  const identifiers: Identifier[] = [];

  const uniqueIds = [...new Set(scryfallIds.filter(Boolean))];
  for (const id of uniqueIds) {
    identifiers.push({ id });
  }

  // Only query names if we don't already have Scryfall IDs covering them (or for mixed inputs)
  for (const name of cardNames) {
    if (name.trim()) identifiers.push({ name: name.trim() });
  }

  for (let i = 0; i < identifiers.length; i += BATCH_SIZE) {
    const chunk = identifiers.slice(i, i + BATCH_SIZE);
    const response = await fetch(`${SCRYFALL_API}/cards/collection`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ identifiers: chunk }),
    });

    if (!response.ok) {
      throw new Error(`Scryfall API error (${response.status}): ${response.statusText}`);
    }

    const payload = await response.json();
    if (Array.isArray(payload.data)) {
      cards.push(...payload.data);
    }
    if (Array.isArray(payload.not_found)) {
      for (const item of payload.not_found) {
        if (item?.name) notFoundNames.push(item.name);
      }
    }

    if (i + BATCH_SIZE < identifiers.length) {
      await delay(RATE_LIMIT_DELAY_MS);
    }
  }

  // Fallback: fuzzy lookup for cards not matched verbatim (e.g. split/adventure/typos)
  const missingCards: string[] = [];
  for (const name of notFoundNames) {
    await delay(RATE_LIMIT_DELAY_MS);
    try {
      const response = await fetch(
        `${SCRYFALL_API}/cards/named?fuzzy=${encodeURIComponent(name)}`,
        { headers: { Accept: 'application/json' } }
      );
      if (response.ok) {
        const card: ScryfallCard = await response.json();
        cards.push(card);
      } else {
        missingCards.push(name);
      }
    } catch {
      missingCards.push(name);
    }
  }

  return { cards, missingCards };
}

function getColorAccentHex(colors: string[]): string {
  if (colors.length > 1) return '#D4A843';
  switch (colors[0]) {
    case 'W':
      return '#E6D5B8';
    case 'U':
      return '#4A90E2';
    case 'B':
      return '#8B5CF6';
    case 'R':
      return '#E05252';
    case 'G':
      return '#34A863';
    default:
      return '#7C98B3';
  }
}

function getIconKey(
  behavior: TokenDefinition['behavior']
): TokenDefinition['iconKey'] {
  switch (behavior) {
    case 'creature':
      return 'swords';
    case 'tappable':
      return 'gem';
    case 'consumable':
    default:
      return 'coins';
  }
}

function extractOracleText(card: ScryfallCard): string {
  if (card.oracle_text) return card.oracle_text;
  if (card.card_faces && card.card_faces.length > 0) {
    return card.card_faces
      .map((f) => (f.oracle_text ? `${f.name}: ${f.oracle_text}` : f.name))
      .join('\n');
  }
  return '';
}

function extractColors(card: ScryfallCard): string[] {
  if (Array.isArray(card.colors) && card.colors.length > 0) return card.colors;
  if (card.card_faces && card.card_faces.length > 0) {
    const faceColors = new Set<string>();
    for (const face of card.card_faces) {
      for (const c of face.colors || []) faceColors.add(c);
    }
    return [...faceColors];
  }
  return [];
}

function toTokenDefinition(card: ScryfallCard): TokenDefinition {
  const { artUri, fullCardUri } = extractScryfallImages(card);
  const colors = extractColors(card);
  const oracleText = extractOracleText(card);
  const typeLine = card.type_line || card.card_faces?.[0]?.type_line || 'Token';
  const power = card.power ?? card.card_faces?.[0]?.power;
  const toughness = card.toughness ?? card.card_faces?.[0]?.toughness;
  const behavior = classifyTokenBehavior({
    ...card,
    type_line: typeLine,
    oracle_text: oracleText,
  });

  return {
    scryfallId: card.id,
    name: card.name,
    typeLine,
    oracleText,
    colors,
    accentHex: getColorAccentHex(colors),
    power,
    toughness,
    artUri,
    fullCardUri,
    artist: card.artist || card.card_faces?.[0]?.artist,
    setCode: card.set?.toUpperCase(),
    setName: card.set_name,
    behavior,
    iconKey: getIconKey(behavior),
  };
}

function getTokenSignature(token: TokenDefinition): string {
  const normalizedOracle = token.oracleText
    .replace(/\s+/g, ' ')
    .replace(/this artifact/gi, 'this token')
    .trim()
    .toLowerCase();

  return [
    token.name.toLowerCase(),
    token.typeLine.toLowerCase(),
    [...token.colors].sort().join(''),
    token.power ?? '',
    token.toughness ?? '',
    normalizedOracle,
  ].join('|');
}

/**
 * Extract all unique token parts from fetched deck cards and resolve their full Scryfall token data
 */
export async function processTokens(cards: ScryfallCard[]): Promise<TokenDefinition[]> {
  const tokenIds = new Set<string>();

  for (const card of cards) {
    if (!Array.isArray(card.all_parts)) continue;
    for (const part of card.all_parts) {
      if (part.component === 'token' && part.id) {
        tokenIds.add(part.id);
      }
    }
  }

  const uniqueIds = [...tokenIds];
  if (uniqueIds.length === 0) return [];

  const tokenCards: ScryfallCard[] = [];
  for (let i = 0; i < uniqueIds.length; i += BATCH_SIZE) {
    const chunk = uniqueIds.slice(i, i + BATCH_SIZE);
    const response = await fetch(`${SCRYFALL_API}/cards/collection`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        identifiers: chunk.map((id) => ({ id })),
      }),
    });

    if (!response.ok) {
      throw new Error(`Scryfall token fetch error (${response.status}): ${response.statusText}`);
    }

    const payload = await response.json();
    if (Array.isArray(payload.data)) {
      tokenCards.push(...payload.data);
    }

    if (i + BATCH_SIZE < uniqueIds.length) {
      await delay(RATE_LIMIT_DELAY_MS);
    }
  }

  const bySignature = new Map<string, TokenDefinition>();
  for (const card of tokenCards) {
    const def = toTokenDefinition(card);
    const sig = getTokenSignature(def);
    const existing = bySignature.get(sig);
    if (!existing || (!existing.artUri && def.artUri)) {
      bySignature.set(sig, def);
    }
  }

  return [...bySignature.values()].sort((a, b) => {
    const nameDiff = a.name.localeCompare(b.name);
    if (nameDiff !== 0) return nameDiff;
    const ptA = `${a.power ?? ''}/${a.toughness ?? ''}`;
    const ptB = `${b.power ?? ''}/${b.toughness ?? ''}`;
    return ptA.localeCompare(ptB);
  });
}

let cachedTokenSets: ScryfallTokenSet[] | null = null;
const cachedPrintingsByQuery = new Map<string, TokenArtPrinting[]>();

function cardToArtPrinting(card: ScryfallCard): TokenArtPrinting | null {
  const { artUri, fullCardUri } = extractScryfallImages(card);
  if (!artUri && !fullCardUri) return null;

  return {
    id: card.id,
    name: card.name,
    setCode: (card.set || '').toUpperCase(),
    setName: card.set_name || (card.set || '').toUpperCase(),
    collectorNumber: card.collector_number,
    releasedAt: card.released_at,
    artist: card.artist || card.card_faces?.[0]?.artist,
    artUri: artUri || fullCardUri,
    fullCardUri: fullCardUri || artUri,
    power: card.power ?? card.card_faces?.[0]?.power,
    toughness: card.toughness ?? card.card_faces?.[0]?.toughness,
    colors: extractColors(card),
    typeLine: card.type_line || card.card_faces?.[0]?.type_line || 'Token',
  };
}

async function fetchScryfallSearchAll(query: string, maxPages = 3): Promise<ScryfallCard[]> {
  const allCards: ScryfallCard[] = [];
  let nextUrl: string | null = `${SCRYFALL_API}/cards/search?${query}`;
  let page = 0;

  while (nextUrl && page < maxPages) {
    const response: Response = await fetch(nextUrl, { headers: { Accept: 'application/json' } });
    if (response.status === 404) {
      return [];
    }
    if (!response.ok) {
      throw new Error(`Scryfall search failed (${response.status})`);
    }
    const payload: {
      data?: ScryfallCard[];
      has_more?: boolean;
      next_page?: string;
    } = await response.json();
    if (Array.isArray(payload.data)) {
      allCards.push(...payload.data);
    }
    nextUrl = payload.has_more && payload.next_page ? payload.next_page : null;
    page += 1;
    if (nextUrl && page < maxPages) {
      await delay(RATE_LIMIT_DELAY_MS);
    }
  }

  return allCards;
}

/**
 * Fetch all official MTG token sets from Scryfall (cached in memory, newest first)
 */
export async function fetchScryfallTokenSets(): Promise<ScryfallTokenSet[]> {
  if (cachedTokenSets) return cachedTokenSets;

  const response = await fetch(`${SCRYFALL_API}/sets`, {
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Could not load Scryfall sets (${response.status})`);
  }

  const payload = await response.json();
  const rawSets = Array.isArray(payload.data) ? payload.data : [];

  const tokenSets: ScryfallTokenSet[] = rawSets
    .filter((s: any) => s.set_type === 'token' && (s.card_count || 0) > 0)
    .map((s: any) => ({
      code: String(s.code || '').toLowerCase(),
      parentCode: String(s.parent_set_code || s.code || '').toUpperCase(),
      name: String(s.name || '').replace(/\s+Tokens$/i, ''),
      cardCount: Number(s.card_count || 0),
      releasedAt: String(s.released_at || ''),
      iconSvgUri: s.icon_svg_uri,
    }))
    .sort((a: ScryfallTokenSet, b: ScryfallTokenSet) =>
      b.releasedAt.localeCompare(a.releasedAt)
    );

  cachedTokenSets = tokenSets;
  return tokenSets;
}

/**
 * Fetch all token printings belonging to a specific Scryfall token set (e.g. 'tblb', 'tltc')
 */
export async function fetchSetTokenPrintings(setCode: string): Promise<TokenArtPrinting[]> {
  const key = `set:${setCode.toLowerCase()}`;
  const cached = cachedPrintingsByQuery.get(key);
  if (cached) return cached;

  const cards = await fetchScryfallSearchAll(
    `q=${encodeURIComponent(`set:${setCode.toLowerCase()}`)}&unique=prints&order=set`,
    2
  );

  const printings = cards
    .map(cardToArtPrinting)
    .filter((p): p is TokenArtPrinting => p !== null);

  cachedPrintingsByQuery.set(key, printings);
  return printings;
}

function sameColors(a: string[], b: string[]): boolean {
  const sa = [...new Set(a || [])].sort().join('');
  const sb = [...new Set(b || [])].sort().join('');
  return sa === sb;
}

function sameStats(a: { power?: string; toughness?: string }, b: { power?: string; toughness?: string }): boolean {
  return (a.power || '') === (b.power || '') && (a.toughness || '') === (b.toughness || '');
}

/**
 * Fetch all alternate Scryfall art printings for a single token, prioritizing exact
 * stat & color matches first while keeping all art variants available.
 */
export async function fetchTokenArtPrintings(token: TokenDefinition): Promise<TokenArtPrinting[]> {
  const baseName = token.name.split(' // ')[0].trim();
  const cacheKey = `token:${baseName.toLowerCase()}|${token.power || ''}/${token.toughness || ''}|${[
    ...(token.colors || []),
  ]
    .sort()
    .join('')}`;

  const cached = cachedPrintingsByQuery.get(cacheKey);
  if (cached) return cached;

  const q = `is:token !"${baseName.replace(/"/g, '')}"`;
  const cards = await fetchScryfallSearchAll(
    `q=${encodeURIComponent(q)}&unique=art&order=released&dir=desc`,
    2
  );

  const printings = cards
    .map(cardToArtPrinting)
    .filter((p): p is TokenArtPrinting => p !== null)
    .map((p) => ({
      ...p,
      exactMatch: sameStats(token, p) && sameColors(token.colors, p.colors),
    }));

  // Exact gameplay matches first (newest -> oldest), then other art variants of the same name
  printings.sort((a, b) => {
    const exactDiff = (b.exactMatch ? 1 : 0) - (a.exactMatch ? 1 : 0);
    if (exactDiff !== 0) return exactDiff;
    const statsDiff = (sameStats(token, b) ? 1 : 0) - (sameStats(token, a) ? 1 : 0);
    if (statsDiff !== 0) return statsDiff;
    return (b.releasedAt || '').localeCompare(a.releasedAt || '');
  });

  cachedPrintingsByQuery.set(cacheKey, printings);
  return printings;
}

/**
 * Match a set's token printings onto a deck's tokens without changing scryfallId keys
 * (preserving live battlefield counts/combat states).
 */
export function applySetArtToDeckTokens(
  deckTokens: TokenDefinition[],
  setPrintings: TokenArtPrinting[]
): { updatedTokens: TokenDefinition[]; matchedCount: number } {
  let matchedCount = 0;

  const updatedTokens = deckTokens.map((token) => {
    const targetName = token.name.split(' // ')[0].trim().toLowerCase();
    const candidates = setPrintings.filter(
      (p) => p.name.split(' // ')[0].trim().toLowerCase() === targetName
    );
    if (candidates.length === 0) return token;

    // 1. Exact name + stats + colors
    let match = candidates.find(
      (p) => sameStats(token, p) && sameColors(token.colors, p.colors)
    );
    // 2. Exact name + stats (e.g. slightly different color/hybrid)
    if (!match) {
      match = candidates.find((p) => sameStats(token, p));
    }
    // 3. For non-creatures (Treasure, Food, Clue, Blood, Map), match by name
    if (!match && token.behavior !== 'creature') {
      match = candidates[0];
    }

    if (!match) return token;

    matchedCount += 1;
    return {
      ...token,
      artUri: match.artUri,
      fullCardUri: match.fullCardUri,
      artist: match.artist,
      setCode: match.setCode,
      setName: match.setName,
    };
  });

  return { updatedTokens, matchedCount };
}
