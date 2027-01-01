import { useEffect } from 'react';
import { X, Sun, Moon } from 'lucide-react';
import { ScreenAwakeOption } from '../types';
import { triggerHaptic } from '../lib/native';

export const SCREEN_AWAKE_OPTIONS: Array<{ value: ScreenAwakeOption; label: string }> = [
  { value: 'off', label: 'Off' },
  { value: 15, label: '15m' },
  { value: 30, label: '30m' },
  { value: 60, label: '60m' },
  { value: 'always', label: 'Always' },
];

export function formatRemainingTime(seconds: number | null): string | null {
  if (seconds === null) return null;
  if (seconds <= 0) return 'Timed out — tap screen to resume';
  const mins = Math.ceil(seconds / 60);
  return `${mins} min remaining (resets on tap)`;
}

interface ScreenTimerModalProps {
  isOpen: boolean;
  onClose: () => void;
  option: ScreenAwakeOption;
  onChange: (next: ScreenAwakeOption) => void;
  isHoldingWakeLock: boolean;
  remainingSeconds: number | null;
}

/**
 * Mythic-Tools-style Screen Awake Timer sheet so your phone never locks mid-game
 */
export function ScreenTimerModal({
  isOpen,
  onClose,
  option,
  onChange,
  isHoldingWakeLock,
  remainingSeconds,
}: ScreenTimerModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const remainingText = formatRemainingTime(remainingSeconds);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="screen-timer-title"
    >
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-[440px] sm:max-w-[500px] mtg-panel border border-[#D4AF66]/30 rounded-t-2xl sm:rounded-2xl shadow-2xl animate-scale-in max-h-[90dvh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 flex-shrink-0">
          <div className="flex items-center gap-2">
            {option === 'off' ? (
              <Moon size={17} className="text-app-muted" />
            ) : (
              <Sun size={17} className="text-[#F4DFA6]" />
            )}
            <h2
              id="screen-timer-title"
              className="font-display text-lg font-bold text-[#F6EEDD] tracking-wider"
            >
              Screen Timer
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center mtg-btn text-app-muted hover:text-[#F4DFA6] active:scale-95 transition-all"
            aria-label="Close screen timer"
          >
            <X size={18} />
          </button>
        </div>
        <div className="wubrg-divider flex-shrink-0" />

        <div className="p-5 space-y-4 overflow-y-auto no-scrollbar">
          <p className="font-rules italic text-[14px] text-app-muted leading-snug">
            Keep your screen awake during Commander games. Timed modes reset automatically whenever
            you tap the screen, then let your phone sleep if left idle after a game.
          </p>

          <div className="grid grid-cols-5 gap-1.5">
            {SCREEN_AWAKE_OPTIONS.map((item) => {
              const selected = option === item.value;
              return (
                <button
                  key={String(item.value)}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    onChange(item.value);
                  }}
                  className={`h-10 rounded-xl font-display font-bold text-xs tracking-wide transition-all active:scale-95 ${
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

          <div className="p-3.5 rounded-xl mtg-well flex items-center justify-between gap-2">
            <span className="font-display text-[11px] font-bold tracking-wider uppercase text-[#E6CFA0]">
              Status
            </span>
            <span className="text-xs font-medium text-app-ink tabular-nums">
              {option === 'off'
                ? 'System default sleep'
                : option === 'always'
                ? 'Screen stays awake while open'
                : isHoldingWakeLock && remainingText
                ? remainingText
                : 'Idle — tap screen to keep awake'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
