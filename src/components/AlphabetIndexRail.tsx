import React, { useRef, useState, useCallback } from 'react';
import { triggerHaptic } from '../lib/native';

export const ALPHABET_RAIL_MIN_ITEMS = 12;
export const ALPHABET_RAIL_MIN_LETTERS = 4;

interface AlphabetIndexRailProps {
  letters: string[];
  onSelectLetter: (letter: string) => void;
}

/**
 * Slim iOS/ManaBox-style right-edge A-Z quick-jump rail.
 * - Supports both tapping a letter and press-and-drag scrubbing with a floating letter indicator.
 * - Uses touch-none + pointer capture so scrubbing never fights vertical scrolling or horizontal swiping.
 */
export function AlphabetIndexRail({ letters, onSelectLetter }: AlphabetIndexRailProps) {
  const railRef = useRef<HTMLDivElement>(null);
  const lastLetterRef = useRef<string | null>(null);
  const [activeLetter, setActiveLetter] = useState<string | null>(null);

  const resolveLetterAtClientY = useCallback(
    (clientY: number): string | null => {
      const rail = railRef.current;
      if (!rail || letters.length === 0) return null;
      const rect = rail.getBoundingClientRect();
      if (rect.height <= 0) return null;
      const ratio = Math.max(0, Math.min(0.9999, (clientY - rect.top) / rect.height));
      const idx = Math.floor(ratio * letters.length);
      return letters[Math.max(0, Math.min(letters.length - 1, idx))] || null;
    },
    [letters]
  );

  const selectAtY = useCallback(
    (clientY: number) => {
      const letter = resolveLetterAtClientY(clientY);
      if (!letter || letter === lastLetterRef.current) return;
      lastLetterRef.current = letter;
      setActiveLetter(letter);
      triggerHaptic('light');
      onSelectLetter(letter);
    },
    [resolveLetterAtClientY, onSelectLetter]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    lastLetterRef.current = null;
    selectAtY(e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    e.stopPropagation();
    selectAtY(e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    e.stopPropagation();
    lastLetterRef.current = null;
    setActiveLetter(null);
  };

  if (letters.length === 0) return null;

  return (
    <div
      className="absolute right-1 top-1/2 -translate-y-1/2 z-20 flex items-center pointer-events-none"
      data-no-pager="true"
    >
      {/* Floating letter preview bubble while scrubbing */}
      {activeLetter && (
        <div className="mr-2 w-11 h-11 rounded-2xl bg-[#C8A253] text-[#0A0C10] font-display font-bold text-xl flex items-center justify-center shadow-brass animate-scale-in">
          {activeLetter}
        </div>
      )}

      {/* Slim vertical letter rail */}
      <div
        ref={railRef}
        role="navigation"
        aria-label="Jump to token by first letter"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="pointer-events-auto touch-none select-none py-1.5 px-1 rounded-full bg-app-surface/85 backdrop-blur-md border border-white/[0.1] shadow-lg flex flex-col items-center justify-center max-h-[82%] cursor-pointer"
      >
        {letters.map((letter) => {
          const isCurrent = activeLetter === letter;
          return (
            <span
              key={letter}
              className={`w-5 flex items-center justify-center text-[10px] font-bold leading-none transition-colors ${
                letters.length > 18 ? 'h-[15px]' : 'h-[18px]'
              } ${isCurrent ? 'text-[#F4DFA6] scale-125' : 'text-app-muted hover:text-app-ink'}`}
            >
              {letter}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Normalize a token name to its index bucket letter ('A'..'Z' or '#')
 */
export function getTokenIndexLetter(name: string): string {
  const first = (name || '').trim().charAt(0).toUpperCase();
  return /^[A-Z]$/.test(first) ? first : '#';
}
