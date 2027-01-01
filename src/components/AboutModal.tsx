import { useEffect } from 'react';
import { X } from 'lucide-react';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * About & Legal notice modal (Wizards of the Coast Fan Content Policy & Scryfall attribution)
 */
export function AboutModal({ isOpen, onClose }: AboutModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
    >
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative w-full max-w-[440px] sm:max-w-[500px] mtg-panel border border-[#D4AF66]/30 rounded-t-2xl sm:rounded-2xl shadow-2xl animate-scale-in max-h-[90dvh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 flex-shrink-0">
          <div>
            <h2
              id="about-modal-title"
              className="font-display text-lg font-bold text-[#F6EEDD] tracking-wider"
            >
              MTG Token Tracker
            </h2>
            <p className="font-rules italic text-[13px] text-app-muted mt-0.5">
              Version 1.0.0 · Unofficial Companion
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center mtg-btn text-app-muted hover:text-[#F4DFA6] active:scale-95 transition-all"
            aria-label="Close about dialog"
          >
            <X size={18} />
          </button>
        </div>
        <div className="wubrg-divider flex-shrink-0" />

        <div className="p-5 space-y-3.5 text-xs text-app-muted leading-relaxed overflow-y-auto no-scrollbar">
          <div className="p-3.5 rounded-xl mtg-well space-y-1.5">
            <h3 className="font-display text-[11px] font-bold tracking-wider uppercase text-[#E6CFA0]">
              Privacy
            </h3>
            <p className="font-rules text-[14px] text-app-muted leading-snug">
              All decks and battlefield states are stored locally on your device. No accounts,
              analytics, or personal data are collected.
            </p>
          </div>

          <div className="p-3.5 rounded-xl mtg-well space-y-1.5">
            <h3 className="font-display text-[11px] font-bold tracking-wider uppercase text-[#E6CFA0]">
              Fan Content Policy
            </h3>
            <p className="font-rules text-[14px] text-app-muted leading-snug">
              MTG Token Tracker is unofficial Fan Content permitted under the Wizards of the Coast
              Fan Content Policy. Not approved/endorsed by Wizards. Portions of the materials used
              are property of Wizards of the Coast. ©Wizards of the Coast LLC.
            </p>
          </div>

          <div className="p-3.5 rounded-xl mtg-well space-y-1.5">
            <h3 className="font-display text-[11px] font-bold tracking-wider uppercase text-[#E6CFA0]">
              Card Data &amp; Artwork
            </h3>
            <p className="font-rules text-[14px] text-app-muted leading-snug">
              Token metadata and card artwork are provided by the Scryfall API. Individual card
              artwork remains the copyright of its respective illustrators and Wizards of the Coast.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
