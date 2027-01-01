import { useEffect, useRef, useState, useCallback } from 'react';
import { ScreenAwakeOption } from '../types';
import { setScreenKeepAwake } from '../lib/native';
import { loadScreenAwakeOption, saveScreenAwakeOption } from '../lib/storage';

export interface ScreenAwakeState {
  option: ScreenAwakeOption;
  setOption: (next: ScreenAwakeOption) => void;
  isHoldingWakeLock: boolean;
  remainingSeconds: number | null;
}

/**
 * Mythic-Tools-style screen awake timer:
 * - 'always': keeps the screen awake continuously while the app is open
 * - 15 | 30 | 60 (minutes): keeps the screen awake and resets on every tap/interaction,
 *   then safely releases the wake lock if left untouched after a game
 * - 'off': uses normal phone sleep settings
 */
export function useScreenAwakeTimer(): ScreenAwakeState {
  const [option, setOptionState] = useState<ScreenAwakeOption>(() => loadScreenAwakeOption());
  const [isHoldingWakeLock, setIsHoldingWakeLock] = useState<boolean>(option !== 'off');
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(
    typeof option === 'number' ? option * 60 : null
  );

  const expiresAtRef = useRef<number | null>(
    typeof option === 'number' ? Date.now() + option * 60_000 : null
  );
  const lastInteractionRef = useRef<number>(0);

  const setOption = useCallback((next: ScreenAwakeOption) => {
    saveScreenAwakeOption(next);
    setOptionState(next);
  }, []);

  useEffect(() => {
    if (option === 'off') {
      expiresAtRef.current = null;
      setRemainingSeconds(null);
      setIsHoldingWakeLock(false);
      void setScreenKeepAwake(false);
      return;
    }

    if (option === 'always') {
      expiresAtRef.current = null;
      setRemainingSeconds(null);
      setIsHoldingWakeLock(true);
      void setScreenKeepAwake(true);

      const handleVisibility = () => {
        if (document.visibilityState === 'visible') {
          void setScreenKeepAwake(true);
        }
      };

      document.addEventListener('visibilitychange', handleVisibility);
      return () => {
        document.removeEventListener('visibilitychange', handleVisibility);
      };
    }

    // Timed mode (15, 30, or 60 minutes of inactivity)
    const durationMs = option * 60_000;

    const resetTimer = () => {
      const now = Date.now();
      // Throttle interaction resets to once per 2 seconds to avoid churn
      if (now - lastInteractionRef.current < 2000 && expiresAtRef.current !== null && expiresAtRef.current > now) {
        return;
      }
      lastInteractionRef.current = now;
      expiresAtRef.current = now + durationMs;
      setRemainingSeconds(option * 60);
      setIsHoldingWakeLock(true);
      void setScreenKeepAwake(true);
    };

    resetTimer();

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        resetTimer();
      }
    };

    const tick = window.setInterval(() => {
      const exp = expiresAtRef.current;
      if (exp === null) return;
      const leftSec = Math.max(0, Math.ceil((exp - Date.now()) / 1000));
      setRemainingSeconds(leftSec);
      if (leftSec <= 0) {
        expiresAtRef.current = null;
        setIsHoldingWakeLock(false);
        void setScreenKeepAwake(false);
      }
    }, 5000);

    window.addEventListener('pointerdown', resetTimer, { passive: true });
    window.addEventListener('keydown', resetTimer, { passive: true });
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(tick);
      window.removeEventListener('pointerdown', resetTimer);
      window.removeEventListener('keydown', resetTimer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [option]);

  return {
    option,
    setOption,
    isHoldingWakeLock,
    remainingSeconds,
  };
}
