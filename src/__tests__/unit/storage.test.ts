import { describe, it, expect, vi } from 'vitest';
import {
  saveDecks,
  loadDecks,
  deleteDeck,
  saveBoardState,
  loadBoardState,
  clearBoardState,
  saveBoardModifiers,
  loadBoardModifiers,
  saveScreenAwakeOption,
  loadScreenAwakeOption,
} from '../../lib/storage';
import { DEFAULT_BOARD_MODIFIERS, STORAGE_KEYS } from '../../types';

describe('storage', () => {
  it('saves, loads, and deletes decks', () => {
    expect(loadDecks()).toEqual([]);
    saveDecks([{ id: 'd1', name: 'Baylen' }, { id: 'd2', name: 'Jetmir' }]);
    expect(loadDecks()).toHaveLength(2);
    deleteDeck('d1');
    expect(loadDecks()).toEqual([{ id: 'd2', name: 'Jetmir' }]);
  });

  it('saves, loads, and clears board states per deck', () => {
    expect(loadBoardState('missing')).toEqual({});
    saveBoardState('d1', { tok1: { scryfallId: 'tok1', activeCount: 3, engagedCount: 1, tappedCount: 2 } });
    expect(loadBoardState('d1')).toEqual({
      tok1: { scryfallId: 'tok1', activeCount: 3, engagedCount: 1, tappedCount: 2 },
    });
    clearBoardState('d1');
    expect(loadBoardState('d1')).toEqual({});
  });

  it('saves and loads board modifiers with defaults', () => {
    expect(loadBoardModifiers('d1')).toEqual(DEFAULT_BOARD_MODIFIERS);
    saveBoardModifiers('d1', {
      ...DEFAULT_BOARD_MODIFIERS,
      tokenMultiplier: 3,
      powerMod: 2,
      grantedKeywords: ['Trample'],
    });
    expect(loadBoardModifiers('d1')).toEqual({
      ...DEFAULT_BOARD_MODIFIERS,
      tokenMultiplier: 3,
      powerMod: 2,
      grantedKeywords: ['Trample'],
    });
  });

  it('saves and loads screen awake timer preferences with validation', () => {
    expect(loadScreenAwakeOption()).toBe('always');
    saveScreenAwakeOption(30);
    expect(loadScreenAwakeOption()).toBe(30);
    saveScreenAwakeOption('off');
    expect(loadScreenAwakeOption()).toBe('off');

    localStorage.setItem(STORAGE_KEYS.SCREEN_TIMER, JSON.stringify('invalid'));
    expect(loadScreenAwakeOption()).toBe('always');

    localStorage.setItem(STORAGE_KEYS.SCREEN_TIMER, '{bad-json');
    expect(loadScreenAwakeOption()).toBe('always');
  });

  it('handles corrupt JSON and localStorage errors gracefully', () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    localStorage.setItem(STORAGE_KEYS.DECKS, '{broken');
    expect(loadDecks()).toEqual([]);

    localStorage.setItem(STORAGE_KEYS.BOARDS, '{broken');
    expect(loadBoardState('d1')).toBeNull();

    localStorage.setItem(STORAGE_KEYS.MODIFIERS, '{broken');
    expect(loadBoardModifiers('d1')).toEqual(DEFAULT_BOARD_MODIFIERS);

    vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceeded');
    });
    expect(() => saveDecks([])).not.toThrow();
    expect(() => saveBoardState('d1', {})).not.toThrow();
    expect(() => saveBoardModifiers('d1', DEFAULT_BOARD_MODIFIERS)).not.toThrow();
    expect(() => saveScreenAwakeOption(15)).not.toThrow();
    expect(errSpy).toHaveBeenCalled();
  });
});
