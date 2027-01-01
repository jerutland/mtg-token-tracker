import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { DeckSource } from '../types';
import { parseDecklist } from './scryfall';

export interface ParsedDeckInput {
  suggestedName?: string;
  cardNames: string[];
  scryfallIds: string[];
  rawDecklist: string;
  source: DeckSource;
  sourceUrl?: string;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Detect whether a string is a supported deck URL
 */
export function detectDeckUrlProvider(input: string): DeckSource | null {
  let parsed: URL;
  try {
    parsed = new URL(input.trim());
  } catch {
    return null;
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
  if (host === 'archidekt.com' && /\/decks\/\d+/.test(parsed.pathname)) return 'archidekt';
  if (host === 'moxfield.com' && /\/decks\/[A-Za-z0-9_-]+/.test(parsed.pathname)) return 'moxfield';
  if (host === 'deckstats.net' && /\/decks\/\d+\//.test(parsed.pathname)) return 'deckstats';
  if (host === 'mtggoldfish.com' && /\/deck\/\d+/.test(parsed.pathname)) return 'mtggoldfish';
  if (host === 'manabox.app' && /\/decks\//.test(parsed.pathname)) return 'manabox';
  return null;
}

/**
 * Extract commander name from ManaBox / Moxfield / Archidekt plaintext exports
 */
export function extractCommanderName(text: string): string | undefined {
  const lines = text.split('\n').map((l) => l.trim());
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^(\[commander\]|commander:?|\/\/\s*commander)$/i.test(line)) {
      for (let j = i + 1; j < lines.length; j++) {
        const next = lines[j];
        if (!next) continue;
        if (next.startsWith('[') || next.startsWith('//')) break;
        const parsed = parseDecklist(next, false);
        if (parsed[0]) return parsed[0];
        break;
      }
    }
  }
  return undefined;
}

/**
 * RFC-4180 compliant CSV parser (handles quoted commas like "Baylen, the Haymaker")
 */
function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const char = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(field.trim());
      field = '';
    } else if (char === '\r' && next === '\n') {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = '';
      i++;
    } else if (char === '\n' || char === '\r') {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    if (row.some((cell) => cell.length > 0)) rows.push(row);
  }

  return rows;
}

/**
 * Check if raw text looks like a CSV export (ManaBox, Moxfield, Archidekt, Deckbox, Dragon Shield)
 */
export function isCsvDecklist(text: string): boolean {
  const firstLine = text.trim().split(/\r?\n/)[0] || '';
  const lower = firstLine.toLowerCase();
  return (
    firstLine.includes(',') &&
    (lower.includes('name') || lower.includes('card')) &&
    (lower.includes('scryfall') ||
      lower.includes('set code') ||
      lower.includes('quantity') ||
      lower.includes('count') ||
      lower.includes('edition') ||
      lower.includes('manabox'))
  );
}

/**
 * Parse CSV deck/collection exports from ManaBox, Moxfield, Archidekt, Deckbox, and Dragon Shield
 */
export function parseCsvDecklist(
  csvText: string,
  filename?: string,
  excludeSideboard = true
): ParsedDeckInput {
  const rows = parseCsvRows(csvText.replace(/^\uFEFF/, ''));
  if (rows.length < 2) {
    return {
      cardNames: [],
      scryfallIds: [],
      rawDecklist: csvText,
      source: 'file',
    };
  }

  const headers = rows[0].map((h) => h.toLowerCase().trim());
  const isManaBox = headers.some((h) => h.includes('manabox') || h.includes('binder name'));

  const nameIdx = headers.findIndex((h) => h === 'name' || h === 'card name' || h === 'card');
  const scryfallIdx = headers.findIndex(
    (h) => h === 'scryfall id' || h === 'scryfallid' || h === 'scryfall_id'
  );
  const boardIdx = headers.findIndex(
    (h) => h === 'board' || h === 'section' || h === 'category' || h === 'categories'
  );

  const scryfallIdSet = new Set<string>();
  const cardNameSet = new Set<string>();
  const rawLines: string[] = [];

  for (let i = 1; i < rows.length; i++) {
    const cols = rows[i];
    if (boardIdx >= 0 && excludeSideboard) {
      const boardVal = (cols[boardIdx] || '').toLowerCase();
      if (
        boardVal.includes('sideboard') ||
        boardVal.includes('maybeboard') ||
        boardVal.includes('considering') ||
        boardVal.includes('token')
      ) {
        continue;
      }
    }

    const scryfallId = scryfallIdx >= 0 ? (cols[scryfallIdx] || '').trim() : '';
    const cardName = nameIdx >= 0 ? (cols[nameIdx] || '').trim() : '';

    if (scryfallId && UUID_REGEX.test(scryfallId)) {
      scryfallIdSet.add(scryfallId);
      if (cardName) rawLines.push(`1 ${cardName}`);
    } else if (cardName) {
      cardNameSet.add(cardName);
      rawLines.push(`1 ${cardName}`);
    }
  }

  const cleanFileName = filename
    ? filename.replace(/\.(csv|txt|dec|cod|mwdeck)$/i, '').replace(/[_-]+/g, ' ').trim()
    : undefined;

  return {
    suggestedName: cleanFileName || undefined,
    cardNames: [...cardNameSet],
    scryfallIds: [...scryfallIdSet],
    rawDecklist: rawLines.join('\n') || csvText,
    source: isManaBox ? 'manabox' : 'file',
  };
}

/**
 * Parse Cockatrice .cod XML deck files
 */
export function parseCockatriceXml(xmlText: string, filename?: string): ParsedDeckInput {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');
  const deckName = doc.querySelector('deckname')?.textContent?.trim();
  const mainCards = Array.from(doc.querySelectorAll('zone[name="main"] card'));
  const cardsToRead = mainCards.length > 0 ? mainCards : Array.from(doc.querySelectorAll('card'));

  const seen = new Set<string>();
  const cardNames: string[] = [];

  for (const el of cardsToRead) {
    const name = el.getAttribute('name')?.trim();
    if (name && !seen.has(name.toLowerCase())) {
      seen.add(name.toLowerCase());
      cardNames.push(name);
    }
  }

  return {
    suggestedName: deckName || filename?.replace(/\.cod$/i, '').trim() || undefined,
    cardNames,
    scryfallIds: [],
    rawDecklist: cardNames.map((n) => `1 ${n}`).join('\n'),
    source: 'file',
  };
}

/**
 * Parse plaintext decklist (ManaBox Share Text, Moxfield, Archidekt, MTGA, MTGO)
 */
export function parseTextDecklist(
  text: string,
  filename?: string,
  excludeSideboard = true
): ParsedDeckInput {
  const trimmed = text.trim();

  if (isCsvDecklist(trimmed)) {
    return parseCsvDecklist(trimmed, filename, excludeSideboard);
  }

  if (trimmed.startsWith('<?xml') || trimmed.includes('<cockatrice_deck')) {
    return parseCockatriceXml(trimmed, filename);
  }

  const isManaBoxFormat = /^\[(commander|creatures|artifacts|enchantments|instants|sorceries|planeswalkers|lands)\]/im.test(
    trimmed
  );

  const cardNames = parseDecklist(trimmed, excludeSideboard);
  const commanderName = extractCommanderName(trimmed);
  const cleanFileName = filename
    ? filename.replace(/\.(txt|dec|mwdeck)$/i, '').replace(/[_-]+/g, ' ').trim()
    : undefined;

  return {
    suggestedName: commanderName || cleanFileName || undefined,
    cardNames,
    scryfallIds: [],
    rawDecklist: trimmed,
    source: isManaBoxFormat ? 'manabox' : filename ? 'file' : 'text',
  };
}

function resolveUpstreamUrl(url: string, provider: DeckSource): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }

  if (provider === 'archidekt') {
    const m = parsed.pathname.match(/\/decks\/(\d+)/);
    return m ? `https://archidekt.com/api/decks/${m[1]}/` : null;
  }
  if (provider === 'moxfield') {
    const m = parsed.pathname.match(/\/decks\/([A-Za-z0-9_-]+)/);
    return m ? `https://api2.moxfield.com/v3/decks/all/${m[1]}` : null;
  }
  if (provider === 'deckstats') {
    const m = parsed.pathname.match(/^\/decks\/\d+\/[^/]+/);
    return m ? `https://deckstats.net${m[0]}?export_txt=1&include_comments=0` : null;
  }
  if (provider === 'mtggoldfish') {
    const m = parsed.pathname.match(/\/deck\/(\d+)/);
    return m ? `https://www.mtggoldfish.com/deck/download/${m[1]}` : null;
  }
  return null;
}

/**
 * Fetch and parse a public deck directly from a supported URL
 * (Archidekt, Moxfield, Deckstats, MTGGoldfish).
 * - On native Android/iOS (Capacitor): uses CapacitorHttp directly with zero CORS restrictions.
 * - On web browser: uses the local allowlisted /api/deck-proxy endpoint.
 */
export async function fetchDeckFromUrl(rawUrl: string): Promise<ParsedDeckInput> {
  const url = rawUrl.trim();
  const provider = detectDeckUrlProvider(url);

  if (provider === 'manabox') {
    throw new Error(
      'ManaBox share links do not expose a public API. In ManaBox, open your deck → ⋯ → Share → Text, then tap "Paste" in the Paste tab (or Export → CSV in the File tab).'
    );
  }

  if (!provider) {
    throw new Error(
      'Unsupported URL. Paste a public link from Archidekt, Moxfield, Deckstats, or MTGGoldfish.'
    );
  }

  let bodyText: string;

  if (Capacitor.isNativePlatform()) {
    const upstreamUrl = resolveUpstreamUrl(url, provider);
    if (!upstreamUrl) {
      throw new Error(`Could not recognize the ${provider} deck URL format.`);
    }
    const nativeRes = await CapacitorHttp.get({
      url: upstreamUrl,
      headers: {
        Accept: 'application/json, text/plain, */*',
        'User-Agent': 'MTGTokenTracker/1.0 (Android)',
      },
    });
    if (nativeRes.status < 200 || nativeRes.status >= 300) {
      throw new Error(
        nativeRes.status === 403
          ? `${provider} blocked automated fetch. Export the deck text from ${provider} and paste it in the ManaBox / Text tab.`
          : `${provider} returned HTTP ${nativeRes.status}. Make sure the deck is set to Public.`
      );
    }
    bodyText = typeof nativeRes.data === 'string' ? nativeRes.data : JSON.stringify(nativeRes.data);
  } else {
    const response = await fetch(`/api/deck-proxy?url=${encodeURIComponent(url)}`);
    const payload = await response.json().catch(() => null);

    if (!response.ok || !payload?.body) {
      throw new Error(
        payload?.error ||
          `Could not load deck from ${provider}. Ensure the deck is Public, or paste its exported text instead.`
      );
    }
    bodyText = payload.body;
  }

  const payload = { body: bodyText };

  // Archidekt JSON
  if (provider === 'archidekt') {
    const data = JSON.parse(payload.body);
    const excludedCategories = new Set<string>(
      (data.categories || [])
        .filter((cat: { includedInDeck?: boolean; name?: string }) => cat.includedInDeck === false)
        .map((cat: { name: string }) => cat.name.toLowerCase())
    );
    excludedCategories.add('maybeboard');
    excludedCategories.add('sideboard');

    const scryfallIds: string[] = [];
    const fallbackNames: string[] = [];
    const rawLines: string[] = [];

    for (const entry of data.cards || []) {
      const cats: string[] = entry.categories || [];
      const primaryCat = (cats[0] || '').toLowerCase();
      if (primaryCat && excludedCategories.has(primaryCat)) continue;

      const uid: string | undefined = entry.card?.uid;
      const oracleName: string | undefined = entry.card?.oracleCard?.name;
      const qty: number = entry.quantity || 1;

      if (uid && UUID_REGEX.test(uid)) {
        scryfallIds.push(uid);
      } else if (oracleName) {
        fallbackNames.push(oracleName);
      }

      if (oracleName) {
        rawLines.push(`${qty} ${oracleName}`);
      }
    }

    return {
      suggestedName: data.name || 'Archidekt Deck',
      cardNames: fallbackNames,
      scryfallIds,
      rawDecklist: rawLines.join('\n'),
      source: 'archidekt',
      sourceUrl: url,
    };
  }

  // Moxfield JSON
  if (provider === 'moxfield') {
    const data = JSON.parse(payload.body);
    const scryfallIds: string[] = [];
    const fallbackNames: string[] = [];
    const rawLines: string[] = [];

    const boardKeys = ['commanders', 'mainboard', 'companions'];
    for (const key of boardKeys) {
      const board = data.boards?.[key]?.cards || data[key] || {};
      for (const entry of Object.values(board) as Array<{
        quantity?: number;
        card?: { scryfall_id?: string; name?: string };
      }>) {
        const sid = entry?.card?.scryfall_id;
        const name = entry?.card?.name;
        const qty = entry?.quantity || 1;
        if (sid && UUID_REGEX.test(sid)) {
          scryfallIds.push(sid);
        } else if (name) {
          fallbackNames.push(name);
        }
        if (name) rawLines.push(`${qty} ${name}`);
      }
    }

    return {
      suggestedName: data.name || 'Moxfield Deck',
      cardNames: fallbackNames,
      scryfallIds,
      rawDecklist: rawLines.join('\n'),
      source: 'moxfield',
      sourceUrl: url,
    };
  }

  // Deckstats & MTGGoldfish plaintext exports
  const parsed = parseTextDecklist(payload.body, undefined, true);
  let fallbackTitle = provider === 'deckstats' ? 'Deckstats Deck' : 'MTGGoldfish Deck';
  if (provider === 'deckstats') {
    const slugMatch = url.match(/\/decks\/\d+\/\d+-([^/?#]+)/);
    if (slugMatch) {
      fallbackTitle = slugMatch[1].replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    }
  }

  return {
    ...parsed,
    suggestedName: parsed.suggestedName || fallbackTitle,
    source: provider,
    sourceUrl: url,
  };
}
