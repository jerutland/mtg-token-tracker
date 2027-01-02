import { useEffect } from 'react';
import {
  X,
  Sparkles,
  Clock,
  Moon,
  Plus,
  Minus,
  Swords,
  Skull,
  RotateCw,
  Flame,
} from 'lucide-react';
import { BoardModifiers, TokenDefinition, TokenState } from '../types';

export interface TokenPreviewActions {
  onActivate: () => void;
  onDeactivate: () => void;
  onAttack: () => void;
  onAttackAll: () => void;
  onUnengage: () => void;
  onKillEngaged: () => void;
  onTap: () => void;
  onTapAll: () => void;
  onUntap: () => void;
  onSacrifice: () => void;
}

interface TokenPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  fullCardUri: string;
  name?: string;
  artist?: string;
  token?: TokenDefinition | null;
  tokenState?: TokenState;
  modifiers?: BoardModifiers;
  actions?: TokenPreviewActions;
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
 * When opened from Field Board View (`actions` provided), includes inline
 * quantity, attacking, tapping, and sacrifice controls so players never need
 * to switch back to List view mid-turn.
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
  actions,
}: TokenPreviewModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const showControls = Boolean(actions && token);
  const imageUri = fullCardUri || token?.artUri || '';
  if (!isOpen || (!imageUri && !showControls)) return null;

  const isCreature = token ? token.behavior === 'creature' : true;
  const isConsumable = token?.behavior === 'consumable';
  const hasStatBuff =
    Boolean(modifiers) &&
    isCreature &&
    ((modifiers?.powerMod || 0) !== 0 || (modifiers?.toughnessMod || 0) !== 0);
  const grantedKeywords =
    isCreature && modifiers?.grantedKeywords?.length ? modifiers.grantedKeywords : [];
  const hasMultiplier = Boolean(modifiers && modifiers.tokenMultiplier > 1);
  const hasSicknessTracking = Boolean(modifiers?.trackSummoningSickness && isCreature);

  const activeCount = tokenState?.activeCount || 0;
  const engagedCount = tokenState?.engagedCount || 0;
  const tappedCount = tokenState?.tappedCount || 0;
  const sickCount = tokenState?.sickCount || 0;
  const untappedCount = activeCount + sickCount;
  const totalCount = untappedCount + engagedCount + tappedCount;
  const tokenMultiplier = modifiers?.tokenMultiplier || 1;
  const isEngagedOrTapped = engagedCount > 0 || tappedCount > 0;

  const hasAnyActiveModifier =
    hasStatBuff || grantedKeywords.length > 0 || hasMultiplier || hasSicknessTracking;

  const buffedPt =
    token?.power && token?.toughness && modifiers
      ? `${formatStat(token.power, isCreature ? modifiers.powerMod : 0)}/${formatStat(
          token.toughness,
          isCreature ? modifiers.toughnessMod : 0
        )}`
      : null;

  const hasBothSides = showControls && hasAnyActiveModifier;

  const modifiersPanel = hasAnyActiveModifier && modifiers && (
    <aside
      className={`${
        hasBothSides
          ? 'w-[96px] sm:w-[164px] p-2 sm:p-3'
          : 'w-[126px] sm:w-[178px] p-2.5 sm:p-3.5'
      } flex-shrink-0 mtg-panel border border-[#D4AF66]/35 rounded-2xl flex flex-col gap-2 overflow-y-auto max-h-[76dvh] no-scrollbar shadow-2xl`}
    >
      <div className="space-y-1">
        <div className="flex items-center gap-1">
          <Sparkles size={12} className="text-[#F4DFA6] flex-shrink-0" />
          <h3 className="font-display text-[10px] sm:text-xs font-bold tracking-wider uppercase text-[#F7E5B4] leading-tight truncate">
            Modifiers
          </h3>
        </div>
        <div className="wubrg-divider" />
      </div>

      {/* Buffed P/T summary box */}
      {hasStatBuff && (
        <div className="p-1.5 sm:p-2 rounded-xl mtg-well space-y-0.5 text-center">
          {buffedPt && (
            <div className="font-display text-base sm:text-xl font-bold text-[#F7E5B4] tabular-nums leading-none">
              {buffedPt}
            </div>
          )}
          <div className="text-[10px] sm:text-[11px] font-bold text-[#D4AF66] tabular-nums">
            {formatSigned(modifiers.powerMod)}/{formatSigned(modifiers.toughnessMod)}
          </div>
          {modifiers.buffUntilEndOfTurn && (
            <div className="inline-flex items-center justify-center gap-0.5 px-1 py-0.5 rounded bg-[#221C17] border border-[#D4AF66]/25 text-[9px] sm:text-[10px] font-semibold text-[#C8BCA8]">
              <Clock size={8} />
              Until EOT
            </div>
          )}
        </div>
      )}

      {/* Granted keywords */}
      {grantedKeywords.length > 0 && (
        <div className="space-y-1">
          <span className="font-display text-[9px] sm:text-[10px] font-bold tracking-wider uppercase text-app-muted block">
            Abilities
          </span>
          <div className="flex flex-col gap-1">
            {grantedKeywords.map((kw) => (
              <span
                key={kw}
                className="px-1.5 py-0.5 sm:px-2 sm:py-1 rounded-lg mtg-btn-active text-[10px] sm:text-[11px] font-semibold leading-tight text-center truncate"
              >
                {kw}
              </span>
            ))}
          </div>
          {!hasStatBuff && modifiers.buffUntilEndOfTurn && (
            <div className="inline-flex items-center gap-1 text-[9px] sm:text-[10px] font-semibold text-app-muted">
              <Clock size={9} />
              Until EOT
            </div>
          )}
        </div>
      )}

      {/* Token multiplier */}
      {hasMultiplier && (
        <div className="space-y-1">
          <span className="font-display text-[9px] sm:text-[10px] font-bold tracking-wider uppercase text-app-muted block">
            Creation
          </span>
          <div className="px-1.5 py-1 rounded-lg mtg-btn-active text-[10px] sm:text-[11px] font-bold tabular-nums text-center">
            ×{modifiers.tokenMultiplier} tokens
          </div>
        </div>
      )}

      {/* Summoning sickness */}
      {hasSicknessTracking && (
        <div className="space-y-1 mt-auto">
          <div className="px-1.5 py-1 rounded-lg mtg-well flex items-center justify-center gap-1 text-[10px] sm:text-[11px] font-semibold text-[#C8BCA8] tabular-nums text-center leading-tight">
            <Moon size={10} className="text-[#D4AF66]/80 flex-shrink-0" />
            <span>{sickCount > 0 ? `${sickCount} sick` : 'Sick ON'}</span>
          </div>
        </div>
      )}
    </aside>
  );

  const controlsPanel = showControls && token && actions && (
    <aside
      className={`${
        hasBothSides
          ? 'w-[116px] sm:w-[192px] p-2 sm:p-3'
          : 'w-[144px] sm:w-[204px] p-2.5 sm:p-3.5'
      } flex-shrink-0 mtg-panel border border-[#D4AF66]/35 rounded-2xl flex flex-col gap-2 overflow-y-auto max-h-[76dvh] no-scrollbar shadow-2xl`}
      aria-label={`Board controls for ${token.name}`}
    >
      {/* Header + total count */}
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-1">
          <h3 className="font-display text-[10px] sm:text-xs font-bold tracking-wider uppercase text-[#F7E5B4] leading-tight truncate">
            Controls
          </h3>
          <span className="px-1.5 py-0.5 rounded-md mtg-well text-[10px] sm:text-xs font-extrabold text-[#F7E5B4] tabular-nums flex-shrink-0 leading-none">
            ×{totalCount}
          </span>
        </div>
        <div className="wubrg-divider" />
      </div>

      {totalCount === 0 ? (
        <div className="flex flex-col gap-2 my-auto text-center">
          <span className="font-rules italic text-[12px] sm:text-[13px] text-app-muted leading-snug">
            None in play
          </span>
          <button
            type="button"
            onClick={actions.onActivate}
            className="w-full h-9 px-2 rounded-lg mtg-btn-active font-display text-[11px] sm:text-xs font-bold tracking-wide flex items-center justify-center gap-1 active:scale-95 transition-all"
            aria-label={`Add ${tokenMultiplier} ${token.name}`}
          >
            <Plus size={13} />
            <span>{tokenMultiplier > 1 ? `Add +${tokenMultiplier}` : 'Add'}</span>
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-1.5 sm:gap-2 flex-1">
          {/* READY / UNTAPPED quantity block */}
          <div className="p-1.5 sm:p-2 rounded-xl mtg-well space-y-1.5">
            <div className="flex items-center justify-between gap-1">
              <span className="font-display text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-app-muted">
                Ready
              </span>
              {sickCount > 0 && (
                <span
                  className="inline-flex items-center gap-0.5 px-1 py-[1px] rounded bg-[#221C17] border border-[#D4AF66]/25 text-[9px] font-semibold text-[#C8BCA8] tabular-nums leading-none"
                  title={`${sickCount} summoning sick`}
                >
                  <Moon size={8} className="text-[#D4AF66]/80" />
                  {sickCount}
                </span>
              )}
            </div>
            <div className="flex items-center justify-between gap-1">
              <button
                type="button"
                onClick={actions.onDeactivate}
                disabled={untappedCount === 0}
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg mtg-btn flex items-center justify-center text-app-ink active:scale-95 transition-all disabled:opacity-25 disabled:cursor-not-allowed"
                aria-label={`Decrease ready ${token.name}`}
              >
                <Minus size={13} />
              </button>
              <span className="min-w-[20px] text-center font-bold text-xs sm:text-sm text-[#F6EEDD] tabular-nums">
                {untappedCount}
              </span>
              <button
                type="button"
                onClick={actions.onActivate}
                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center active:scale-95 transition-all ${
                  tokenMultiplier > 1
                    ? 'mtg-btn-active text-[11px] font-bold tabular-nums'
                    : 'mtg-btn text-app-ink'
                }`}
                aria-label={`Increase ready ${token.name}`}
              >
                {tokenMultiplier > 1 ? `+${tokenMultiplier}` : <Plus size={13} />}
              </button>
            </div>
          </div>

          {/* ATTACKING block (creatures when engaged > 0) */}
          {isCreature && engagedCount > 0 && (
            <div className="p-1.5 sm:p-2 rounded-xl bg-[#C83E37]/[0.14] border border-[#C83E37]/40 space-y-1.5">
              <div className="flex items-center justify-between gap-1">
                <span className="font-display text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-[#FFD2CE] flex items-center gap-1 truncate">
                  <Swords size={10} className="flex-shrink-0" />
                  <span>Attack</span>
                </span>
                <button
                  type="button"
                  onClick={actions.onKillEngaged}
                  className="w-6 h-6 rounded-md mtg-btn flex items-center justify-center text-[#FFD2CE] hover:border-[#C83E37]/60 active:scale-95 transition-all flex-shrink-0"
                  aria-label={`Kill attacking ${token.name}`}
                  title="Remove dead attacker"
                >
                  <Skull size={11} />
                </button>
              </div>
              <div className="flex items-center justify-between gap-1">
                <button
                  type="button"
                  onClick={actions.onUnengage}
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg mtg-btn flex items-center justify-center text-app-ink active:scale-95 transition-all"
                  aria-label={`Pull back attacking ${token.name}`}
                >
                  <Minus size={13} />
                </button>
                <span className="min-w-[20px] text-center font-bold text-xs sm:text-sm text-[#FFD8D4] tabular-nums">
                  {engagedCount}
                </span>
                <button
                  type="button"
                  onClick={actions.onAttack}
                  disabled={activeCount === 0}
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg mtg-btn-combat flex items-center justify-center active:scale-95 transition-all disabled:opacity-25 disabled:cursor-not-allowed"
                  aria-label={`Add attacking ${token.name}`}
                >
                  <Plus size={13} />
                </button>
              </div>
            </div>
          )}

          {/* TAPPED block (when tapped > 0) */}
          {tappedCount > 0 && (
            <div className="p-1.5 sm:p-2 rounded-xl bg-[#4B83B8]/[0.14] border border-[#4B83B8]/40 space-y-1.5">
              <span className="font-display text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-[#C4E0FA] flex items-center gap-1">
                <RotateCw size={10} className="flex-shrink-0" />
                <span>Tapped</span>
              </span>
              <div className="flex items-center justify-between gap-1">
                <button
                  type="button"
                  onClick={actions.onUntap}
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg mtg-btn flex items-center justify-center text-app-ink active:scale-95 transition-all"
                  aria-label={`Untap ${token.name}`}
                >
                  <Minus size={13} />
                </button>
                <span className="min-w-[20px] text-center font-bold text-xs sm:text-sm text-[#C4E0FA] tabular-nums">
                  {tappedCount}
                </span>
                <button
                  type="button"
                  onClick={actions.onTap}
                  disabled={untappedCount === 0}
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg mtg-btn-aether flex items-center justify-center active:scale-95 transition-all disabled:opacity-25 disabled:cursor-not-allowed"
                  aria-label={`Tap another ${token.name}`}
                >
                  <Plus size={13} />
                </button>
              </div>
            </div>
          )}

          {/* Stacked quick-action buttons */}
          <div className="flex flex-col gap-1.5 mt-auto pt-0.5">
            {isCreature ? (
              !isEngagedOrTapped ? (
                <>
                  <button
                    type="button"
                    onClick={actions.onAttack}
                    disabled={activeCount === 0}
                    className="w-full h-8 sm:h-9 px-2 rounded-lg mtg-btn-combat font-semibold text-[11px] sm:text-xs flex items-center justify-center gap-1 active:scale-95 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <Swords size={12} />
                    <span>Attack</span>
                  </button>
                  {activeCount > 1 && (
                    <button
                      type="button"
                      onClick={actions.onAttackAll}
                      className="w-full h-7 sm:h-8 px-2 rounded-lg mtg-btn text-[10px] sm:text-xs font-semibold text-app-ink hover:text-[#FFD2CE] active:scale-95 transition-all tabular-nums"
                    >
                      All ({activeCount})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={actions.onTap}
                    disabled={untappedCount === 0}
                    className="w-full h-8 sm:h-9 px-2 rounded-lg mtg-btn-aether text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1 active:scale-95 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <RotateCw size={11} />
                    <span>Tap</span>
                  </button>
                </>
              ) : (
                <>
                  {engagedCount === 0 && activeCount > 0 && (
                    <button
                      type="button"
                      onClick={actions.onAttack}
                      className="w-full h-8 px-2 rounded-lg mtg-btn-combat text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1 active:scale-95 transition-all"
                    >
                      <Swords size={11} />
                      <span>Attack</span>
                    </button>
                  )}
                  {tappedCount === 0 && untappedCount > 0 && (
                    <button
                      type="button"
                      onClick={actions.onTap}
                      className="w-full h-8 px-2 rounded-lg mtg-btn-aether text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1 active:scale-95 transition-all tabular-nums"
                    >
                      <RotateCw size={11} />
                      <span>Tap ({untappedCount})</span>
                    </button>
                  )}
                </>
              )
            ) : isConsumable ? (
              <>
                <button
                  type="button"
                  onClick={actions.onSacrifice}
                  disabled={activeCount === 0}
                  className="w-full h-8 sm:h-9 px-2 rounded-lg mtg-btn-active font-semibold text-[11px] sm:text-xs flex items-center justify-center gap-1 active:scale-95 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <Flame size={12} />
                  <span>Sacrifice</span>
                </button>
                {tappedCount === 0 && (
                  <button
                    type="button"
                    onClick={actions.onTap}
                    disabled={activeCount === 0}
                    className="w-full h-8 sm:h-9 px-2 rounded-lg mtg-btn-aether text-[11px] sm:text-xs font-semibold flex items-center justify-center gap-1 active:scale-95 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <RotateCw size={11} />
                    <span>Tap</span>
                  </button>
                )}
              </>
            ) : (
              tappedCount === 0 && (
                <>
                  <button
                    type="button"
                    onClick={actions.onTap}
                    disabled={activeCount === 0}
                    className="w-full h-8 sm:h-9 px-2 rounded-lg mtg-btn-aether font-semibold text-[11px] sm:text-xs flex items-center justify-center gap-1 active:scale-95 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <RotateCw size={12} />
                    <span>Tap</span>
                  </button>
                  {activeCount > 1 && (
                    <button
                      type="button"
                      onClick={actions.onTapAll}
                      className="w-full h-7 sm:h-8 px-2 rounded-lg mtg-btn text-[10px] sm:text-xs font-semibold text-app-ink active:scale-95 transition-all tabular-nums"
                    >
                      Tap all ({activeCount})
                    </button>
                  )}
                </>
              )
            )}
          </div>
        </div>
      )}
    </aside>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 animate-fade-in">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/85 backdrop-blur-md"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Symmetrical layout: Left Controls | Center Unobstructed Card Art | Right Modifiers */}
      <div
        className={`relative w-full flex flex-col items-center gap-2.5 animate-scale-in ${
          hasBothSides
            ? 'max-w-[440px] sm:max-w-[740px]'
            : showControls
            ? 'max-w-[430px] sm:max-w-[580px]'
            : hasAnyActiveModifier
            ? 'max-w-[430px] sm:max-w-[540px]'
            : 'max-w-[340px]'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label={name ? `${name} card preview` : 'Card preview'}
      >
        <div className="w-full flex items-stretch justify-center gap-1.5 sm:gap-3 max-h-[78dvh]">
          {/* LEFT: Board View token controls */}
          {controlsPanel}

          {/* CENTER: Unobstructed Scryfall card frame */}
          <div
            className={`relative flex-shrink min-w-0 aspect-card rounded-[14px] sm:rounded-[18px] overflow-hidden bg-[#0D0B09] border border-[#D4AF66]/45 shadow-brass ${
              hasBothSides
                ? 'h-[min(360px,62dvh)] sm:h-[min(475px,76dvh)] max-w-[340px]'
                : 'h-[min(475px,76dvh)] max-w-[340px]'
            }`}
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute top-2 right-2 sm:top-2.5 sm:right-2.5 w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center bg-[#14100C]/85 backdrop-blur-md border border-[#D4AF66]/40 text-[#F4DFA6] hover:bg-[#1E1812] active:scale-95 transition-all z-20 shadow-lg"
              aria-label="Close card preview"
            >
              <X size={16} />
            </button>

            {imageUri ? (
              <img
                src={imageUri}
                alt={name || 'Full card preview'}
                className="w-full h-full object-contain bg-[#0D0B09]"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-app-brass/40">
                <Sparkles size={36} />
              </div>
            )}
          </div>

          {/* RIGHT: Active Modifiers panel */}
          {modifiersPanel}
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
