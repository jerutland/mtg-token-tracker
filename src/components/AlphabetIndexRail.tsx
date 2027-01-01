import React, { useRef, useState, useCallback } from 'react';
import { triggerHaptic } from '../lib/native';

export const ALPHABET_RAIL_MIN_ITEMS = 12;
export const ALPHABET_RAIL_MIN_LETTERS = 4;

interface AlphabetIndexRailProps {
  letters: string[];
  currentLetter: string | null;
  isVisible: boolean;
  onSelectLetter: (letter: string) => void;
  onScrubChange?: (isScrubbing: boolean) => void;
}

/**
 * Integrated auto-hiding A-Z quick-scroll rail.
 * - Hidden at rest so token rows use 100% full width without visual clutter
 * - Smoothly fades in when scrolling is active (or when touched on the right edge)
 * - Highlights and magnifies the current visible letter in real time as you scroll,
 *   with a subtle wave scale on adjacent letters and a floating callout while scrubbing
 */
export function AlphabetIndexRail({
  letters,
  currentLetter,
  isVisible,
  onSelectLetter,
  onScrubChange,
}: AlphabetIndexRailProps) {
  const railRef = useRef<HTMLDivElement>(null);
  const lastScrubLetterRef = useRef<string | null>(null);
  const [scrubLetter, setScrubLetter] = useState<string | null>(null);

  const isScrubbing = scrubLetter !== null;
  const highlightedLetter = scrubLetter ?? currentLetter;
  const highlightedIdx = highlightedLetter ? letters.indexOf(highlightedLetter) : -1;
  const shown = isVisible || isScrubbing;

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
      if (!letter || letter === lastScrubLetterRef.current) return;
      lastScrubLetterRef.current = letter;
      setScrubLetter(letter);
      triggerHaptic('light');
      onSelectLetter(letter);
    },
    [resolveLetterAtClientY, onSelectLetter]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    lastScrubLetterRef.current = null;
    onScrubChange?.(true);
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
    lastScrubLetterRef.current = null;
    setScrubLetter(null);
    onScrubChange?.(false);
  };

  if (letters.length === 0) return null;

  return (
    <div
      className={`absolute inset-y-2 right-1.5 z-20 flex items-center justify-end pointer-events-none transition-all duration-300 ease-out ${
        shown ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-2'
      }`}
      data-no-pager="true"
    >
      {/* Floating magnified callout bubble while actively scrubbing */}
      {scrubLetter && (
        <div className="mr-2.5 w-12 h-12 rounded-2xl bg-gradient-to-b from-[#DFBD76] to-[#B68D44] text-[#140F0A] border border-[#F7E5B4]/50 font-display font-bold text-2xl flex items-center justify-center shadow-brass animate-scale-in">
          {scrubLetter}
        </div>
      )}

      {/* Sleek translucent grimoire letter rail — flexes smoothly inside short landscape viewports */}
      <div
        ref={railRef}
        role="navigation"
        aria-label="Jump to token by first letter"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`touch-none select-none py-1.5 px-1 rounded-full bg-[#17120E]/88 backdrop-blur-md border border-[#D4AF66]/25 shadow-2xl flex flex-col items-center justify-center max-h-full cursor-pointer ${
          shown ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        {letters.map((letter, idx) => {
          const distance = highlightedIdx >= 0 ? Math.abs(idx - highlightedIdx) : 99;
          const isCurrent = distance === 0;
          const isNeighbor = distance === 1;

          return (
            <span
              key={letter}
              className={`w-6 flex-1 min-h-[9px] flex items-center justify-center font-display font-bold leading-none transition-all duration-150 ${
                letters.length > 18 ? 'h-[15px] max-h-[15px]' : 'h-[19px] max-h-[19px]'
              } ${
                isCurrent
                  ? 'text-[14px] text-[#F7E5B4] scale-125 drop-shadow-[0_0_8px_rgba(212,175,102,0.75)]'
                  : isNeighbor
                  ? 'text-[11px] text-app-ink/90 scale-105'
                  : 'text-[9px] text-app-muted/75'
              }`}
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
