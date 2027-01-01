import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useLongPress } from '../../hooks/useLongPress';
import { useScreenAwakeTimer } from '../../hooks/useScreenAwakeTimer';
import * as nativeLib from '../../lib/native';

describe('hooks', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  describe('useLongPress', () => {
    it('triggers onLongPress after delay and resets isPressing', () => {
      const onLongPress = vi.fn();
      const { result } = renderHook(() => useLongPress({ onLongPress, delay: 500, moveThreshold: 10 }));

      act(() => {
        result.current.handlers.onPointerDown({ clientX: 50, clientY: 50 } as React.PointerEvent);
      });
      expect(result.current.isPressing).toBe(true);

      // Small move within threshold does not cancel
      act(() => {
        result.current.handlers.onPointerMove({ clientX: 53, clientY: 52 } as React.PointerEvent);
      });
      expect(result.current.isPressing).toBe(true);

      act(() => {
        vi.advanceTimersByTime(500);
      });
      expect(onLongPress).toHaveBeenCalledTimes(1);
      expect(result.current.isPressing).toBe(false);
    });

    it('cancels on large movement or pointerUp', () => {
      const onLongPress = vi.fn();
      const { result } = renderHook(() => useLongPress({ onLongPress, delay: 500, moveThreshold: 10 }));

      act(() => {
        result.current.handlers.onPointerDown({ clientX: 10, clientY: 10 } as React.PointerEvent);
        result.current.handlers.onPointerMove({ clientX: 30, clientY: 10 } as React.PointerEvent);
      });
      expect(result.current.isPressing).toBe(false);

      act(() => {
        result.current.handlers.onPointerDown({ clientX: 10, clientY: 10 } as React.PointerEvent);
        result.current.handlers.onPointerUp({} as React.PointerEvent);
        vi.advanceTimersByTime(600);
      });
      expect(onLongPress).not.toHaveBeenCalled();
    });
  });

  describe('useScreenAwakeTimer', () => {
    it('defaults to always, switches to off, and handles timed countdown + expiry + tap reset', () => {
      const keepSpy = vi.spyOn(nativeLib, 'setScreenKeepAwake').mockResolvedValue();
      const { result } = renderHook(() => useScreenAwakeTimer());

      expect(result.current.option).toBe('always');
      expect(result.current.isHoldingWakeLock).toBe(true);
      expect(keepSpy).toHaveBeenCalledWith(true);

      // Visibility change re-acquires in always mode
      Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
      act(() => {
        document.dispatchEvent(new Event('visibilitychange'));
      });
      expect(keepSpy).toHaveBeenCalledWith(true);

      // Switch to off
      act(() => {
        result.current.setOption('off');
      });
      expect(result.current.isHoldingWakeLock).toBe(false);
      expect(keepSpy).toHaveBeenCalledWith(false);

      // Switch to 15m timed mode
      act(() => {
        result.current.setOption(15);
      });
      expect(result.current.isHoldingWakeLock).toBe(true);
      expect(result.current.remainingSeconds).toBe(900);

      // Advance past 15 minutes -> expires and releases wake lock
      act(() => {
        vi.advanceTimersByTime(15 * 60_000 + 6000);
      });
      expect(result.current.isHoldingWakeLock).toBe(false);
      expect(result.current.remainingSeconds).toBe(0);
      expect(keepSpy).toHaveBeenCalledWith(false);

      // Tapping wakes timer right back up
      act(() => {
        window.dispatchEvent(new Event('pointerdown'));
      });
      expect(result.current.isHoldingWakeLock).toBe(true);
      expect(result.current.remainingSeconds).toBe(900);
    });
  });
});
