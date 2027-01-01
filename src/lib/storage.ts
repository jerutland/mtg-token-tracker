import {
  TokenState,
  BoardModifiers,
  DEFAULT_BOARD_MODIFIERS,
  ScreenAwakeOption,
  STORAGE_KEYS,
} from '../types';

/**
 * Store decks in localStorage
 */
export function saveDecks(decks: any[]): void {
  try {
    const serialized = JSON.stringify(decks);
    localStorage.setItem(STORAGE_KEYS.DECKS, serialized);
  } catch (error) {
    console.error('Failed to save decks:', error);
  }
}

/**
 * Load decks from localStorage
 */
export function loadDecks(): any[] {
  try {
    const serialized = localStorage.getItem(STORAGE_KEYS.DECKS);
    if (!serialized) return [];
    return JSON.parse(serialized);
  } catch (error) {
    console.error('Failed to load decks:', error);
    return [];
  }
}

/**
 * Delete a specific deck
 */
export function deleteDeck(deckId: string): void {
  try {
    const decks = loadDecks();
    const filtered = decks.filter((d: any) => d.id !== deckId);
    saveDecks(filtered);
  } catch (error) {
    console.error('Failed to delete deck:', error);
  }
}

/**
 * Save board state for a specific deck
 */
export function saveBoardState(deckId: string, boardState: Record<string, TokenState>): void {
  try {
    const existing = localStorage.getItem(STORAGE_KEYS.BOARDS) || '{}';
    const boards: Record<string, Record<string, TokenState>> = JSON.parse(existing);
    boards[deckId] = boardState;
    localStorage.setItem(STORAGE_KEYS.BOARDS, JSON.stringify(boards));
  } catch (error) {
    console.error('Failed to save board state:', error);
  }
}

/**
 * Load board state for a specific deck
 */
export function loadBoardState(deckId: string): Record<string, TokenState> | null {
  try {
    const existing = localStorage.getItem(STORAGE_KEYS.BOARDS) || '{}';
    const boards: Record<string, Record<string, TokenState>> = JSON.parse(existing);
    
    if (!boards[deckId]) {
      // Initialize empty board state for this deck
      return {};
    }
    
    return boards[deckId];
  } catch (error) {
    console.error('Failed to load board state:', error);
    return null;
  }
}

/**
 * Clear all board states for a deck
 */
export function clearBoardState(deckId: string): void {
  saveBoardState(deckId, {});
}

/**
 * Save board modifiers (doublers, anthems, summoning sickness toggle) for a deck
 */
export function saveBoardModifiers(deckId: string, modifiers: BoardModifiers): void {
  try {
    const existing = localStorage.getItem(STORAGE_KEYS.MODIFIERS) || '{}';
    const all: Record<string, BoardModifiers> = JSON.parse(existing);
    all[deckId] = modifiers;
    localStorage.setItem(STORAGE_KEYS.MODIFIERS, JSON.stringify(all));
  } catch (error) {
    console.error('Failed to save board modifiers:', error);
  }
}

/**
 * Load board modifiers for a deck
 */
export function loadBoardModifiers(deckId: string): BoardModifiers {
  try {
    const existing = localStorage.getItem(STORAGE_KEYS.MODIFIERS) || '{}';
    const all: Record<string, Partial<BoardModifiers>> = JSON.parse(existing);
    return { ...DEFAULT_BOARD_MODIFIERS, ...(all[deckId] || {}) };
  } catch (error) {
    console.error('Failed to load board modifiers:', error);
    return { ...DEFAULT_BOARD_MODIFIERS };
  }
}

/**
 * Save screen awake timer preference ('off' | 15 | 30 | 60 | 'always')
 */
export function saveScreenAwakeOption(option: ScreenAwakeOption): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SCREEN_TIMER, JSON.stringify(option));
  } catch (error) {
    console.error('Failed to save screen awake option:', error);
  }
}

/**
 * Load screen awake timer preference (defaults to 'always' like tabletop life trackers)
 */
export function loadScreenAwakeOption(): ScreenAwakeOption {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SCREEN_TIMER);
    if (!raw) return 'always';
    const parsed = JSON.parse(raw);
    if (parsed === 'off' || parsed === 'always' || parsed === 15 || parsed === 30 || parsed === 60) {
      return parsed;
    }
    return 'always';
  } catch {
    return 'always';
  }
}
