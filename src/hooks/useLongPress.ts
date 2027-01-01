import { useState, useRef, useCallback } from 'react';
import type React from 'react';

interface UseLongPressOptions {
  onLongPress: () => void;
  delay?: number; // Time in ms before triggering (default 2000)
  moveThreshold?: number; // Max pixels to allow movement without cancel (default 10)
}

interface UseLongPressReturn {
  isPressing: boolean;
  handlers: {
    onPointerDown: React.PointerEventHandler;
    onPointerUp: React.PointerEventHandler;
    onPointerLeave: React.PointerEventHandler;
    onPointerCancel: React.PointerEventHandler;
    onPointerMove: React.PointerEventHandler;
  };
}

/**
 * Hook that triggers a callback when the user presses and holds on an element.
 * Cancels if pointer moves more than threshold or pointer up occurs.
 */
export function useLongPress(
  options: Readonly<UseLongPressOptions>
): UseLongPressReturn {
  const {
    onLongPress,
    delay = 2000,
    moveThreshold = 10,
  } = options;

  const [isPressing, setIsPressing] = useState(false);
  const timeoutRef = useRef<number | null>(null);
  const pressStartPosRef = useRef<{ x: number; y: number } | null>(null);

  const clearPress = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    pressStartPosRef.current = null;
    setIsPressing(false);
  }, []);

  const onPointerDown: React.PointerEventHandler = useCallback((event) => {
    pressStartPosRef.current = { x: event.clientX, y: event.clientY };
    setIsPressing(true);

    if (navigator.vibrate) {
      navigator.vibrate(25);
    }

    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = window.setTimeout(() => {
      timeoutRef.current = null;
      setIsPressing(false);
      onLongPress();
    }, delay);
  }, [delay, onLongPress]);

  const onPointerMove: React.PointerEventHandler = useCallback((event) => {
    if (!pressStartPosRef.current) return;

    const dx = Math.abs(event.clientX - pressStartPosRef.current.x);
    const dy = Math.abs(event.clientY - pressStartPosRef.current.y);

    if (dx + dy > moveThreshold) {
      clearPress();
    }
  }, [moveThreshold, clearPress]);

  return {
    isPressing,
    handlers: {
      onPointerDown,
      onPointerUp: clearPress,
      onPointerLeave: clearPress,
      onPointerCancel: clearPress,
      onPointerMove,
    },
  };
}

export default useLongPress;
