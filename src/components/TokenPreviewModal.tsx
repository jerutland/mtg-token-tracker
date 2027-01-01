import { useEffect, useState } from 'react';
import { X, Sparkles, Clock, Moon, Eye, EyeOff } from 'lucide-react';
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
 * Full high-res Scryfall card preview overlay with translucent frosted-glass
 * active board modifiers overlaid directly on the card preview.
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
  const [showOverlay, setShowOverlay] = useState(true);

  useEffect(() => {
    if (isOpen) setShowOverlay(true);
  }, [isOpen, fullCardUri]);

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-5 animate-fade-in">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/85 backdrop-blur-md"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Card frame */}
      <div
        className="relative w-full max-w-[340px] flex flex-col items-center gap-3 animate-scale-in"
        role="dialog"
        aria-modal="true"
        aria-label={name ? `${name} card preview` : 'Card preview'}
      >
        <div className="relative w-full aspect-card rounded-[18px] overflow-hidden bg-[#0D0B09] border border-[#D4AF66]/45 shadow-brass">
          {/* Toggle modifier overlay visibility (only shown when modifiers are active) */}
          {hasAnyActiveModifier && (
            <button
              type="button"
              onClick={() => setShowOverlay((prev) => !prev)}
              className="absolute top-3 left-3 h-9 px-2.5 rounded-full flex items-center gap-1.5 bg-[#14100C]/82 backdrop-blur-md border border-[#D4AF66]/45 text-[#F7E5B4] text-[11px] font-semibold hover:bg-[#1E1812] active:scale-95 transition-all z-20 shadow-lg"
              aria-label={showOverlay ? 'Hide modifier overlay' : 'Show modifier overlay'}
            >
              {showOverlay ? <EyeOff size={14} /> : <Eye size={14} />}
              <span>{showOverlay ? 'Hide buffs' : 'Show buffs'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center bg-[#14100C]/85 backdrop-blur-md border border-[#D4AF66]/40 text-[#F4DFA6] hover:bg-[#1E1812] active:scale-95 transition-all z-20 shadow-lg"
            aria-label="Close card preview"
          >
            <X size={18} />
          </button>

          <img
            src={fullCardUri}
            alt={name || 'Full card preview'}
            className="w-full h-full object-contain bg-[#0D0B09]"
          />

          {/* Translucent frosted-glass active modifiers overlay */}
          {hasAnyActiveModifier && showOverlay && modifiers && (
            <div className="absolute inset-x-2.5 bottom-2.5 z-10 rounded-xl bg-[#120E0B]/74 backdrop-blur-md border border-[#D4AF66]/48 p-3 shadow-2xl space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Sparkles size={13} className="text-[#F4DFA6] flex-shrink-0" />
                  <span className="font-display text-[11px] font-bold tracking-wider uppercase text-[#F7E5B4] truncate">
                    Active Modifiers
                  </span>
                  {modifiers.buffUntilEndOfTurn && (hasStatBuff || grantedKeywords.length > 0) && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#221C17]/85 border border-[#D4AF66]/30 text-[10px] font-semibold text-[#D6C7AE] flex-shrink-0">
                      <Clock size={10} />
                      EOT
                    </span>
                  )}
                </div>

                {hasStatBuff && buffedPt && (
                  <span className="px-2 py-0.5 rounded-md mtg-pt-glass-buffed text-xs font-extrabold text-[#F7E5B4] tabular-nums flex-shrink-0">
                    {buffedPt}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {hasStatBuff && (
                  <span className="px-2 py-1 rounded-lg bg-[#D4AF66]/24 border border-[#D4AF66]/60 text-[11px] font-bold text-[#F7E5B4] tabular-nums leading-none">
                    {formatSigned(modifiers.powerMod)}/{formatSigned(modifiers.toughnessMod)}
                  </span>
                )}

                {grantedKeywords.map((kw) => (
                  <span
                    key={kw}
                    className="px-2 py-1 rounded-lg bg-[#1F1812]/85 border border-[#D4AF66]/45 text-[11px] font-semibold text-[#F6EEDD] leading-none"
                  >
                    {kw}
                  </span>
                ))}

                {hasMultiplier && (
                  <span className="px-2 py-1 rounded-lg bg-[#D4AF66]/20 border border-[#D4AF66]/50 text-[11px] font-bold text-[#F4DFA6] tabular-nums leading-none">
                    ×{modifiers.tokenMultiplier} tokens
                  </span>
                )}

                {hasSicknessTracking && (
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#1B1612]/88 border border-[#D4AF66]/30 text-[11px] font-semibold text-[#C8BCA8] tabular-nums leading-none">
                    <Moon size={11} className="text-[#D4AF66]/80" />
                    {sickCount > 0 ? `${sickCount} summoning sick` : 'Summoning sickness'}
                  </span>
                )}
              </div>
            </div>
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
