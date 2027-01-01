// Screen navigation types
export type Screen = 'decks' | 'catalog' | 'battlefield';

export type TokenBehavior = 'creature' | 'consumable' | 'tappable';

export type DeckSource =
  | 'manabox'
  | 'archidekt'
  | 'moxfield'
  | 'deckstats'
  | 'mtggoldfish'
  | 'file'
  | 'text';

export interface TokenDefinition {
  scryfallId: string;
  name: string;
  typeLine: string;
  oracleText: string;
  colors: string[];
  accentHex?: string;
  power?: string;
  toughness?: string;
  artUri: string;
  fullCardUri: string;
  artist?: string;
  behavior: TokenBehavior;
  iconKey?: 'skull' | 'coins' | 'gem' | 'flame' | 'shield' | 'swords';
}

export interface Deck {
  id: string;
  name: string;
  rawDecklist: string;
  tokens: TokenDefinition[];
  createdAt: number;
  source?: DeckSource;
  sourceUrl?: string;
}

export interface TokenState {
  scryfallId: string;
  activeCount: number;   // Ready / Untapped / Available
  engagedCount: number;  // Attacking (creatures) OR Tapped (tappable artifacts)
}

export interface AppState {
  decks: Deck[];
  activeDeckId: string | null;
  boardStates: Record<string, Record<string, TokenState>>;
}

// Storage keys
export const STORAGE_KEYS = {
  DECKS: 'mtg-decks',
  BOARDS: 'mtg-board-states'
} as const;
