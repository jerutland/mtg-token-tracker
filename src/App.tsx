import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  X,
  RefreshCw,
  Search,
  Plus,
  Layers,
  LayoutGrid,
  Swords,
  RotateCcw,
  Trash2,
  Grid2x2,
  List,
  FlipVertical2,
  Info,
  Sparkles,
  Sun,
  Moon,
  Settings,
  BookOpen,
} from 'lucide-react';
import {
  Deck,
  DeckSource,
  TokenState,
  TokenDefinition,
  Screen,
  BoardModifiers,
  DEFAULT_BOARD_MODIFIERS,
} from './types';
import {
  loadDecks,
  saveDecks,
  saveBoardState,
  loadBoardState,
  saveBoardModifiers,
  loadBoardModifiers,
} from './lib/storage';
import { importDeck, importDeckFromUrl, importParsedDeck, type ParsedDeckInput } from './lib';
import { initNativeShell, triggerHaptic, subscribeNativeShare } from './lib/native';
import { CatalogTokenRow } from './components/CatalogTokenRow';
import { BattlefieldTokenRow } from './components/BattlefieldTokenRow';
import { BoardSummaryGrid } from './components/BoardSummaryGrid';
import { BoardModifiersModal } from './components/BoardModifiersModal';
import { AlphabetIndexRail, ALPHABET_RAIL_MIN_ITEMS, ALPHABET_RAIL_MIN_LETTERS, getTokenIndexLetter } from './components/AlphabetIndexRail';
import { TokenPreviewModal } from './components/TokenPreviewModal';
import { ImportDeckModal } from './components/ImportDeckModal';
import { AboutModal } from './components/AboutModal';
import { ScreenTimerModal } from './components/ScreenTimerModal';
import { DeckSettingsModal } from './components/DeckSettingsModal';
import { UserGuideModal } from './components/UserGuideModal';
import { useScreenAwakeTimer } from './hooks/useScreenAwakeTimer';

const SCREENS: Screen[] = ['decks', 'catalog', 'battlefield'];
type CatalogFilter = 'all' | 'active' | 'creature' | 'artifact';
type FieldViewMode = 'controls' | 'board';

const SOURCE_LABELS: Partial<Record<DeckSource, string>> = {
  manabox: 'ManaBox',
  archidekt: 'Archidekt',
  moxfield: 'Moxfield',
  deckstats: 'Deckstats',
  mtggoldfish: 'MTGGoldfish',
};

/**
 * Main application component with native mobile horizontal swipe pager
 */
export default function App() {
  const [decks, setDecks] = useState<Deck[]>([]);
  const [activeDeckId, setActiveDeckId] = useState<string | null>(null);
  const [boardStates, setBoardStates] = useState<Record<string, Record<string, TokenState>>>({});
  const [boardModifiersByDeck, setBoardModifiersByDeck] = useState<Record<string, BoardModifiers>>({});
  const [currentScreen, setCurrentScreen] = useState<Screen>('decks');
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isAboutModalOpen, setIsAboutModalOpen] = useState(false);
  const [isGuideModalOpen, setIsGuideModalOpen] = useState(false);
  const [isModifiersModalOpen, setIsModifiersModalOpen] = useState(false);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [activeTokenForPreview, setActiveTokenForPreview] = useState<TokenDefinition | null>(null);
  const [previewWithControls, setPreviewWithControls] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogFilter, setCatalogFilter] = useState<CatalogFilter>('all');
  const [refreshingDeckId, setRefreshingDeckId] = useState<string | null>(null);
  const [fieldViewMode, setFieldViewMode] = useState<FieldViewMode>('controls');
  const [boardColumnsOverride, setBoardColumnsOverride] = useState<2 | 3 | null>(null);
  const [isBoardFlipped, setIsBoardFlipped] = useState(false);
  const [confirmClearBoard, setConfirmClearBoard] = useState(false);
  const [catalogRailVisible, setCatalogRailVisible] = useState(false);
  const [catalogCurrentLetter, setCatalogCurrentLetter] = useState<string | null>(null);
  const [fieldRailVisible, setFieldRailVisible] = useState(false);
  const [fieldCurrentLetter, setFieldCurrentLetter] = useState<string | null>(null);
  const [jumpedAnchorKey, setJumpedAnchorKey] = useState<string | null>(null);
  const [isScreenTimerModalOpen, setIsScreenTimerModalOpen] = useState(false);
  const [settingsDeckId, setSettingsDeckId] = useState<string | null>(null);
  const screenTimer = useScreenAwakeTimer();
  const [sharedImport, setSharedImport] = useState<{
    text?: string;
    url?: string;
    title?: string;
  } | null>(null);

  // Horizontal swipe pager & list scroll refs
  const pagerRef = useRef<HTMLDivElement>(null);
  const catalogListRef = useRef<HTMLDivElement>(null);
  const fieldListRef = useRef<HTMLDivElement>(null);
  const currentScreenRef = useRef<Screen>('decks');
  const lastPagerWidthRef = useRef<number>(0);
  const programmaticTargetRef = useRef<Screen | null>(null);
  const programmaticTimerRef = useRef<number | null>(null);
  const scrollRafRef = useRef<number | null>(null);
  const catalogHideTimerRef = useRef<number | null>(null);
  const fieldHideTimerRef = useRef<number | null>(null);
  const jumpHighlightTimerRef = useRef<number | null>(null);
  const jumpLockUntilRef = useRef<number>(0);
  const catalogScrubbingRef = useRef(false);
  const fieldScrubbingRef = useRef(false);
  const mouseDragRef = useRef<{
    active: boolean;
    startX: number;
    startScrollLeft: number;
    moved: boolean;
  }>({ active: false, startX: 0, startScrollLeft: 0, moved: false });

  // Initialize native Android/iOS status bar & subscribe to Android native Share Sheet
  useEffect(() => {
    initNativeShell();

    const params = new URLSearchParams(window.location.search);
    const shareText = params.get('share_text') || undefined;
    const shareUrl = params.get('share_url') || undefined;
    const shareTitle = params.get('share_title') || undefined;
    if (shareText || shareUrl) {
      setSharedImport({ text: shareText, url: shareUrl, title: shareTitle });
      setIsImportModalOpen(true);
      window.history.replaceState({}, '', window.location.pathname);
    }

    return subscribeNativeShare((payload) => {
      setSharedImport(payload);
      setIsImportModalOpen(true);
    });
  }, []);

  // Load user decks on mount (starts fresh with no pre-loaded sample decks)
  useEffect(() => {
    const loadedDecks = loadDecks().filter(
      (d: Deck) => !((d.id === 'sample-1' || d.id === 'sample-2') && d.rawDecklist === 'Sample deck')
    );
    saveDecks(loadedDecks);
    if (loadedDecks.length > 0) {
      setDecks(loadedDecks);
      setActiveDeckId(loadedDecks[0].id);
    }
  }, []);

  // Load persisted board state & modifiers on deck switch
  useEffect(() => {
    if (!activeDeckId) return;
    setBoardStates((prev) => {
      if (prev[activeDeckId]) return prev;
      const loaded = loadBoardState(activeDeckId);
      return { ...prev, [activeDeckId]: loaded || {} };
    });
    setBoardModifiersByDeck((prev) => {
      if (prev[activeDeckId]) return prev;
      return { ...prev, [activeDeckId]: loadBoardModifiers(activeDeckId) };
    });
  }, [activeDeckId]);

  // Save decks whenever they change
  useEffect(() => {
    if (decks.length > 0) {
      saveDecks(decks);
    }
  }, [decks]);

  // Persist active deck board state whenever it changes
  useEffect(() => {
    if (activeDeckId && boardStates[activeDeckId]) {
      saveBoardState(activeDeckId, boardStates[activeDeckId]);
    }
  }, [activeDeckId, boardStates]);

  // Persist active deck board modifiers whenever they change
  useEffect(() => {
    if (activeDeckId && boardModifiersByDeck[activeDeckId]) {
      saveBoardModifiers(activeDeckId, boardModifiersByDeck[activeDeckId]);
    }
  }, [activeDeckId, boardModifiersByDeck]);

  // Keep ref in sync with currentScreen for resize/fold observers
  useEffect(() => {
    currentScreenRef.current = currentScreen;
  }, [currentScreen]);

  // Clear programmatic tab-scroll lock cleanly
  const clearProgrammaticLock = useCallback(() => {
    programmaticTargetRef.current = null;
    if (programmaticTimerRef.current !== null) {
      window.clearTimeout(programmaticTimerRef.current);
      programmaticTimerRef.current = null;
    }
  }, []);

  // Programmatic smooth scroll to a screen
  const navigateToScreen = useCallback(
    (screen: Screen) => {
      if (scrollRafRef.current !== null) {
        window.cancelAnimationFrame(scrollRafRef.current);
        scrollRafRef.current = null;
      }

      currentScreenRef.current = screen;
      setCurrentScreen(screen);
      const pager = pagerRef.current;
      if (!pager) return;
      lastPagerWidthRef.current = pager.clientWidth;
      const index = SCREENS.indexOf(screen);
      if (index >= 0) {
        const targetLeft = index * pager.clientWidth;
        clearProgrammaticLock();

        // Lock out onScroll tab updates for the ENTIRE smooth scroll duration (debounced per scroll frame + scrollend)
        if (Math.abs(pager.scrollLeft - targetLeft) > 2) {
          programmaticTargetRef.current = screen;
          programmaticTimerRef.current = window.setTimeout(clearProgrammaticLock, 1200);
        }

        pager.scrollTo({
          left: targetLeft,
          behavior: 'smooth',
        });
      }
    },
    [clearProgrammaticLock]
  );

  // Sync active screen indicator when user swipes horizontally
  const handlePagerScroll = useCallback(() => {
    // While a tab-click smooth scroll is in flight, keep extending the settle debounce on every scroll frame
    // so slow mobile smooth scrolls (>500ms) or snap settles can NEVER bounce the active tab back.
    if (programmaticTargetRef.current !== null) {
      const pager = pagerRef.current;
      if (pager && pager.clientWidth > 0) {
        const targetIdx = SCREENS.indexOf(programmaticTargetRef.current);
        const targetLeft = targetIdx * pager.clientWidth;
        const arrived = Math.abs(pager.scrollLeft - targetLeft) <= 2;
        if (programmaticTimerRef.current !== null) {
          window.clearTimeout(programmaticTimerRef.current);
        }
        programmaticTimerRef.current = window.setTimeout(
          clearProgrammaticLock,
          arrived ? 120 : 280
        );
      }
      return;
    }

    if (scrollRafRef.current !== null) return;
    scrollRafRef.current = window.requestAnimationFrame(() => {
      scrollRafRef.current = null;
      const pager = pagerRef.current;
      if (!pager || pager.clientWidth === 0) return;
      if (programmaticTargetRef.current !== null) return;

      // Ignore synthetic scroll shifts triggered by rotation or foldable screen resize
      if (lastPagerWidthRef.current > 0 && pager.clientWidth !== lastPagerWidthRef.current) {
        lastPagerWidthRef.current = pager.clientWidth;
        const idx = SCREENS.indexOf(currentScreenRef.current);
        pager.scrollTo({ left: idx * pager.clientWidth, behavior: 'auto' });
        return;
      }

      lastPagerWidthRef.current = pager.clientWidth;

      const idx = Math.round(pager.scrollLeft / pager.clientWidth);
      const nextScreen = SCREENS[Math.max(0, Math.min(SCREENS.length - 1, idx))];
      if (nextScreen && nextScreen !== currentScreenRef.current) {
        currentScreenRef.current = nextScreen;
        setCurrentScreen(nextScreen);
      }
    });
  }, [clearProgrammaticLock]);

  // Release programmatic lock cleanly when native scrollend fires on Chromium / WebView
  useEffect(() => {
    const pager = pagerRef.current;
    if (!pager) return;
    const onScrollEnd = () => {
      if (programmaticTargetRef.current !== null) {
        clearProgrammaticLock();
      }
    };
    pager.addEventListener('scrollend', onScrollEnd);
    return () => pager.removeEventListener('scrollend', onScrollEnd);
  }, [clearProgrammaticLock]);

  // Desktop mouse-drag swipe support (touch uses native CSS scroll-snap automatically)
  const handleMousePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Any manual touch/drag immediately hands control back to swipe scroll tracking
    if (programmaticTargetRef.current !== null) {
      clearProgrammaticLock();
    }

    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest('button, input, textarea, a, select, [data-no-pager="true"]')) return;

    const pager = pagerRef.current;
    if (!pager) return;

    mouseDragRef.current = {
      active: true,
      startX: e.clientX,
      startScrollLeft: pager.scrollLeft,
      moved: false,
    };
  };

  const handleMousePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = mouseDragRef.current;
    if (!drag.active) return;
    const pager = pagerRef.current;
    if (!pager) return;

    const deltaX = drag.startX - e.clientX;
    if (Math.abs(deltaX) > 6) {
      drag.moved = true;
      pager.style.scrollSnapType = 'none';
      pager.scrollLeft = drag.startScrollLeft + deltaX;
    }
  };

  const finishMouseDrag = () => {
    const drag = mouseDragRef.current;
    if (!drag.active) return;
    drag.active = false;

    const pager = pagerRef.current;
    if (!pager) return;

    if (drag.moved) {
      const width = pager.clientWidth || 1;
      const delta = pager.scrollLeft - drag.startScrollLeft;
      const startIndex = Math.round(drag.startScrollLeft / width);
      let targetIndex = startIndex;
      if (delta > 45) targetIndex = Math.min(SCREENS.length - 1, startIndex + 1);
      else if (delta < -45) targetIndex = Math.max(0, startIndex - 1);

      pager.style.scrollSnapType = '';
      navigateToScreen(SCREENS[targetIndex]);
    }
  };

  // Cleanup RAF & scroll-hide timers on unmount
  useEffect(() => {
    return () => {
      if (scrollRafRef.current !== null) {
        window.cancelAnimationFrame(scrollRafRef.current);
      }
      if (programmaticTimerRef.current !== null) {
        window.clearTimeout(programmaticTimerRef.current);
      }
      if (catalogHideTimerRef.current !== null) {
        window.clearTimeout(catalogHideTimerRef.current);
      }
      if (fieldHideTimerRef.current !== null) {
        window.clearTimeout(fieldHideTimerRef.current);
      }
      if (jumpHighlightTimerRef.current !== null) {
        window.clearTimeout(jumpHighlightTimerRef.current);
      }
    };
  }, []);

  // Re-align scroll position on window resize, orientation change, or foldable posture change
  useEffect(() => {
    const alignPager = () => {
      const pager = pagerRef.current;
      if (!pager || pager.clientWidth === 0) return;
      lastPagerWidthRef.current = pager.clientWidth;
      const index = SCREENS.indexOf(currentScreenRef.current);
      pager.scrollTo({ left: index * pager.clientWidth, behavior: 'auto' });
    };

    window.addEventListener('resize', alignPager);
    window.addEventListener('orientationchange', alignPager);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && pagerRef.current) {
      observer = new ResizeObserver(alignPager);
      observer.observe(pagerRef.current);
    }

    return () => {
      window.removeEventListener('resize', alignPager);
      window.removeEventListener('orientationchange', alignPager);
      observer?.disconnect();
    };
  }, []);

  const handleImportDeck = async (parsed: ParsedDeckInput, deckNameOverride?: string) => {
    const { deck } = await importParsedDeck(parsed, deckNameOverride);
    if (!deck) {
      throw new Error('No cards found in decklist. Paste one card per line (e.g., "1 Artifact Mutation").');
    }

    setDecks((prev) => {
      const updated = [...prev, deck];
      saveDecks(updated);
      return updated;
    });
    setActiveDeckId(deck.id);
    setCatalogSearch('');
    setCatalogFilter('all');
    setSharedImport(null);
    setTimeout(() => navigateToScreen('catalog'), 50);
  };

  const handleRefreshDeck = async (deck: Deck) => {
    const hasUrl = Boolean(deck.sourceUrl);
    const hasRaw = Boolean(deck.rawDecklist && deck.rawDecklist !== 'Sample deck');
    if (!hasUrl && !hasRaw) return;

    setRefreshingDeckId(deck.id);
    try {
      const { deck: refreshed } = hasUrl
        ? await importDeckFromUrl(deck.sourceUrl!, deck.name)
        : await importDeck(deck.rawDecklist, deck.name, deck.source);

      if (refreshed) {
        setDecks((prev) => {
          const updated = prev.map((d) =>
            d.id === deck.id
              ? {
                  ...d,
                  rawDecklist: refreshed.rawDecklist,
                  tokens: refreshed.tokens,
                }
              : d
          );
          saveDecks(updated);
          return updated;
        });
      }
    } catch (error) {
      console.error('Failed to refresh deck tokens:', error);
    } finally {
      setRefreshingDeckId(null);
    }
  };

  const handleDeleteDeck = (deckId: string) => {
    setDecks((prev) => {
      const remaining = prev.filter((d) => d.id !== deckId);
      if (activeDeckId === deckId) {
        setActiveDeckId(remaining[0]?.id || null);
      }
      saveDecks(remaining);
      return remaining;
    });
  };

  const activeModifiers: BoardModifiers = activeDeckId
    ? boardModifiersByDeck[activeDeckId] || DEFAULT_BOARD_MODIFIERS
    : DEFAULT_BOARD_MODIFIERS;

  const handleUpdateModifiers = (next: BoardModifiers) => {
    if (!activeDeckId) return;
    setBoardModifiersByDeck((prev) => ({ ...prev, [activeDeckId]: next }));

    // If user turns off summoning sickness or grants Haste, immediately wake up any sick creatures
    const grantedHaste = next.grantedKeywords.some((k) => k.toLowerCase() === 'haste');
    if (!next.trackSummoningSickness || grantedHaste) {
      setBoardStates((prev) => {
        const current = prev[activeDeckId];
        if (!current) return prev;
        let changed = false;
        const updated: Record<string, TokenState> = {};
        for (const [id, state] of Object.entries(current)) {
          if (state.sickCount && state.sickCount > 0) {
            changed = true;
            updated[id] = {
              ...state,
              activeCount: state.activeCount + state.sickCount,
              sickCount: 0,
            };
          } else {
            updated[id] = state;
          }
        }
        return changed ? { ...prev, [activeDeckId]: updated } : prev;
      });
    }
  };

  const handleActivate = (token: TokenDefinition) => {
    if (!activeDeckId) return;
    triggerHaptic('light');

    const delta = activeModifiers.tokenMultiplier;
    const hasHaste =
      /\bhaste\b/i.test(token.oracleText || '') ||
      activeModifiers.grantedKeywords.some((k) => k.toLowerCase() === 'haste');
    const enterSick =
      activeModifiers.trackSummoningSickness && token.behavior === 'creature' && !hasHaste;

    setBoardStates((prev) => {
      const current = prev[activeDeckId] || {};
      const existing = current[token.scryfallId] || {
        scryfallId: token.scryfallId,
        activeCount: 0,
        engagedCount: 0,
        sickCount: 0,
      };

      return {
        ...prev,
        [activeDeckId]: {
          ...current,
          [token.scryfallId]: enterSick
            ? {
                ...existing,
                sickCount: (existing.sickCount || 0) + delta,
              }
            : {
                ...existing,
                activeCount: existing.activeCount + delta,
              },
        },
      };
    });
  };

  const handleDeactivate = (token: TokenDefinition) => {
    if (!activeDeckId) return;
    triggerHaptic('light');

    setBoardStates((prev) => {
      const current = prev[activeDeckId] || {};
      const existing = current[token.scryfallId];
      if (!existing) return prev;

      const sick = existing.sickCount || 0;
      const tapped = existing.tappedCount || 0;
      const updated: TokenState =
        sick > 0
          ? { ...existing, sickCount: sick - 1 }
          : existing.activeCount > 0
          ? { ...existing, activeCount: existing.activeCount - 1 }
          : tapped > 0
          ? { ...existing, tappedCount: tapped - 1 }
          : { ...existing, engagedCount: Math.max(0, existing.engagedCount - 1) };

      return {
        ...prev,
        [activeDeckId]: {
          ...current,
          [token.scryfallId]: updated,
        },
      };
    });
  };

  const handleEngageOne = (token: TokenDefinition) => {
    if (!activeDeckId) return;
    triggerHaptic('medium');

    setBoardStates((prev) => {
      const current = prev[activeDeckId] || {};
      const existing = current[token.scryfallId];
      if (!existing || existing.activeCount <= 0) return prev;

      return {
        ...prev,
        [activeDeckId]: {
          ...current,
          [token.scryfallId]: {
            ...existing,
            activeCount: existing.activeCount - 1,
            engagedCount: existing.engagedCount + 1,
          },
        },
      };
    });
  };

  const handleEngageAll = (token: TokenDefinition) => {
    if (!activeDeckId) return;
    triggerHaptic('medium');

    setBoardStates((prev) => {
      const current = prev[activeDeckId] || {};
      const existing = current[token.scryfallId];
      if (!existing || existing.activeCount <= 0) return prev;

      return {
        ...prev,
        [activeDeckId]: {
          ...current,
          [token.scryfallId]: {
            ...existing,
            activeCount: 0,
            engagedCount: existing.engagedCount + existing.activeCount,
          },
        },
      };
    });
  };

  const handleUnengageOne = (token: TokenDefinition) => {
    if (!activeDeckId) return;
    triggerHaptic('light');

    setBoardStates((prev) => {
      const current = prev[activeDeckId] || {};
      const existing = current[token.scryfallId];
      if (!existing || existing.engagedCount <= 0) return prev;

      return {
        ...prev,
        [activeDeckId]: {
          ...current,
          [token.scryfallId]: {
            ...existing,
            activeCount: existing.activeCount + 1,
            engagedCount: existing.engagedCount - 1,
          },
        },
      };
    });
  };

  const handleKillEngaged = (token: TokenDefinition) => {
    if (!activeDeckId) return;
    triggerHaptic('light');

    setBoardStates((prev) => {
      const current = prev[activeDeckId] || {};
      const existing = current[token.scryfallId];
      if (!existing || existing.engagedCount <= 0) return prev;

      return {
        ...prev,
        [activeDeckId]: {
          ...current,
          [token.scryfallId]: {
            ...existing,
            engagedCount: existing.engagedCount - 1,
          },
        },
      };
    });
  };

  const handleTapOne = (token: TokenDefinition) => {
    if (!activeDeckId) return;
    triggerHaptic('light');

    setBoardStates((prev) => {
      const current = prev[activeDeckId] || {};
      const existing = current[token.scryfallId];
      if (!existing) return prev;

      const sick = existing.sickCount || 0;
      const tapped = existing.tappedCount || 0;

      // Smart Baylen/Convoke priority: tap summoning-sick creatures FIRST so ready attackers stay free!
      if (sick > 0) {
        return {
          ...prev,
          [activeDeckId]: {
            ...current,
            [token.scryfallId]: {
              ...existing,
              sickCount: sick - 1,
              tappedCount: tapped + 1,
            },
          },
        };
      }

      if (existing.activeCount <= 0) return prev;

      return {
        ...prev,
        [activeDeckId]: {
          ...current,
          [token.scryfallId]: {
            ...existing,
            activeCount: existing.activeCount - 1,
            tappedCount: tapped + 1,
          },
        },
      };
    });
  };

  const handleTapAll = (token: TokenDefinition) => {
    if (!activeDeckId) return;
    triggerHaptic('medium');

    setBoardStates((prev) => {
      const current = prev[activeDeckId] || {};
      const existing = current[token.scryfallId];
      if (!existing) return prev;

      const sick = existing.sickCount || 0;
      const tapped = existing.tappedCount || 0;
      const untapped = existing.activeCount + sick;
      if (untapped <= 0) return prev;

      return {
        ...prev,
        [activeDeckId]: {
          ...current,
          [token.scryfallId]: {
            ...existing,
            activeCount: 0,
            sickCount: 0,
            tappedCount: tapped + untapped,
          },
        },
      };
    });
  };

  const handleUntapOne = (token: TokenDefinition) => {
    if (!activeDeckId) return;
    triggerHaptic('light');

    setBoardStates((prev) => {
      const current = prev[activeDeckId] || {};
      const existing = current[token.scryfallId];
      const tapped = existing?.tappedCount || 0;
      if (!existing || tapped <= 0) return prev;

      return {
        ...prev,
        [activeDeckId]: {
          ...current,
          [token.scryfallId]: {
            ...existing,
            activeCount: existing.activeCount + 1,
            tappedCount: tapped - 1,
          },
        },
      };
    });
  };

  const handleSacrifice = (token: TokenDefinition) => {
    if (!activeDeckId) return;
    triggerHaptic('light');

    setBoardStates((prev) => {
      const current = prev[activeDeckId] || {};
      const existing = current[token.scryfallId];
      if (!existing || existing.activeCount <= 0) return prev;

      return {
        ...prev,
        [activeDeckId]: {
          ...current,
          [token.scryfallId]: {
            ...existing,
            activeCount: existing.activeCount - 1,
          },
        },
      };
    });
  };

  const handleEndTurn = () => {
    if (!activeDeckId) return;
    triggerHaptic('medium');

    setBoardStates((prev) => {
      const current = prev[activeDeckId] || {};
      const newBoard: Record<string, TokenState> = {};

      Object.entries(current).forEach(([scryfallId, state]) => {
        newBoard[scryfallId] = {
          ...state,
          activeCount:
            state.activeCount +
            state.engagedCount +
            (state.tappedCount || 0) +
            (state.sickCount || 0),
          engagedCount: 0,
          tappedCount: 0,
          sickCount: 0,
        };
      });

      return { ...prev, [activeDeckId]: newBoard };
    });

    if (activeModifiers.buffUntilEndOfTurn) {
      setBoardModifiersByDeck((prev) => ({
        ...prev,
        [activeDeckId]: {
          ...(prev[activeDeckId] || DEFAULT_BOARD_MODIFIERS),
          powerMod: 0,
          toughnessMod: 0,
          grantedKeywords: [],
          buffUntilEndOfTurn: false,
        },
      }));
    }
  };

  // Auto-reset 2-tap Clear All confirmation after 3 seconds
  useEffect(() => {
    if (!confirmClearBoard) return;
    const timer = window.setTimeout(() => setConfirmClearBoard(false), 3000);
    return () => window.clearTimeout(timer);
  }, [confirmClearBoard]);

  const handleClearBoard = () => {
    if (!activeDeckId) return;
    if (!confirmClearBoard) {
      triggerHaptic('light');
      setConfirmClearBoard(true);
      return;
    }
    triggerHaptic('medium');
    setConfirmClearBoard(false);
    setBoardStates((prev) => ({
      ...prev,
      [activeDeckId]: {},
    }));
  };

  const handleTokenPreview = (token: TokenDefinition, withControls = false) => {
    if (!token.fullCardUri && !(withControls && token.artUri)) return;
    setActiveTokenForPreview(token);
    setPreviewWithControls(withControls);
    setIsPreviewModalOpen(true);
  };

  const activeDeck = decks.find((d) => d.id === activeDeckId) || null;
  const activeBoard = activeDeckId ? boardStates[activeDeckId] || {} : {};

  const activeBattlefieldEntries = Object.entries(activeBoard)
    .filter(
      ([_, state]) =>
        state.activeCount > 0 ||
        state.engagedCount > 0 ||
        (state.tappedCount || 0) > 0 ||
        (state.sickCount || 0) > 0
    )
    .map(([scryfallId, state]) => ({
      state,
      token: activeDeck?.tokens.find((t) => t.scryfallId === scryfallId),
    }))
    .filter((entry): entry is { state: TokenState; token: TokenDefinition } => Boolean(entry.token))
    .sort((a, b) => a.token.name.localeCompare(b.token.name));

  const totalTokensOnField = activeBattlefieldEntries.reduce(
    (sum, e) =>
      sum +
      e.state.activeCount +
      e.state.engagedCount +
      (e.state.tappedCount || 0) +
      (e.state.sickCount || 0),
    0
  );
  const totalEngagedCount = activeBattlefieldEntries.reduce(
    (sum, e) => sum + e.state.engagedCount,
    0
  );
  const totalTappedCount = activeBattlefieldEntries.reduce(
    (sum, e) => sum + (e.state.tappedCount || 0),
    0
  );
  const totalSickCount = activeBattlefieldEntries.reduce(
    (sum, e) => sum + (e.state.sickCount || 0),
    0
  );
  const hasEngagedTokens = totalEngagedCount > 0;
  const hasActiveBuffs =
    activeModifiers.powerMod !== 0 ||
    activeModifiers.toughnessMod !== 0 ||
    activeModifiers.grantedKeywords.length > 0;
  const hasAnyModifier =
    activeModifiers.tokenMultiplier > 1 ||
    hasActiveBuffs ||
    activeModifiers.trackSummoningSickness;
  const canEndTurn =
    hasEngagedTokens ||
    totalTappedCount > 0 ||
    totalSickCount > 0 ||
    (hasActiveBuffs && activeModifiers.buffUntilEndOfTurn);

  // Build concise pill summary only when modifiers are actually active
  const activeModifierSummary = (() => {
    const parts: string[] = [];
    if (activeModifiers.tokenMultiplier > 1) parts.push(`×${activeModifiers.tokenMultiplier}`);
    if (activeModifiers.powerMod !== 0 || activeModifiers.toughnessMod !== 0) {
      const p = activeModifiers.powerMod >= 0 ? `+${activeModifiers.powerMod}` : `${activeModifiers.powerMod}`;
      const t = activeModifiers.toughnessMod >= 0 ? `+${activeModifiers.toughnessMod}` : `${activeModifiers.toughnessMod}`;
      parts.push(`${p}/${t}`);
    }
    if (activeModifiers.grantedKeywords.length > 0) {
      parts.push(
        activeModifiers.grantedKeywords.length === 1
          ? activeModifiers.grantedKeywords[0]
          : `+${activeModifiers.grantedKeywords.length} kw`
      );
    }
    if (activeModifiers.trackSummoningSickness && parts.length === 0) {
      parts.push('Sick');
    }
    return parts.join(' · ');
  })();

  // High-level combat stats for Field & Board View (includes active powerMod)
  const totalBoardPower = activeBattlefieldEntries.reduce((sum, { token, state }) => {
    if (token.behavior !== 'creature') return sum;
    const numericPower = Number(token.power);
    if (!Number.isFinite(numericPower)) return sum;
    const effectivePower = Math.max(0, numericPower + activeModifiers.powerMod);
    return (
      sum +
      effectivePower *
        (state.activeCount + state.engagedCount + (state.tappedCount || 0) + (state.sickCount || 0))
    );
  }, 0);
  const attackingCreaturesCount = activeBattlefieldEntries.reduce(
    (sum, { token, state }) => (token.behavior === 'creature' ? sum + state.engagedCount : sum),
    0
  );
  const attackingDamage = activeBattlefieldEntries.reduce((sum, { token, state }) => {
    if (token.behavior !== 'creature' || state.engagedCount <= 0) return sum;
    const numericPower = Number(token.power);
    if (!Number.isFinite(numericPower)) return sum;
    const effectivePower = Math.max(0, numericPower + activeModifiers.powerMod);
    return sum + effectivePower * state.engagedCount;
  }, 0);
  const effectiveBoardColumns: 2 | 3 = boardColumnsOverride ?? 3;

  const normalizedQuery = catalogSearch.trim().toLowerCase();
  const filteredTokens = (activeDeck?.tokens || []).filter((token) => {
    const state = activeBoard[token.scryfallId];
    const count =
      (state?.activeCount || 0) +
      (state?.engagedCount || 0) +
      (state?.tappedCount || 0) +
      (state?.sickCount || 0);

    if (catalogFilter === 'active' && count === 0) return false;
    if (catalogFilter === 'creature' && token.behavior !== 'creature') return false;
    if (catalogFilter === 'artifact' && token.behavior === 'creature') return false;

    if (!normalizedQuery) return true;
    return (
      token.name.toLowerCase().includes(normalizedQuery) ||
      token.typeLine.toLowerCase().includes(normalizedQuery) ||
      token.oracleText.toLowerCase().includes(normalizedQuery)
    );
  });

  // Compute A-Z quick-jump letters (only shown when a list has 12+ tokens & 4+ starting letters)
  const catalogLetters = [...new Set(filteredTokens.map((t) => getTokenIndexLetter(t.name)))];
  const showCatalogAlphabetRail =
    filteredTokens.length >= ALPHABET_RAIL_MIN_ITEMS &&
    catalogLetters.length >= ALPHABET_RAIL_MIN_LETTERS;

  const fieldLetters = [
    ...new Set(activeBattlefieldEntries.map(({ token }) => getTokenIndexLetter(token.name))),
  ];
  const showFieldAlphabetRail =
    fieldViewMode === 'controls' &&
    activeBattlefieldEntries.length >= ALPHABET_RAIL_MIN_ITEMS &&
    fieldLetters.length >= ALPHABET_RAIL_MIN_LETTERS;

  const scrollListToLetter = useCallback(
    (container: HTMLDivElement | null, prefix: 'catalog' | 'field', letter: string) => {
      if (!container) return;
      const anchorKey = `${prefix}-${letter}`;
      const anchor = container.querySelector<HTMLElement>(
        `[data-letter-anchor="${anchorKey}"]`
      );
      if (!anchor) return;
      if (prefix === 'catalog') setCatalogCurrentLetter(letter);
      else setFieldCurrentLetter(letter);

      // Lock out onScroll row-tie recalculation briefly so jumping to a mid-row letter stays locked
      jumpLockUntilRef.current = Date.now() + 250;

      // Briefly pulse the exact target card so the eye locks onto it immediately in 2-4 column rows
      setJumpedAnchorKey(anchorKey);
      if (jumpHighlightTimerRef.current !== null) {
        window.clearTimeout(jumpHighlightTimerRef.current);
      }
      jumpHighlightTimerRef.current = window.setTimeout(() => {
        jumpHighlightTimerRef.current = null;
        setJumpedAnchorKey(null);
      }, 950);

      container.scrollTo({
        top: Math.max(0, anchor.offsetTop - 8),
        behavior: 'auto',
      });
    },
    []
  );

  const scheduleRailHide = useCallback((prefix: 'catalog' | 'field') => {
    const timerRef = prefix === 'catalog' ? catalogHideTimerRef : fieldHideTimerRef;
    const scrubbingRef = prefix === 'catalog' ? catalogScrubbingRef : fieldScrubbingRef;
    const setVisible = prefix === 'catalog' ? setCatalogRailVisible : setFieldRailVisible;

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      if (!scrubbingRef.current) {
        setVisible(false);
      }
    }, 525);
  }, []);

  const handleListScroll = useCallback(
    (container: HTMLDivElement | null, prefix: 'catalog' | 'field', enabled: boolean) => {
      if (!container || !enabled) return;

      const setVisible = prefix === 'catalog' ? setCatalogRailVisible : setFieldRailVisible;
      const setLetter = prefix === 'catalog' ? setCatalogCurrentLetter : setFieldCurrentLetter;
      const scrubbingRef = prefix === 'catalog' ? catalogScrubbingRef : fieldScrubbingRef;

      // On wide multi-column screens, only show the A-Z rail when the list has meaningful vertical overflow
      const hasMeaningfulOverflow =
        container.clientHeight === 0 || container.scrollHeight > container.clientHeight * 1.25;
      if (!hasMeaningfulOverflow && !scrubbingRef.current) {
        setVisible(false);
        return;
      }

      setVisible(true);
      scheduleRailHide(prefix);

      // Preserve the user's chosen mid-row letter while scrubbing or immediately after a rail jump
      if (scrubbingRef.current || Date.now() < jumpLockUntilRef.current) {
        return;
      }

      // Determine the FIRST letter of the topmost visible row (handles multi-column shared offsetTop ties)
      const anchors = container.querySelectorAll<HTMLElement>(
        `[data-letter-anchor^="${prefix}-"]`
      );
      const scrollThreshold = container.scrollTop + 28;
      let active: string | null = null;
      let activeRowTop = -Infinity;
      for (const el of anchors) {
        if (el.offsetTop <= scrollThreshold) {
          if (active === null || el.offsetTop > activeRowTop + 4) {
            active = el.dataset.letterAnchor?.slice(prefix.length + 1) || null;
            activeRowTop = el.offsetTop;
          }
        } else {
          break;
        }
      }
      if (!active && anchors.length > 0) {
        active = anchors[0].dataset.letterAnchor?.slice(prefix.length + 1) || null;
      }
      if (active) setLetter(active);
    },
    [scheduleRailHide]
  );

  return (
    <div className="h-[100dvh] w-full tabletop-bg text-app-ink flex overflow-hidden">
      {/* Full-bleed responsive carved grimoire frame across phones, foldables, and tablets */}
      <div className="relative flex flex-col w-full h-full bg-transparent">
        {/* Horizontal swipe pager (all 3 screens mounted side-by-side) */}
        <div
          ref={pagerRef}
          onScroll={handlePagerScroll}
          onTouchStart={() => {
            if (programmaticTargetRef.current !== null) clearProgrammaticLock();
          }}
          onWheel={() => {
            if (programmaticTargetRef.current !== null) clearProgrammaticLock();
          }}
          onPointerDown={handleMousePointerDown}
          onPointerMove={handleMousePointerMove}
          onPointerUp={finishMouseDrag}
          onPointerCancel={finishMouseDrag}
          onPointerLeave={finishMouseDrag}
          className="flex-1 flex overflow-x-auto overflow-y-hidden pager-track no-scrollbar select-none"
        >
          {/* SCREEN 1: DECKS */}
          <section className="w-full h-full flex-shrink-0 pager-pane flex flex-col overflow-hidden">
            <header className="landscape-header px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-3.5 flex items-center justify-between gap-2.5">
              <div className="min-w-0">
                <h1 className="font-display text-xl font-bold tracking-wider text-[#F6EEDD] truncate">
                  Deck List
                </h1>
                <p className="font-rules italic text-[13px] text-app-muted mt-0.5 truncate">
                  Choose a deck or swipe right
                </p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setIsScreenTimerModalOpen(true);
                  }}
                  className={`h-9 rounded-xl active:scale-95 transition-all flex items-center justify-center gap-1 ${
                    screenTimer.option === 'off'
                      ? 'w-9 mtg-btn text-app-muted hover:text-[#F4DFA6]'
                      : typeof screenTimer.option === 'number'
                      ? 'px-2.5 mtg-btn-active text-[11px] font-bold tabular-nums'
                      : 'w-9 mtg-btn-active'
                  }`}
                  aria-label="Screen awake timer"
                  title={
                    screenTimer.option === 'off'
                      ? 'Screen timer: Off'
                      : screenTimer.option === 'always'
                      ? 'Screen stays awake'
                      : `Screen timer: ${screenTimer.option}m`
                  }
                >
                  {screenTimer.option === 'off' ? <Moon size={15} /> : <Sun size={15} />}
                  {typeof screenTimer.option === 'number' && <span>{screenTimer.option}m</span>}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setIsGuideModalOpen(true);
                  }}
                  className="w-9 h-9 rounded-xl mtg-btn text-app-muted hover:text-[#F4DFA6] active:scale-95 transition-all flex items-center justify-center"
                  aria-label="User guide"
                  title="User Guide"
                >
                  <BookOpen size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsAboutModalOpen(true)}
                  className="w-9 h-9 rounded-xl mtg-btn text-app-muted hover:text-[#F4DFA6] active:scale-95 transition-all flex items-center justify-center"
                  aria-label="About and legal notices"
                  title="About"
                >
                  <Info size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsImportModalOpen(true)}
                  className="h-9 px-3.5 rounded-xl mtg-btn-gold font-display font-bold text-xs tracking-wide flex items-center gap-1.5 active:scale-95 transition-all"
                >
                  <Plus size={15} strokeWidth={2.5} />
                  Import
                </button>
              </div>
            </header>
            <div className="wubrg-divider flex-shrink-0" />

            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 no-scrollbar">
              {decks.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-6 py-12">
                  <div className="w-16 h-16 rounded-2xl overflow-hidden border border-[#D4AF66]/45 shadow-brass mb-4">
                    <img src="/pwa-192x192.png" alt="MTG Token Tracker" className="w-full h-full object-cover" />
                  </div>
                  <h2 className="font-display text-lg font-bold tracking-wide text-[#F6EEDD]">
                    No decks yet
                  </h2>
                  <p className="font-rules text-[14px] text-app-muted mt-1.5 max-w-[270px] leading-relaxed">
                    Import a deck from ManaBox, Archidekt, Moxfield, or a file to summon its full Scryfall token library.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsImportModalOpen(true)}
                    className="mt-5 h-11 px-5 rounded-xl mtg-btn-gold font-display font-bold text-sm tracking-wide flex items-center gap-2 active:scale-95 transition-all"
                  >
                    <Plus size={16} strokeWidth={2.5} />
                    Import your first deck
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsGuideModalOpen(true)}
                    className="mt-2.5 h-9 px-4 rounded-xl mtg-btn font-display text-xs font-semibold tracking-wide text-app-muted hover:text-[#F4DFA6] flex items-center gap-1.5 active:scale-95 transition-all"
                  >
                    <BookOpen size={14} />
                    Read User Guide
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {decks.map((deck) => {
                    const isSelected = deck.id === activeDeckId;
                    const previewArts = deck.tokens.filter((t) => t.artUri).slice(0, 4);
                    const deckBoard = boardStates[deck.id] || {};
                    const deckOnField = Object.values(deckBoard).reduce(
                      (sum, s) =>
                        sum + s.activeCount + s.engagedCount + (s.tappedCount || 0) + (s.sickCount || 0),
                      0
                    );

                    return (
                      <div
                        key={deck.id}
                        onClick={() => {
                          setActiveDeckId(deck.id);
                          setCatalogSearch('');
                          setCatalogFilter('all');
                          navigateToScreen('catalog');
                        }}
                        className={`p-3.5 rounded-xl border cursor-pointer transition-all active:scale-[0.99] ${
                          isSelected
                            ? 'mtg-panel-active border-[#D4AF66]/55'
                            : 'mtg-panel border-[#D4AF66]/[0.16] hover:border-[#D4AF66]/35'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          {/* 2x2 Scryfall token art mosaic */}
                          <div className="w-14 h-14 rounded-lg overflow-hidden bg-[#100D0A] border border-[#D4AF66]/30 flex-shrink-0 grid grid-cols-2 grid-rows-2 gap-[1px] shadow-md">
                            {previewArts.length > 0 ? (
                              previewArts.map((t) => (
                                <img
                                  key={t.scryfallId}
                                  src={t.artUri}
                                  alt=""
                                  loading="lazy"
                                  className="w-full h-full object-cover"
                                />
                              ))
                            ) : (
                              <div className="col-span-2 row-span-2 flex items-center justify-center text-app-brass/40">
                                <Layers size={20} />
                              </div>
                            )}
                          </div>

                          {/* Deck info */}
                          <div className="flex-1 min-w-0">
                            <h3 className="font-display font-bold text-[16px] leading-snug text-[#F6EEDD] truncate tracking-wide">
                              {deck.name}
                            </h3>
                            <div className="flex items-center flex-wrap gap-1.5 mt-1.5">
                              <span
                                className={`px-2 py-1 rounded-full text-[11px] font-semibold border tabular-nums leading-none ${
                                  deckOnField > 0
                                    ? 'bg-[#D4AF66]/18 text-[#F4DFA6] border-[#D4AF66]/40'
                                    : 'bg-[#221C17] text-app-muted border-[#D4AF66]/18'
                                }`}
                              >
                                {deck.tokens.length} tokens
                                {deckOnField > 0 ? ` · ${deckOnField} in play` : ''}
                              </span>
                              {deck.source && SOURCE_LABELS[deck.source] && (
                                <span className="px-2 py-1 rounded-full text-[10px] font-medium bg-[#1B1612] text-app-muted border border-[#D4AF66]/15 leading-none">
                                  {SOURCE_LABELS[deck.source]}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Deck actions */}
                          <div className="flex items-center gap-1 flex-shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                triggerHaptic('light');
                                setSettingsDeckId(deck.id);
                              }}
                              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center mtg-btn text-app-muted hover:text-[#F4DFA6] active:scale-95 transition-all"
                              aria-label={`Token art settings for ${deck.name}`}
                              title="Customize token set art"
                            >
                              <Settings size={14} />
                            </button>
                            {deck.rawDecklist && deck.rawDecklist !== 'Sample deck' && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRefreshDeck(deck);
                                }}
                                disabled={refreshingDeckId === deck.id}
                                className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center mtg-btn text-app-muted hover:text-[#F4DFA6] active:scale-95 transition-all disabled:opacity-40"
                                aria-label={`Refresh tokens for ${deck.name}`}
                                title="Re-fetch tokens from Scryfall"
                              >
                                <RefreshCw
                                  size={14}
                                  className={refreshingDeckId === deck.id ? 'animate-spin' : ''}
                                />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteDeck(deck.id);
                              }}
                              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center mtg-btn text-app-muted hover:text-[#FFD2CE] hover:border-[#C83E37]/50 active:scale-95 transition-all"
                              aria-label={`Delete ${deck.name}`}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsImportModalOpen(true)}
                    className="w-full py-4 rounded-xl border border-dashed border-[#D4AF66]/25 text-app-muted text-sm font-medium hover:border-[#D4AF66]/55 hover:text-[#F4DFA6] active:scale-[0.99] transition-all flex items-center justify-center gap-2"
                  >
                    <Plus size={16} />
                    Import decklist from Scryfall
                  </button>
                </>
              )}
            </div>
          </section>

          {/* SCREEN 2: TOKEN CATALOG */}
          <section className="w-full h-full flex-shrink-0 pager-pane flex flex-col overflow-hidden">
            <header className="landscape-header px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h1 className="font-display text-lg font-bold tracking-wider text-[#F6EEDD] truncate">
                  {activeDeck ? activeDeck.name : 'Token Catalog'}
                </h1>
                <span className="text-xs text-app-muted tabular-nums flex-shrink-0">
                  {filteredTokens.length}
                  {filteredTokens.length !== (activeDeck?.tokens.length || 0)
                    ? ` / ${activeDeck?.tokens.length || 0}`
                    : ''}{' '}
                  tokens
                </span>
              </div>

              {/* Action bar matching Field: persistent Modifiers button + separate active badge + Clear all */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setIsModifiersModalOpen(true)}
                    className="h-8 px-2.5 rounded-lg mtg-btn font-display text-[11px] font-bold tracking-wider text-app-ink flex items-center gap-1.5 active:scale-95 transition-all flex-shrink-0"
                    title="Token multipliers, anthems, and summoning sickness"
                  >
                    <Sparkles size={13} className="text-[#D4AF66]" />
                    <span>Modifiers</span>
                  </button>

                  {hasAnyModifier && activeModifierSummary && (
                    <button
                      type="button"
                      onClick={() => setIsModifiersModalOpen(true)}
                      className="h-8 px-2.5 rounded-lg mtg-btn-active text-[11px] font-bold truncate active:scale-95 transition-all tabular-nums"
                      title={`Active modifiers: ${activeModifierSummary}`}
                    >
                      {activeModifierSummary}
                    </button>
                  )}
                </div>

                {totalTokensOnField > 0 && (
                  <button
                    type="button"
                    onClick={handleClearBoard}
                    className={`h-8 px-2.5 rounded-lg text-xs font-semibold active:scale-95 transition-all flex-shrink-0 ${
                      confirmClearBoard
                        ? 'mtg-btn-combat'
                        : 'mtg-btn text-app-muted hover:text-[#FFD2CE]'
                    }`}
                    title="Reset all token quantities for a new game"
                  >
                    {confirmClearBoard ? 'Confirm clear' : 'Clear all'}
                  </button>
                )}
              </div>

              {/* Search bar + quick filter pills (stacks in portrait, single row in landscape/foldable) */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <div className="relative sm:flex-1 min-w-0">
                  <Search
                    size={15}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-app-brass/65 pointer-events-none"
                  />
                  <input
                    type="text"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder="Search tokens, types, keywords..."
                    className="w-full pl-9 pr-9 py-2 text-sm mtg-well rounded-xl text-app-ink placeholder-[#746A5B] focus:outline-none focus:border-[#D4AF66]/60 transition-colors"
                  />
                  {catalogSearch && (
                    <button
                      type="button"
                      onClick={() => setCatalogSearch('')}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-app-muted hover:text-[#F4DFA6]"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                {/* Quick filter pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-shrink-0">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'active', label: `On field (${activeBattlefieldEntries.length})` },
                      { id: 'creature', label: 'Creatures' },
                      { id: 'artifact', label: 'Artifacts & more' },
                    ] as { id: CatalogFilter; label: string }[]
                  ).map((chip) => {
                    const active = catalogFilter === chip.id;
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() => setCatalogFilter(chip.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all active:scale-95 ${
                          active
                            ? 'mtg-btn-active'
                            : 'mtg-btn text-app-muted hover:text-app-ink'
                        }`}
                      >
                        {chip.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </header>
            <div className="wubrg-divider flex-shrink-0" />

            <div className="relative flex-1 overflow-hidden">
              <div
                ref={catalogListRef}
                onScroll={() =>
                  handleListScroll(catalogListRef.current, 'catalog', showCatalogAlphabetRail)
                }
                className="relative h-full overflow-y-auto overscroll-y-contain px-3 py-3 space-y-2 no-scrollbar"
              >
                {!activeDeck ? (
                  <div className="h-full flex flex-col items-center justify-center text-center px-6 py-12">
                    <p className="font-rules italic text-[14px] text-app-muted">
                      Select or import a deck to view its tokens.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigateToScreen('decks')}
                      className="mt-4 px-4 py-2 rounded-xl mtg-btn-active font-display text-xs font-semibold tracking-wide active:scale-95 transition-all"
                    >
                      Go to Deck List
                    </button>
                  </div>
                ) : filteredTokens.length === 0 ? (
                  <div className="py-12 text-center">
                    <p className="font-rules italic text-[14px] text-app-muted">
                      {activeDeck.tokens.length
                        ? 'No tokens match this filter.'
                        : 'No tokens found for this deck.'}
                    </p>
                    {(catalogSearch || catalogFilter !== 'all') && (
                      <button
                        type="button"
                        onClick={() => {
                          setCatalogSearch('');
                          setCatalogFilter('all');
                        }}
                        className="mt-3 px-3.5 py-1.5 rounded-lg mtg-btn-active text-xs font-semibold active:scale-95 transition-all"
                      >
                        Reset filter
                      </button>
                    )}
                  </div>
                ) : (
                  (() => {
                    const seenLetters = new Set<string>();
                    return (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-2.5">
                        {filteredTokens.map((token) => {
                          const letter = getTokenIndexLetter(token.name);
                          const isFirstForLetter = !seenLetters.has(letter);
                          if (isFirstForLetter) seenLetters.add(letter);
                          const anchorKey = isFirstForLetter ? `catalog-${letter}` : undefined;
                          const isJumpTarget = Boolean(anchorKey && jumpedAnchorKey === anchorKey);

                          return (
                            <div
                              key={token.scryfallId}
                              data-letter-anchor={anchorKey}
                              className={`rounded-xl transition-shadow duration-300 ${
                                isJumpTarget
                                  ? 'ring-2 ring-[#F4DFA6]/85 shadow-[0_0_20px_rgba(212,175,102,0.45)]'
                                  : ''
                              }`}
                            >
                              <CatalogTokenRow
                                token={token}
                                activeCount={activeBoard[token.scryfallId]?.activeCount || 0}
                                engagedCount={activeBoard[token.scryfallId]?.engagedCount || 0}
                                tappedCount={activeBoard[token.scryfallId]?.tappedCount || 0}
                                sickCount={activeBoard[token.scryfallId]?.sickCount || 0}
                                tokenMultiplier={activeModifiers.tokenMultiplier}
                                onActivate={() => handleActivate(token)}
                                onDeactivate={() => handleDeactivate(token)}
                                onPreview={() => handleTokenPreview(token)}
                              />
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()
                )}
              </div>

              {showCatalogAlphabetRail && (
                <AlphabetIndexRail
                  letters={catalogLetters}
                  currentLetter={catalogCurrentLetter ?? catalogLetters[0] ?? null}
                  isVisible={catalogRailVisible}
                  onSelectLetter={(letter) =>
                    scrollListToLetter(catalogListRef.current, 'catalog', letter)
                  }
                  onScrubChange={(scrubbing) => {
                    catalogScrubbingRef.current = scrubbing;
                    if (scrubbing) {
                      setCatalogRailVisible(true);
                      if (catalogHideTimerRef.current !== null) {
                        window.clearTimeout(catalogHideTimerRef.current);
                      }
                    } else {
                      scheduleRailHide('catalog');
                    }
                  }}
                />
              )}
            </div>
          </section>

          {/* SCREEN 3: ACTIVE BATTLEFIELD (with Control / Board View toggle) */}
          <section className="w-full h-full flex-shrink-0 pager-pane flex flex-col overflow-hidden">
            <div className="flex-1 flex flex-col overflow-hidden">
              <header className="landscape-header px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h1 className="font-display text-xl font-bold tracking-wider text-[#F6EEDD] truncate">
                      {fieldViewMode === 'board' ? 'Board View' : 'Battlefield'}
                    </h1>
                    <p className="text-xs text-app-muted mt-0.5 tabular-nums truncate">
                      {totalTokensOnField === 0 ? (
                        <span className="font-rules italic text-[13px]">Ready for battle</span>
                      ) : attackingCreaturesCount > 0 ? (
                        <span className="text-[#FFD2CE] font-semibold">
                          {attackingCreaturesCount} attacking · {attackingDamage} dmg
                          {totalTappedCount > 0 ? ` · ${totalTappedCount} tapped` : ''}
                        </span>
                      ) : totalTappedCount > 0 ? (
                        <span className="text-[#A8CDF0] font-medium">
                          {totalTokensOnField} tokens · {totalTappedCount} tapped
                        </span>
                      ) : totalBoardPower > 0 ? (
                        `${totalTokensOnField} tokens · ${totalBoardPower} pwr`
                      ) : (
                        `${totalTokensOnField} token${totalTokensOnField === 1 ? '' : 's'} in play`
                      )}
                    </p>
                  </div>

                  {/* Segmented View Mode Toggle: List Controls <-> Avatar Board */}
                  <div className="flex items-center p-1 rounded-xl mtg-well flex-shrink-0 gap-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        setFieldViewMode('controls');
                        setIsBoardFlipped(false);
                      }}
                      aria-label="Control list view"
                      className={`h-8 px-2.5 rounded-lg font-display text-[11px] font-bold tracking-wider flex items-center gap-1.5 transition-all active:scale-95 ${
                        fieldViewMode === 'controls'
                          ? 'mtg-btn-active'
                          : 'text-app-muted hover:text-app-ink border border-transparent'
                      }`}
                    >
                      <List size={13} />
                      <span>List</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        setFieldViewMode('board');
                      }}
                      aria-label="Opponent board avatar view"
                      className={`h-8 px-2.5 rounded-lg font-display text-[11px] font-bold tracking-wider flex items-center gap-1.5 transition-all active:scale-95 ${
                        fieldViewMode === 'board'
                          ? 'mtg-btn-active'
                          : 'text-app-muted hover:text-app-ink border border-transparent'
                      }`}
                    >
                      <Grid2x2 size={13} />
                      <span>Board</span>
                    </button>
                  </div>
                </div>

                {/* Contextual action bar for active mode */}
                {fieldViewMode === 'controls' ? (
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => setIsModifiersModalOpen(true)}
                        className="h-8 px-2.5 rounded-lg mtg-btn font-display text-[11px] font-bold tracking-wider text-app-ink flex items-center gap-1.5 whitespace-nowrap active:scale-95 transition-all flex-shrink-0"
                        title="Token multipliers, anthems, and summoning sickness"
                      >
                        <Sparkles size={13} className="text-[#D4AF66]" />
                        <span>Modifiers</span>
                      </button>

                      {hasAnyModifier && activeModifierSummary && (
                        <button
                          type="button"
                          onClick={() => setIsModifiersModalOpen(true)}
                          className="h-8 px-2 rounded-lg mtg-btn-active text-[11px] font-bold truncate max-w-full active:scale-95 transition-all tabular-nums"
                          title={`Active modifiers: ${activeModifierSummary}`}
                        >
                          {activeModifierSummary}
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {totalTokensOnField > 0 && (
                        <button
                          type="button"
                          onClick={handleClearBoard}
                          className={`h-8 px-2.5 rounded-lg text-xs font-semibold whitespace-nowrap active:scale-95 transition-all ${
                            confirmClearBoard
                              ? 'mtg-btn-combat'
                              : 'mtg-btn text-app-muted hover:text-[#FFD2CE]'
                          }`}
                          title="Clear all tokens from battlefield"
                        >
                          {confirmClearBoard ? 'Confirm' : 'Clear'}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={handleEndTurn}
                        disabled={!canEndTurn}
                        className={`h-8 px-2.5 rounded-lg font-display font-bold text-[11px] tracking-wider whitespace-nowrap flex items-center gap-1.5 transition-all ${
                          canEndTurn
                            ? 'mtg-btn-gold active:scale-95'
                            : 'mtg-well text-app-muted/45 cursor-not-allowed'
                        }`}
                      >
                        <RotateCcw size={12} />
                        End turn
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => setIsModifiersModalOpen(true)}
                        className="h-8 px-2.5 rounded-lg mtg-btn font-display text-[11px] font-bold tracking-wider text-app-ink flex items-center gap-1.5 whitespace-nowrap active:scale-95 transition-all flex-shrink-0"
                        title="Token multipliers, anthems, and summoning sickness"
                      >
                        <Sparkles size={13} className="text-[#D4AF66]" />
                        <span>Modifiers</span>
                      </button>

                      {hasAnyModifier && activeModifierSummary && (
                        <button
                          type="button"
                          onClick={() => setIsModifiersModalOpen(true)}
                          className="h-8 px-2 rounded-lg mtg-btn-active text-[11px] font-bold truncate max-w-[140px] sm:max-w-[220px] active:scale-95 transition-all tabular-nums"
                          title={`Active modifiers: ${activeModifierSummary}`}
                        >
                          {activeModifierSummary}
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap justify-end ml-auto">
                      {activeBattlefieldEntries.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            triggerHaptic('light');
                            setBoardColumnsOverride(effectiveBoardColumns === 2 ? 3 : 2);
                          }}
                          className="h-8 px-2 rounded-lg mtg-btn font-display text-[11px] font-bold text-app-ink hover:text-[#F7E5B4] whitespace-nowrap active:scale-95 transition-all tabular-nums"
                          title="Toggle tile size"
                        >
                          {effectiveBoardColumns}×
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          setIsBoardFlipped((prev) => !prev);
                        }}
                        className={`h-8 px-2 rounded-lg font-display text-[11px] font-bold tracking-wider whitespace-nowrap flex items-center gap-1 active:scale-95 transition-all ${
                          isBoardFlipped
                            ? 'mtg-btn-active'
                            : 'mtg-btn text-app-ink hover:text-[#F7E5B4]'
                        }`}
                        title="Flip 180° for opponents across the table"
                      >
                        <FlipVertical2 size={13} className={isBoardFlipped ? 'text-[#F7E5B4]' : 'text-[#D4AF66]'} />
                        Flip
                      </button>
                      {totalTokensOnField > 0 && (
                        <button
                          type="button"
                          onClick={handleClearBoard}
                          className={`h-8 px-2 rounded-lg text-xs font-semibold whitespace-nowrap active:scale-95 transition-all ${
                            confirmClearBoard
                              ? 'mtg-btn-combat'
                              : 'mtg-btn text-app-muted hover:text-[#FFD2CE]'
                          }`}
                          title="Clear all tokens from battlefield"
                        >
                          {confirmClearBoard ? 'Confirm' : 'Clear'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleEndTurn}
                        disabled={!canEndTurn}
                        className={`h-8 px-2.5 rounded-lg font-display font-bold text-[11px] tracking-wider whitespace-nowrap flex items-center gap-1 transition-all ${
                          canEndTurn
                            ? 'mtg-btn-gold active:scale-95'
                            : 'mtg-well text-app-muted/45 cursor-not-allowed'
                        }`}
                      >
                        <RotateCcw size={12} />
                        End turn
                      </button>
                    </div>
                  </div>
                )}
              </header>
              <div className="wubrg-divider flex-shrink-0" />

              <div className="relative flex-1 overflow-hidden">
                <div
                  ref={fieldListRef}
                  onScroll={() =>
                    handleListScroll(fieldListRef.current, 'field', showFieldAlphabetRail)
                  }
                  className="relative h-full overflow-y-auto overscroll-y-contain px-3 py-3 space-y-2.5 no-scrollbar"
                >
                  {activeBattlefieldEntries.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center px-6 py-12">
                      <div className="w-12 h-12 rounded-2xl mtg-panel border border-[#D4AF66]/25 flex items-center justify-center text-[#D4AF66]/75 mb-3">
                        {fieldViewMode === 'board' ? <Grid2x2 size={22} /> : <Swords size={22} />}
                      </div>
                      <h2 className="font-display text-base font-bold tracking-wide text-[#F6EEDD]">
                        Battlefield is empty
                      </h2>
                      <p className="font-rules italic text-[14px] text-app-muted mt-1.5 max-w-[240px] leading-relaxed">
                        Swipe right to the Catalog to summon tokens onto the battlefield.
                      </p>
                      <button
                        type="button"
                        onClick={() => navigateToScreen('catalog')}
                        className="mt-4 px-4 py-2 rounded-xl mtg-btn-active font-display text-xs font-bold tracking-wide active:scale-95 transition-all"
                      >
                        Open Catalog
                      </button>
                    </div>
                  ) : fieldViewMode === 'board' ? (
                    <div
                      className={`transition-transform duration-300 ${
                        isBoardFlipped ? 'rotate-180' : ''
                      }`}
                    >
                      <BoardSummaryGrid
                        entries={activeBattlefieldEntries}
                        columns={effectiveBoardColumns}
                        modifiers={activeModifiers}
                        onPreview={(token) => handleTokenPreview(token, true)}
                      />
                    </div>
                  ) : (
                    (() => {
                      const seenLetters = new Set<string>();
                      return (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 items-start">
                          {activeBattlefieldEntries.map(({ token, state }) => {
                            const letter = getTokenIndexLetter(token.name);
                            const isFirstForLetter = !seenLetters.has(letter);
                            if (isFirstForLetter) seenLetters.add(letter);
                            const anchorKey = isFirstForLetter ? `field-${letter}` : undefined;
                            const isJumpTarget = Boolean(anchorKey && jumpedAnchorKey === anchorKey);

                            return (
                              <div
                                key={token.scryfallId}
                                data-letter-anchor={anchorKey}
                                className={`rounded-xl transition-shadow duration-300 ${
                                  isJumpTarget
                                    ? 'ring-2 ring-[#F4DFA6]/85 shadow-[0_0_20px_rgba(212,175,102,0.45)]'
                                    : ''
                                }`}
                              >
                                <BattlefieldTokenRow
                                  token={token}
                                  activeCount={state.activeCount}
                                  engagedCount={state.engagedCount}
                                  tappedCount={state.tappedCount || 0}
                                  sickCount={state.sickCount || 0}
                                  powerMod={activeModifiers.powerMod}
                                  toughnessMod={activeModifiers.toughnessMod}
                                  tokenMultiplier={activeModifiers.tokenMultiplier}
                                  onActivate={() => handleActivate(token)}
                                  onDeactivate={() => handleDeactivate(token)}
                                  onAttack={() => handleEngageOne(token)}
                                  onAttackAll={() => handleEngageAll(token)}
                                  onUnengage={() => handleUnengageOne(token)}
                                  onKillEngaged={() => handleKillEngaged(token)}
                                  onTap={() => handleTapOne(token)}
                                  onTapAll={() => handleTapAll(token)}
                                  onUntap={() => handleUntapOne(token)}
                                  onSacrifice={() => handleSacrifice(token)}
                                  onPreview={() => handleTokenPreview(token)}
                                />
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()
                  )}
                </div>

                {showFieldAlphabetRail && (
                  <AlphabetIndexRail
                    letters={fieldLetters}
                    currentLetter={fieldCurrentLetter ?? fieldLetters[0] ?? null}
                    isVisible={fieldRailVisible}
                    onSelectLetter={(letter) =>
                      scrollListToLetter(fieldListRef.current, 'field', letter)
                    }
                    onScrubChange={(scrubbing) => {
                      fieldScrubbingRef.current = scrubbing;
                      if (scrubbing) {
                        setFieldRailVisible(true);
                        if (fieldHideTimerRef.current !== null) {
                          window.clearTimeout(fieldHideTimerRef.current);
                        }
                      } else {
                        scheduleRailHide('field');
                      }
                    }}
                  />
                )}
              </div>
            </div>
          </section>
        </div>

        {/* Mobile-first 3-tab Engraved Grimoire Dock */}
        <div className="wubrg-divider flex-shrink-0" />
        <nav
          aria-label="Primary navigation"
          className="landscape-dock dock-glass px-3 sm:px-4 pt-2 pb-[max(0.65rem,env(safe-area-inset-bottom))] flex-shrink-0"
        >
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 w-full">
            <button
              type="button"
              onClick={() => navigateToScreen('decks')}
              className={`landscape-dock-btn h-11 rounded-xl flex items-center justify-center gap-2 font-display text-[11px] font-bold tracking-wider transition-all active:scale-[0.97] ${
                currentScreen === 'decks'
                  ? 'mtg-btn-active'
                  : 'text-app-muted hover:text-app-ink border border-transparent'
              }`}
            >
              <Layers size={15} />
              <span>Deck List</span>
            </button>

            <button
              type="button"
              onClick={() => navigateToScreen('catalog')}
              className={`landscape-dock-btn h-11 rounded-xl flex items-center justify-center gap-2 font-display text-[11px] font-bold tracking-wider transition-all active:scale-[0.97] ${
                currentScreen === 'catalog'
                  ? 'mtg-btn-active'
                  : 'text-app-muted hover:text-app-ink border border-transparent'
              }`}
            >
              <LayoutGrid size={15} />
              <span>Catalog</span>
            </button>

            <button
              type="button"
              onClick={() => navigateToScreen('battlefield')}
              className={`landscape-dock-btn h-11 rounded-xl flex items-center justify-center gap-1.5 font-display text-[11px] font-bold tracking-wider transition-all active:scale-[0.97] ${
                currentScreen === 'battlefield'
                  ? hasEngagedTokens
                    ? 'mtg-btn-combat'
                    : 'mtg-btn-active'
                  : 'text-app-muted hover:text-app-ink border border-transparent'
              }`}
            >
              <Swords size={15} />
              <span>Field</span>
              {totalTokensOnField > 0 && (
                <span
                  className={`ml-0.5 px-1.5 py-0.5 rounded-full font-sans text-[10px] font-bold tabular-nums leading-none ${
                    hasEngagedTokens
                      ? 'bg-[#C83E37] text-white'
                      : 'bg-[#D4AF66] text-[#140F0A]'
                  }`}
                >
                  {totalTokensOnField}
                </span>
              )}
            </button>
          </div>
        </nav>
      </div>

      {/* Modals */}
      <ImportDeckModal
        isOpen={isImportModalOpen}
        onClose={() => {
          setIsImportModalOpen(false);
          setSharedImport(null);
        }}
        onImport={handleImportDeck}
        initialSharedText={sharedImport?.text}
        initialSharedUrl={sharedImport?.url}
        initialSharedTitle={sharedImport?.title}
      />

      <TokenPreviewModal
        isOpen={isPreviewModalOpen}
        onClose={() => setIsPreviewModalOpen(false)}
        fullCardUri={activeTokenForPreview?.fullCardUri || ''}
        name={activeTokenForPreview?.name}
        artist={activeTokenForPreview?.artist}
        token={activeTokenForPreview}
        tokenState={
          activeTokenForPreview ? activeBoard[activeTokenForPreview.scryfallId] : undefined
        }
        modifiers={activeModifiers}
        actions={
          previewWithControls && activeTokenForPreview
            ? {
                onActivate: () => handleActivate(activeTokenForPreview),
                onDeactivate: () => handleDeactivate(activeTokenForPreview),
                onAttack: () => handleEngageOne(activeTokenForPreview),
                onAttackAll: () => handleEngageAll(activeTokenForPreview),
                onUnengage: () => handleUnengageOne(activeTokenForPreview),
                onKillEngaged: () => handleKillEngaged(activeTokenForPreview),
                onTap: () => handleTapOne(activeTokenForPreview),
                onTapAll: () => handleTapAll(activeTokenForPreview),
                onUntap: () => handleUntapOne(activeTokenForPreview),
                onSacrifice: () => handleSacrifice(activeTokenForPreview),
              }
            : undefined
        }
      />

      <AboutModal
        isOpen={isAboutModalOpen}
        onClose={() => setIsAboutModalOpen(false)}
      />

      <UserGuideModal
        isOpen={isGuideModalOpen}
        onClose={() => setIsGuideModalOpen(false)}
      />

      <BoardModifiersModal
        isOpen={isModifiersModalOpen}
        onClose={() => setIsModifiersModalOpen(false)}
        modifiers={activeModifiers}
        onChange={handleUpdateModifiers}
        screenTimerOption={screenTimer.option}
        onChangeScreenTimer={screenTimer.setOption}
        screenTimerRemaining={screenTimer.remainingSeconds}
      />

      <ScreenTimerModal
        isOpen={isScreenTimerModalOpen}
        onClose={() => setIsScreenTimerModalOpen(false)}
        option={screenTimer.option}
        onChange={screenTimer.setOption}
        isHoldingWakeLock={screenTimer.isHoldingWakeLock}
        remainingSeconds={screenTimer.remainingSeconds}
      />

      <DeckSettingsModal
        isOpen={settingsDeckId !== null}
        deck={decks.find((d) => d.id === settingsDeckId) || null}
        onClose={() => setSettingsDeckId(null)}
        onUpdateDeckTokens={(deckId, updatedTokens) => {
          setDecks((prev) =>
            prev.map((d) => (d.id === deckId ? { ...d, tokens: updatedTokens } : d))
          );
        }}
      />
    </div>
  );
}
