import { useEffect } from 'react';
import { X, Sparkles, Clock, Moon } from 'lucide-react';
import { BoardModifiers, TokenDefinition, TokenState } from '../types';

interface TokenPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  fullCardUri: string;
  name?: string;
  artist?: string;
  token?: TokenDefinition | null;
  tokenState?: TokenState;
  modifiers?: BoardModifiers;
}

function formatSigned(n: number): string {
  return n >= 0 ? `+${n}` : `${n}`;
}

function formatStat(base: string, mod: number): string {
  if (mod === 0) return base;
  const num = Number(base);
  if (Number.isFinite(num)) return String(Math.max(0, num + mod));
  return `${base}${mod > 0 ? `+${mod}` : mod}`;
}

/**
 * Full high-res Scryfall card preview with active board modifiers displayed
 * cleanly beside the card so the artwork and printed text stay unobstructed.
 */
export function TokenPreviewModal({
  isOpen,
  onClose,
  fullCardUri,
  name,
  artist,
  token,
  tokenState,
  modifiers,
}: TokenPreviewModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !fullCardUri) return null;

  const isCreature = token ? token.behavior === 'creature' : true;
  const hasStatBuff =
    Boolean(modifiers) &&
    isCreature &&
    ((modifiers?.powerMod || 0) !== 0 || (modifiers?.toughnessMod || 0) !== 0);
  const grantedKeywords =
    isCreature && modifiers?.grantedKeywords?.length ? modifiers.grantedKeywords : [];
  const hasMultiplier = Boolean(modifiers && modifiers.tokenMultiplier > 1);
  const hasSicknessTracking = Boolean(modifiers?.trackSummoningSickness && isCreature);
  const sickCount = tokenState?.sickCount || 0;

  const hasAnyActiveModifier =
    hasStatBuff || grantedKeywords.length > 0 || hasMultiplier || hasSicknessTracking;

  const buffedPt =
    token?.power && token?.toughness && modifiers
      ? `${formatStat(token.power, isCreature ? modifiers.powerMod : 0)}/${formatStat(
          token.toughness,
          isCreature ? modifiers.toughnessMod : 0
        )}`
      : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 animate-fade-in">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/85 backdrop-blur-md"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal content: Card + optional side Modifiers panel (height-capped for landscape phones) */}
      <div
        className={`relative w-full flex flex-col items-center gap-2.5 animate-scale-in ${
          hasAnyActiveModifier ? 'max-w-[430px] sm:max-w-[540px]' : 'max-w-[340px]'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label={name ? `${name} card preview` : 'Card preview'}
      >
        <div className="w-full flex items-stretch justify-center gap-2.5 sm:gap-3.5 max-h-[78dvh]">
          {/* Unobstructed Scryfall card frame */}
          <div className="relative h-[min(475px,76dvh)] max-w-[340px] flex-shrink min-w-0 aspect-card rounded-[16px] sm:rounded-[18px] overflow-hidden bg-[#0D0B09] border border-[#D4AF66]/45 shadow-brass">
            <button
              type="button"
              onClick={onClose}
              className="absolute top-2.5 right-2.5 w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center bg-[#14100C]/85 backdrop-blur-md border border-[#D4AF66]/40 text-[#F4DFA6] hover:bg-[#1E1812] active:scale-95 transition-all z-20 shadow-lg"
              aria-label="Close card preview"
            >
              <X size={16} />
            </button>

            <img
              src={fullCardUri}
              alt={name || 'Full card preview'}
              className="w-full h-full object-contain bg-[#0D0B09]"
            />
          </div>

          {/* Side panel: Active Modifiers next to the card */}
          {hasAnyActiveModifier && modifiers && (
            <aside className="w-[126px] sm:w-[178px] flex-shrink-0 mtg-panel border border-[#D4AF66]/35 rounded-2xl p-2.5 sm:p-3.5 flex flex-col gap-2.5 overflow-y-auto max-h-[76dvh] no-scrollbar shadow-2xl">
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <Sparkles size={13} className="text-[#F4DFA6] flex-shrink-0" />
                  <h3 className="font-display text-[11px] sm:text-xs font-bold tracking-wider uppercase text-[#F7E5B4] leading-tight">
                    Modifiers
                  </h3>
                </div>
                <div className="wubrg-divider" />
              </div>

              {/* Buffed P/T summary box */}
              {hasStatBuff && (
                <div className="p-2 sm:p-2.5 rounded-xl mtg-well space-y-1 text-center">
                  {buffedPt && (
                    <div className="font-display text-lg sm:text-xl font-bold text-[#F7E5B4] tabular-nums leading-none">
                      {buffedPt}
                    </div>
                  )}
                  <div className="text-[11px] font-bold text-[#D4AF66] tabular-nums">
                    {formatSigned(modifiers.powerMod)}/{formatSigned(modifiers.toughnessMod)}
                  </div>
                  {modifiers.buffUntilEndOfTurn && (
                    <div className="inline-flex items-center justify-center gap-1 px-1.5 py-0.5 rounded bg-[#221C17] border border-[#D4AF66]/25 text-[10px] font-semibold text-[#C8BCA8]">
                      <Clock size={9} />
                      Until EOT
                    </div>
                  )}
                </div>
              )}

              {/* Granted keywords */}
              {grantedKeywords.length > 0 && (
                <div className="space-y-1.5">
                  <span className="font-display text-[10px] font-bold tracking-wider uppercase text-app-muted block">
                    Abilities
                  </span>
                  <div className="flex flex-col gap-1">
                    {grantedKeywords.map((kw) => (
                      <span
                        key={kw}
                        className="px-2 py-1 rounded-lg mtg-btn-active text-[11px] font-semibold leading-tight text-center"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                  {!hasStatBuff && modifiers.buffUntilEndOfTurn && (
                    <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-app-muted">
                      <Clock size={10} />
                      Until EOT
                    </div>
                  )}
                </div>
              )}

              {/* Token multiplier */}
              {hasMultiplier && (
                <div className="space-y-1">
                  <span className="font-display text-[10px] font-bold tracking-wider uppercase text-app-muted block">
                    Creation
                  </span>
                  <div className="px-2 py-1.5 rounded-lg mtg-btn-active text-[11px] font-bold tabular-nums text-center">
                    ×{modifiers.tokenMultiplier} tokens
                  </div>
                </div>
              )}

              {/* Summoning sickness */}
              {hasSicknessTracking && (
                <div className="space-y-1 mt-auto">
                  <div className="px-2 py-1.5 rounded-lg mtg-well flex items-center justify-center gap-1 text-[10px] sm:text-[11px] font-semibold text-[#C8BCA8] tabular-nums text-center leading-tight">
                    <Moon size={11} className="text-[#D4AF66]/80 flex-shrink-0" />
                    <span>{sickCount > 0 ? `${sickCount} sick` : 'Sick ON'}</span>
                  </div>
                </div>
              )}
            </aside>
          )}
        </div>

        {artist && (
          <p className="font-rules italic text-[13px] text-[#C5B9A5]">
            Illustrated by {artist}
          </p>
        )}
      </div>
    </div>
  );
}
