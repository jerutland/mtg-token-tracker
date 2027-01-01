import { useEffect } from 'react';
import { X } from 'lucide-react';

interface TokenPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  fullCardUri: string;
  name?: string;
  artist?: string;
}

/**
 * Full high-res Scryfall card preview overlay
 */
export function TokenPreviewModal({ isOpen, onClose, fullCardUri, name, artist }: TokenPreviewModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !fullCardUri) return null;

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
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center bg-[#14100C]/85 border border-[#D4AF66]/40 text-[#F4DFA6] hover:bg-[#1E1812] active:scale-95 transition-all z-10 shadow-lg"
            aria-label="Close card preview"
          >
            <X size={18} />
          </button>

          <img
            src={fullCardUri}
            alt={name || 'Full card preview'}
            className="w-full h-full object-contain bg-[#0D0B09]"
          />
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
