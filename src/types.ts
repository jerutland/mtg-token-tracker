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
  setCode?: string;
  setName?: string;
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
  activeCount: number;   // Untapped & ready to attack or activate
  engagedCount: number;  // Attacking in combat (creatures)
  tappedCount?: number;  // Tapped for abilities (Baylen, Convoke, Improvise, Jaheira, Urza, Powerstone, etc.)
  sickCount?: number;    // Untapped & summoning-sick (cannot attack, CAN be tapped for external costs like Baylen/Convoke)
}

export interface BoardModifiers {
  tokenMultiplier: 1 | 2 | 3 | 4;
  powerMod: number;
  toughnessMod: number;
  grantedKeywords: string[];
  buffUntilEndOfTurn: boolean;
  trackSummoningSickness: boolean;
}

export const DEFAULT_BOARD_MODIFIERS: BoardModifiers = {
  tokenMultiplier: 1,
  powerMod: 0,
  toughnessMod: 0,
  grantedKeywords: [],
  buffUntilEndOfTurn: false,
  trackSummoningSickness: false,
};

export type ScreenAwakeOption = 'off' | 15 | 30 | 60 | 'always';

export interface AppState {
  decks: Deck[];
  activeDeckId: string | null;
  boardStates: Record<string, Record<string, TokenState>>;
}

// Storage keys
export const STORAGE_KEYS = {
  DECKS: 'mtg-decks',
  BOARDS: 'mtg-board-states',
  MODIFIERS: 'mtg-board-modifiers',
  SCREEN_TIMER: 'mtg-screen-awake-timer'
} as const;
