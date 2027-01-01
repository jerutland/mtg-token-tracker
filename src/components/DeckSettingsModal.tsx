import { useState, useEffect, useMemo } from 'react';
import { X, Search, Palette, Layers, Check, ArrowLeft, Loader2, Sparkles } from 'lucide-react';
import { Deck, TokenDefinition } from '../types';
import {
  ScryfallTokenSet,
  TokenArtPrinting,
  fetchScryfallTokenSets,
  fetchSetTokenPrintings,
  fetchTokenArtPrintings,
  applySetArtToDeckTokens,
} from '../lib/scryfall';
import { triggerHaptic } from '../lib/native';
import { getManaIdentityBackground } from './ManaPips';

type SettingsTab = 'set' | 'individual';

interface DeckSettingsModalProps {
  isOpen: boolean;
  deck: Deck | null;
  onClose: () => void;
  onUpdateDeckTokens: (deckId: string, updatedTokens: TokenDefinition[]) => void;
}

/**
 * Per-deck art customization drawer:
 * - Apply a Magic set's token art to all matching tokens in the deck at once
 * - Browse and pick individual Scryfall art printings for any token
 */
export function DeckSettingsModal({
  isOpen,
  deck,
  onClose,
  onUpdateDeckTokens,
}: DeckSettingsModalProps) {
  const [tab, setTab] = useState<SettingsTab>('set');

  // Set-wide art picker state
  const [sets, setSets] = useState<ScryfallTokenSet[]>([]);
  const [setsLoading, setSetsLoading] = useState(false);
  const [setsError, setSetsError] = useState<string | null>(null);
  const [setSearch, setSetSearch] = useState('');
  const [applyingSetCode, setApplyingSetCode] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<{
    tone: 'success' | 'info' | 'error';
    message: string;
  } | null>(null);

  // Per-token art picker state
  const [tokenSearch, setTokenSearch] = useState('');
  const [selectedToken, setSelectedToken] = useState<TokenDefinition | null>(null);
  const [printings, setPrintings] = useState<TokenArtPrinting[]>([]);
  const [printingsLoading, setPrintingsLoading] = useState(false);
  const [printingsError, setPrintingsError] = useState<string | null>(null);

  // Reset modal internal state when opened for a deck
  useEffect(() => {
    if (!isOpen) return;
    setStatusBanner(null);
    setSelectedToken(null);
    setPrintings([]);
    setPrintingsError(null);
    setSetSearch('');
    setTokenSearch('');
  }, [isOpen, deck?.id]);

  // Escape key closes modal (or backs out of individual token gallery first)
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (selectedToken) {
          setSelectedToken(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, selectedToken, onClose]);

  // Load Scryfall token sets list when modal opens
  useEffect(() => {
    if (!isOpen || sets.length > 0) return;
    let cancelled = false;
    setSetsLoading(true);
    setSetsError(null);

    fetchScryfallTokenSets()
      .then((loaded) => {
        if (!cancelled) setSets(loaded);
      })
      .catch((err) => {
        if (!cancelled) {
          setSetsError(err instanceof Error ? err.message : 'Could not load sets from Scryfall.');
        }
      })
      .finally(() => {
        if (!cancelled) setSetsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, sets.length]);

  const filteredSets = useMemo(() => {
    const q = setSearch.trim().toLowerCase();
    if (!q) return sets.slice(0, 60);
    return sets
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.code.toLowerCase().includes(q) ||
          s.parentCode.toLowerCase().includes(q)
      )
      .slice(0, 60);
  }, [sets, setSearch]);

  const filteredTokens = useMemo(() => {
    if (!deck) return [];
    const q = tokenSearch.trim().toLowerCase();
    if (!q) return deck.tokens;
    return deck.tokens.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.typeLine.toLowerCase().includes(q) ||
        (t.setName || '').toLowerCase().includes(q)
    );
  }, [deck, tokenSearch]);

  if (!isOpen || !deck) return null;

  const handleApplySet = async (setItem: ScryfallTokenSet) => {
    setApplyingSetCode(setItem.code);
    setStatusBanner(null);
    triggerHaptic('light');

    try {
      const setPrintings = await fetchSetTokenPrintings(setItem.code);
      const { updatedTokens, matchedCount } = applySetArtToDeckTokens(deck.tokens, setPrintings);

      if (matchedCount === 0) {
        setStatusBanner({
          tone: 'info',
          message: `No matching tokens in ${setItem.name} (${setItem.parentCode}).`,
        });
      } else {
        onUpdateDeckTokens(deck.id, updatedTokens);
        triggerHaptic('medium');
        setStatusBanner({
          tone: 'success',
          message: `Updated ${matchedCount} of ${deck.tokens.length} token${
            deck.tokens.length === 1 ? '' : 's'
          } to ${setItem.name} art.`,
        });
      }
    } catch (err) {
      setStatusBanner({
        tone: 'error',
        message: err instanceof Error ? err.message : 'Failed to fetch set tokens from Scryfall.',
      });
    } finally {
      setApplyingSetCode(null);
    }
  };

  const handleOpenTokenGallery = async (token: TokenDefinition) => {
    triggerHaptic('light');
    setSelectedToken(token);
    setPrintings([]);
    setPrintingsError(null);
    setPrintingsLoading(true);

    try {
      const loaded = await fetchTokenArtPrintings(token);
      setPrintings(loaded);
      if (loaded.length === 0) {
        setPrintingsError('No alternate token printings found on Scryfall.');
      }
    } catch (err) {
      setPrintingsError(
        err instanceof Error ? err.message : 'Failed to fetch printings from Scryfall.'
      );
    } finally {
      setPrintingsLoading(false);
    }
  };

  const handleSelectPrinting = (printing: TokenArtPrinting) => {
    if (!selectedToken) return;
    triggerHaptic('medium');

    const updatedTokens = deck.tokens.map((t) =>
      t.scryfallId === selectedToken.scryfallId
        ? {
            ...t,
            artUri: printing.artUri,
            fullCardUri: printing.fullCardUri,
            artist: printing.artist,
            setCode: printing.setCode,
            setName: printing.setName,
          }
        : t
    );

    onUpdateDeckTokens(deck.id, updatedTokens);
    setSelectedToken({
      ...selectedToken,
      artUri: printing.artUri,
      fullCardUri: printing.fullCardUri,
      artist: printing.artist,
      setCode: printing.setCode,
      setName: printing.setName,
    });
    setStatusBanner({
      tone: 'success',
      message: `${selectedToken.name} art set to ${printing.setName} (${printing.setCode}).`,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="deck-settings-title"
    >
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />

      {/* Fixed-height modal sheet so tab switching never shifts layout */}
      <div className="relative w-full max-w-[440px] h-[min(640px,88dvh)] mtg-panel border border-[#D4AF66]/30 rounded-t-2xl sm:rounded-2xl shadow-2xl animate-scale-in overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 flex-shrink-0 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {selectedToken ? (
              <button
                type="button"
                onClick={() => setSelectedToken(null)}
                className="w-8 h-8 rounded-lg flex items-center justify-center mtg-btn text-[#F4DFA6] active:scale-95 transition-all flex-shrink-0"
                aria-label="Back to token list"
              >
                <ArrowLeft size={16} />
              </button>
            ) : (
              <Palette size={17} className="text-[#F4DFA6] flex-shrink-0" />
            )}
            <div className="min-w-0">
              <h2
                id="deck-settings-title"
                className="font-display text-base font-bold text-[#F6EEDD] tracking-wider truncate"
              >
                {selectedToken ? `${selectedToken.name} Art` : deck.name}
              </h2>
              <p className="font-rules italic text-[12px] text-app-muted truncate leading-tight">
                {selectedToken
                  ? 'Choose any Scryfall printing'
                  : 'Customize token set art for this deck'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center mtg-btn text-app-muted hover:text-[#F4DFA6] active:scale-95 transition-all flex-shrink-0"
            aria-label="Close deck settings"
          >
            <X size={18} />
          </button>
        </div>
        <div className="wubrg-divider flex-shrink-0" />

        {/* Mode tabs (hidden while drilling into a single token's art gallery) */}
        {!selectedToken && (
          <div className="px-5 pt-3.5 flex-shrink-0">
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl mtg-well">
              <button
                type="button"
                onClick={() => {
                  setTab('set');
                  setStatusBanner(null);
                }}
                className={`h-9 rounded-lg font-display text-[11px] font-bold tracking-wider flex items-center justify-center gap-1.5 transition-all active:scale-95 ${
                  tab === 'set'
                    ? 'mtg-btn-active'
                    : 'text-app-muted hover:text-app-ink border border-transparent'
                }`}
              >
                <Sparkles size={13} />
                All Tokens (Set)
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('individual');
                  setStatusBanner(null);
                }}
                className={`h-9 rounded-lg font-display text-[11px] font-bold tracking-wider flex items-center justify-center gap-1.5 transition-all active:scale-95 ${
                  tab === 'individual'
                    ? 'mtg-btn-active'
                    : 'text-app-muted hover:text-app-ink border border-transparent'
                }`}
              >
                <Layers size={13} />
                Each Token ({deck.tokens.length})
              </button>
            </div>
          </div>
        )}

        {/* Status feedback banner */}
        {statusBanner && (
          <div className="px-5 pt-3 flex-shrink-0">
            <div
              className={`px-3 py-2 rounded-xl text-xs font-medium border leading-snug ${
                statusBanner.tone === 'success'
                  ? 'bg-[#4B9460]/18 border-[#4B9460]/45 text-[#BEE6C9]'
                  : statusBanner.tone === 'error'
                  ? 'bg-[#C83E37]/18 border-[#C83E37]/45 text-[#FFD2CE]'
                  : 'mtg-well text-[#E6CFA0]'
              }`}
            >
              {statusBanner.message}
            </div>
          </div>
        )}

        {/* BODY VIEW A: ALL TOKENS BY SET */}
        {!selectedToken && tab === 'set' && (
          <div className="flex-1 flex flex-col min-h-0 px-5 pt-3.5 pb-4 gap-3">
            <div className="relative flex-shrink-0">
              <Search
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-app-brass/65 pointer-events-none"
              />
              <input
                type="text"
                value={setSearch}
                onChange={(e) => setSetSearch(e.target.value)}
                placeholder="Search set (Bloomburrow, BLB, LOTR, Fallout...)"
                className="w-full pl-9 pr-9 py-2 text-sm mtg-well rounded-xl text-app-ink placeholder-[#746A5B] focus:outline-none focus:border-[#D4AF66]/65 transition-colors"
              />
              {setSearch && (
                <button
                  type="button"
                  onClick={() => setSetSearch('')}
                  aria-label="Clear set search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-app-muted hover:text-[#F4DFA6]"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 no-scrollbar pr-0.5">
              {setsLoading ? (
                <div className="h-full flex flex-col items-center justify-center gap-2 text-app-muted py-10">
                  <Loader2 size={22} className="animate-spin text-[#D4AF66]" />
                  <span className="font-rules italic text-[14px]">Loading MTG sets from Scryfall...</span>
                </div>
              ) : setsError ? (
                <div className="p-3.5 rounded-xl bg-[#C83E37]/15 border border-[#C83E37]/40 text-xs text-[#FFD2CE]">
                  {setsError}
                </div>
              ) : filteredSets.length === 0 ? (
                <div className="py-10 text-center font-rules italic text-[14px] text-app-muted">
                  No token sets match &ldquo;{setSearch}&rdquo;.
                </div>
              ) : (
                filteredSets.map((setItem) => {
                  const isApplying = applyingSetCode === setItem.code;
                  return (
                    <button
                      key={setItem.code}
                      type="button"
                      disabled={applyingSetCode !== null}
                      onClick={() => handleApplySet(setItem)}
                      className="w-full p-3 rounded-xl mtg-btn text-left flex items-center justify-between gap-3 active:scale-[0.99] transition-all disabled:opacity-50"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg mtg-well flex items-center justify-center flex-shrink-0">
                          {setItem.iconSvgUri ? (
                            <img
                              src={setItem.iconSvgUri}
                              alt=""
                              loading="lazy"
                              className="w-5 h-5 object-contain opacity-90 invert"
                            />
                          ) : (
                            <Sparkles size={15} className="text-[#D4AF66]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-display font-bold text-[13px] text-[#F6EEDD] truncate tracking-wide">
                            {setItem.name}
                          </div>
                          <div className="text-[11px] text-app-muted tabular-nums mt-0.5">
                            {setItem.parentCode} · {setItem.cardCount} tokens
                            {setItem.releasedAt ? ` · ${setItem.releasedAt.slice(0, 4)}` : ''}
                          </div>
                        </div>
                      </div>

                      <span className="px-2.5 py-1 rounded-lg mtg-btn-active font-display text-[10px] font-bold tracking-wider uppercase flex-shrink-0 flex items-center gap-1">
                        {isApplying ? (
                          <>
                            <Loader2 size={11} className="animate-spin" />
                            Applying
                          </>
                        ) : (
                          'Apply'
                        )}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* BODY VIEW B: EACH TOKEN LIST */}
        {!selectedToken && tab === 'individual' && (
          <div className="flex-1 flex flex-col min-h-0 px-5 pt-3.5 pb-4 gap-3">
            <div className="relative flex-shrink-0">
              <Search
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-app-brass/65 pointer-events-none"
              />
              <input
                type="text"
                value={tokenSearch}
                onChange={(e) => setTokenSearch(e.target.value)}
                placeholder="Filter deck tokens..."
                className="w-full pl-9 pr-9 py-2 text-sm mtg-well rounded-xl text-app-ink placeholder-[#746A5B] focus:outline-none focus:border-[#D4AF66]/65 transition-colors"
              />
              {tokenSearch && (
                <button
                  type="button"
                  onClick={() => setTokenSearch('')}
                  aria-label="Clear token filter"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-app-muted hover:text-[#F4DFA6]"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 no-scrollbar pr-0.5">
              {filteredTokens.map((token) => (
                <button
                  key={token.scryfallId}
                  type="button"
                  onClick={() => handleOpenTokenGallery(token)}
                  className="relative overflow-hidden w-full py-2.5 pr-3 pl-3.5 rounded-xl mtg-btn text-left flex items-center gap-3 active:scale-[0.99] transition-all"
                >
                  <div
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 w-[4px] pointer-events-none"
                    style={{ background: getManaIdentityBackground(token.colors, 'vertical') }}
                  />
                  <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-[#100D0A] border border-[#D4AF66]/25 flex-shrink-0">
                    {token.artUri ? (
                      <img
                        src={token.artUri}
                        alt={token.name}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center font-display text-app-brass/60 text-xs font-bold">
                        {token.name.charAt(0)}
                      </div>
                    )}
                    {token.power && token.toughness && (
                      <span className="absolute bottom-0.5 right-0.5 px-1 py-[1px] rounded text-[9px] font-extrabold leading-tight tabular-nums mtg-pt-glass text-[#F6EEDD]">
                        {token.power}/{token.toughness}
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="font-display font-bold text-[15px] text-[#F6EEDD] truncate tracking-wide">
                      {token.name}
                    </div>
                    <div className="font-rules italic text-[12px] text-app-muted truncate mt-0.5">
                      {token.setName
                        ? `${token.setName.replace(/\s+Tokens$/i, '')} (${token.setCode})`
                        : token.artist
                        ? `Art by ${token.artist}`
                        : token.typeLine.replace(/^Token\s+/i, '')}
                    </div>
                  </div>

                  <span className="px-2.5 py-1 rounded-lg mtg-well font-display text-[10px] font-bold tracking-wider uppercase text-[#F4DFA6] flex-shrink-0">
                    Change
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* BODY VIEW C: SINGLE TOKEN ART GALLERY */}
        {selectedToken && (
          <div className="flex-1 overflow-y-auto px-5 py-4 no-scrollbar">
            {printingsLoading ? (
              <div className="h-full flex flex-col items-center justify-center gap-2 text-app-muted py-12">
                <Loader2 size={22} className="animate-spin text-[#D4AF66]" />
                <span className="font-rules italic text-[14px]">
                  Fetching all {selectedToken.name} printings from Scryfall...
                </span>
              </div>
            ) : printingsError ? (
              <div className="p-3.5 rounded-xl bg-[#C83E37]/15 border border-[#C83E37]/40 text-xs text-[#FFD2CE]">
                {printingsError}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {printings.map((printing) => {
                  const isCurrent = selectedToken.artUri === printing.artUri;
                  return (
                    <button
                      key={printing.id}
                      type="button"
                      onClick={() => handleSelectPrinting(printing)}
                      className={`group relative rounded-xl overflow-hidden text-left border transition-all active:scale-[0.97] ${
                        isCurrent
                          ? 'border-[#D4AF66] shadow-brass'
                          : 'border-[#D4AF66]/20 hover:border-[#D4AF66]/55'
                      }`}
                    >
                      <div className="relative aspect-[4/3] bg-[#100D0A] overflow-hidden">
                        <img
                          src={printing.artUri}
                          alt={`${printing.name} (${printing.setName})`}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                        {isCurrent && (
                          <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[#D4AF66] text-[#140F0A] flex items-center justify-center shadow-lg">
                            <Check size={14} strokeWidth={3} />
                          </span>
                        )}
                        {printing.power && printing.toughness && (
                          <span className="absolute bottom-1 right-1 px-1.5 py-[1px] rounded text-[10px] font-extrabold leading-tight tabular-nums mtg-pt-glass text-[#F6EEDD]">
                            {printing.power}/{printing.toughness}
                          </span>
                        )}
                      </div>
                      <div className="p-2 bg-[#16120E]">
                        <div className="font-display font-bold text-[11px] text-[#F6EEDD] truncate">
                          {printing.setName.replace(/\s+Tokens$/i, '')}
                        </div>
                        <div className="text-[10px] text-app-muted truncate mt-0.5">
                          {printing.setCode}
                          {printing.artist ? ` · ${printing.artist}` : ''}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
