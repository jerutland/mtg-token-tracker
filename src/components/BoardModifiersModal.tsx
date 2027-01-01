import { useEffect } from 'react';
import { X, Plus, Minus, RotateCcw, Sparkles, Clock, Sun } from 'lucide-react';
import { BoardModifiers, DEFAULT_BOARD_MODIFIERS, ScreenAwakeOption } from '../types';
import { SCREEN_AWAKE_OPTIONS, formatRemainingTime } from './ScreenTimerModal';
import { triggerHaptic } from '../lib/native';

interface BoardModifiersModalProps {
  isOpen: boolean;
  onClose: () => void;
  modifiers: BoardModifiers;
  onChange: (next: BoardModifiers) => void;
  screenTimerOption: ScreenAwakeOption;
  onChangeScreenTimer: (next: ScreenAwakeOption) => void;
  screenTimerRemaining: number | null;
}

const GRANTABLE_KEYWORDS = [
  'Trample',
  'Flying',
  'Haste',
  'Vigilance',
  'Lifelink',
  'Deathtouch',
  'First strike',
  'Double strike',
  'Menace',
  'Indestructible',
] as const;

const MULTIPLIERS: Array<1 | 2 | 3 | 4> = [1, 2, 3, 4];

/**
 * Clean bottom-sheet drawer for optional Commander board modifiers:
 * - Token Doublers / Multipliers (x1, x2, x3, x4)
 * - Global Creature Anthems & Temporary Buffs (+P/+T + granted keywords)
 * - Opt-in Summoning Sickness tracking
 */
export function BoardModifiersModal({
  isOpen,
  onClose,
  modifiers,
  onChange,
  screenTimerOption,
  onChangeScreenTimer,
  screenTimerRemaining,
}: BoardModifiersModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const hasBuffs =
    modifiers.powerMod !== 0 ||
    modifiers.toughnessMod !== 0 ||
    modifiers.grantedKeywords.length > 0;

  const hasAnyActive =
    modifiers.tokenMultiplier > 1 || hasBuffs || modifiers.trackSummoningSickness;

  const toggleKeyword = (kw: string) => {
    const exists = modifiers.grantedKeywords.includes(kw);
    const nextKeywords = exists
      ? modifiers.grantedKeywords.filter((k) => k !== kw)
      : [...modifiers.grantedKeywords, kw];
    onChange({ ...modifiers, grantedKeywords: nextKeywords });
  };

  const formatSigned = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modifiers-modal-title"
    >
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-[440px] sm:max-w-[520px] mtg-panel border border-[#D4AF66]/30 rounded-t-2xl sm:rounded-2xl shadow-2xl animate-scale-in max-h-[90dvh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4">
          <div className="flex items-center gap-2">
            <Sparkles size={17} className="text-[#F4DFA6]" />
            <h2
              id="modifiers-modal-title"
              className="font-display text-lg font-bold text-[#F6EEDD] tracking-wider"
            >
              Board Modifiers
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {hasAnyActive && (
              <button
                type="button"
                onClick={() => onChange({ ...DEFAULT_BOARD_MODIFIERS })}
                className="h-8 px-2.5 rounded-lg mtg-btn text-xs font-semibold text-app-muted hover:text-[#FFD2CE] active:scale-95 transition-all flex items-center gap-1"
              >
                <RotateCcw size={12} />
                Reset all
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-lg flex items-center justify-center mtg-btn text-app-muted hover:text-[#F4DFA6] active:scale-95 transition-all"
              aria-label="Close board modifiers"
            >
              <X size={18} />
            </button>
          </div>
        </div>
        <div className="wubrg-divider flex-shrink-0" />

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 no-scrollbar">
          {/* 1. Token Multipliers / Doublers */}
          <section className="space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-display text-xs font-bold tracking-wider uppercase text-[#E6CFA0]">
                Token multiplier
              </h3>
              <span className="font-rules italic text-[12px] text-app-muted">
                Doubling Season, Mondrak, Ojer Taq
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {MULTIPLIERS.map((mult) => {
                const selected = modifiers.tokenMultiplier === mult;
                return (
                  <button
                    key={mult}
                    type="button"
                    onClick={() => onChange({ ...modifiers, tokenMultiplier: mult })}
                    className={`h-10 rounded-xl font-display font-bold text-sm tabular-nums transition-all active:scale-95 ${
                      selected
                        ? 'mtg-btn-active'
                        : 'mtg-btn text-app-muted hover:text-app-ink'
                    }`}
                  >
                    ×{mult}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Global Anthems & Temporary Buffs */}
          <section className="space-y-3 pt-4 border-t border-[#D4AF66]/14">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-xs font-bold tracking-wider uppercase text-[#E6CFA0]">
                  Creature anthem &amp; buffs
                </h3>
                <p className="font-rules italic text-[13px] text-app-muted mt-0.5 leading-tight">
                  Jetmir, Craterhoof, Elesh Norn — updates all creature P/T
                </p>
              </div>
              {hasBuffs && (
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...modifiers,
                      powerMod: 0,
                      toughnessMod: 0,
                      grantedKeywords: [],
                      buffUntilEndOfTurn: false,
                    })
                  }
                  className="text-xs font-semibold text-app-muted hover:text-[#FFD2CE] flex-shrink-0"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Power / Toughness steppers */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-xl mtg-well space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-display text-[11px] font-bold tracking-wider uppercase text-app-muted">
                    Power
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-xs font-bold tabular-nums ${
                      modifiers.powerMod !== 0
                        ? 'mtg-pt-box-buffed text-[#F7E5B4]'
                        : 'mtg-pt-box text-app-muted'
                    }`}
                  >
                    {formatSigned(modifiers.powerMod)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onChange({ ...modifiers, powerMod: modifiers.powerMod - 1 })}
                    className="flex-1 h-9 rounded-lg flex items-center justify-center mtg-btn text-app-ink active:scale-95 transition-all"
                    aria-label="Decrease power modifier"
                  >
                    <Minus size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onChange({ ...modifiers, powerMod: modifiers.powerMod + 1 })}
                    className="flex-1 h-9 rounded-lg flex items-center justify-center mtg-btn text-app-ink active:scale-95 transition-all"
                    aria-label="Increase power modifier"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>

              <div className="p-3 rounded-xl mtg-well space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-display text-[11px] font-bold tracking-wider uppercase text-app-muted">
                    Toughness
                  </span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-xs font-bold tabular-nums ${
                      modifiers.toughnessMod !== 0
                        ? 'mtg-pt-box-buffed text-[#F7E5B4]'
                        : 'mtg-pt-box text-app-muted'
                    }`}
                  >
                    {formatSigned(modifiers.toughnessMod)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onChange({ ...modifiers, toughnessMod: modifiers.toughnessMod - 1 })
                    }
                    className="flex-1 h-9 rounded-lg flex items-center justify-center mtg-btn text-app-ink active:scale-95 transition-all"
                    aria-label="Decrease toughness modifier"
                  >
                    <Minus size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({ ...modifiers, toughnessMod: modifiers.toughnessMod + 1 })
                    }
                    className="flex-1 h-9 rounded-lg flex items-center justify-center mtg-btn text-app-ink active:scale-95 transition-all"
                    aria-label="Increase toughness modifier"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>
            </div>

            {/* Quick symmetrical +1/+1 & +X/+X helper */}
            <div className="flex items-center gap-1.5">
              {[
                { label: '+1/+1', p: 1, t: 1 },
                { label: '+2/+2', p: 2, t: 2 },
                { label: '+3/+3', p: 3, t: 3 },
                { label: '-1/-1', p: -1, t: -1 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...modifiers,
                      powerMod: modifiers.powerMod + preset.p,
                      toughnessMod: modifiers.toughnessMod + preset.t,
                    })
                  }
                  className="flex-1 h-8 rounded-lg mtg-btn text-xs font-bold text-app-muted hover:text-[#F7E5B4] active:scale-95 transition-all tabular-nums"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Granted Keywords */}
            <div className="space-y-2">
              <span className="font-display text-[11px] font-bold tracking-wider uppercase text-app-muted">
                Granted abilities
              </span>
              <div className="flex flex-wrap gap-1.5">
                {GRANTABLE_KEYWORDS.map((kw) => {
                  const active = modifiers.grantedKeywords.includes(kw);
                  return (
                    <button
                      key={kw}
                      type="button"
                      onClick={() => toggleKeyword(kw)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all active:scale-95 ${
                        active
                          ? 'mtg-btn-active'
                          : 'mtg-btn text-app-muted hover:text-app-ink'
                      }`}
                    >
                      {kw}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Duration toggle: Static vs Until End of Turn */}
            <label className="flex items-center justify-between gap-3 p-3 rounded-xl mtg-well cursor-pointer select-none">
              <span className="flex items-center gap-2 text-xs font-medium text-app-ink">
                <Clock size={14} className="text-[#D4AF66]/80" />
                Clear buffs automatically on End turn
              </span>
              <input
                type="checkbox"
                checked={modifiers.buffUntilEndOfTurn}
                onChange={(e) =>
                  onChange({ ...modifiers, buffUntilEndOfTurn: e.target.checked })
                }
                className="w-4 h-4 accent-[#D4AF66] rounded"
              />
            </label>
          </section>

          {/* 3. Opt-in Summoning Sickness */}
          <section className="pt-4 border-t border-[#D4AF66]/14">
            <label className="flex items-start justify-between gap-3 p-3.5 rounded-xl mtg-well cursor-pointer select-none">
              <div className="space-y-0.5">
                <span className="font-display text-xs font-bold tracking-wider uppercase text-[#E6CFA0] block">
                  Track summoning sickness
                </span>
                <span className="font-rules italic text-[13px] text-app-muted block leading-snug">
                  New creature tokens without Haste enter summoning sick and wake up when you tap
                  End turn.
                </span>
              </div>
              <input
                type="checkbox"
                checked={modifiers.trackSummoningSickness}
                onChange={(e) =>
                  onChange({ ...modifiers, trackSummoningSickness: e.target.checked })
                }
                className="w-4 h-4 mt-0.5 accent-[#D4AF66] rounded flex-shrink-0"
              />
            </label>
          </section>

          {/* 4. Screen Awake Timer */}
          <section className="space-y-2.5 pt-4 border-t border-[#D4AF66]/14">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-display text-xs font-bold tracking-wider uppercase text-[#E6CFA0] flex items-center gap-1.5">
                <Sun size={13} className="text-[#D4AF66]" />
                Screen timer
              </h3>
              <span className="font-rules italic text-[12px] text-app-muted truncate">
                {screenTimerOption === 'off'
                  ? 'System default'
                  : screenTimerOption === 'always'
                  ? 'Stays awake'
                  : formatRemainingTime(screenTimerRemaining) || `${screenTimerOption}m idle`}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {SCREEN_AWAKE_OPTIONS.map((item) => {
                const selected = screenTimerOption === item.value;
                return (
                  <button
                    key={String(item.value)}
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      onChangeScreenTimer(item.value);
                    }}
                    className={`h-9 rounded-xl font-display font-bold text-[11px] tracking-wide transition-all active:scale-95 ${
                      selected
                        ? 'mtg-btn-active'
                        : 'mtg-btn text-app-muted hover:text-app-ink'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
