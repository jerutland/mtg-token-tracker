import React, { useState, useRef, useEffect } from 'react';
import { X, Link2, ClipboardPaste, Upload, FileText, CheckCircle2 } from 'lucide-react';
import {
  ParsedDeckInput,
  parseTextDecklist,
  fetchDeckFromUrl,
  detectDeckUrlProvider,
} from '../lib/deckImporters';

type ImportMode = 'paste' | 'url' | 'file';

interface ImportDeckModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (parsed: ParsedDeckInput, deckNameOverride?: string) => Promise<void>;
  initialSharedText?: string;
  initialSharedUrl?: string;
  initialSharedTitle?: string;
}

const URL_PROVIDERS = [
  { id: 'archidekt', label: 'Archidekt' },
  { id: 'moxfield', label: 'Moxfield' },
  { id: 'deckstats', label: 'Deckstats' },
  { id: 'mtggoldfish', label: 'MTGGoldfish' },
] as const;

/**
 * Multi-platform decklist importer supporting ManaBox, Archidekt, Moxfield,
 * Deckstats, MTGGoldfish, CSV/TXT/COD files, and direct clipboard paste.
 */
export function ImportDeckModal({
  isOpen,
  onClose,
  onImport,
  initialSharedText,
  initialSharedUrl,
  initialSharedTitle,
}: ImportDeckModalProps) {
  const [mode, setMode] = useState<ImportMode>('paste');
  const [isFetching, setIsFetching] = useState(false);
  const [statusMessage, setStatusMessage] = useState('Fetching tokens from Scryfall...');
  const [error, setError] = useState<string | null>(null);

  const [deckName, setDeckName] = useState('');
  const [rawDecklist, setRawDecklist] = useState('');
  const [deckUrl, setDeckUrl] = useState('');
  const [excludeSideboard, setExcludeSideboard] = useState(true);

  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [uploadedFileContent, setUploadedFileContent] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Hydrate if launched from Android PWA Share Target (e.g. ManaBox -> Share -> MTG Token Tracker)
  useEffect(() => {
    if (!isOpen) return;
    if (initialSharedUrl && detectDeckUrlProvider(initialSharedUrl)) {
      setMode('url');
      setDeckUrl(initialSharedUrl);
      if (initialSharedTitle) setDeckName(initialSharedTitle);
    } else if (initialSharedText) {
      setMode('paste');
      setRawDecklist(initialSharedText);
      const parsed = parseTextDecklist(initialSharedText, undefined, true);
      if (initialSharedTitle || parsed.suggestedName) {
        setDeckName(initialSharedTitle || parsed.suggestedName || '');
      }
    }
  }, [isOpen, initialSharedText, initialSharedUrl, initialSharedTitle]);

  const detectedUrlProvider = detectDeckUrlProvider(deckUrl);
  const pastedPreview =
    mode === 'paste' && rawDecklist.trim()
      ? parseTextDecklist(rawDecklist, undefined, excludeSideboard)
      : null;
  const filePreview =
    mode === 'file' && uploadedFileContent
      ? parseTextDecklist(uploadedFileContent, uploadedFileName || undefined, excludeSideboard)
      : null;

  const resetAndClose = () => {
    setDeckName('');
    setRawDecklist('');
    setDeckUrl('');
    setUploadedFileName(null);
    setUploadedFileContent(null);
    setError(null);
    onClose();
  };

  const handlePasteFromClipboard = async () => {
    setError(null);
    try {
      const clipText = await navigator.clipboard.readText();
      if (!clipText.trim()) {
        setError('Clipboard is empty. Copy your deck from ManaBox, Moxfield, or Archidekt first.');
        return;
      }

      const trimmed = clipText.trim();
      const urlProvider = detectDeckUrlProvider(trimmed);
      if (urlProvider && urlProvider !== 'manabox') {
        setMode('url');
        setDeckUrl(trimmed);
        return;
      }

      if (mode === 'url') {
        setDeckUrl(trimmed);
      } else {
        setRawDecklist(trimmed);
        const parsed = parseTextDecklist(trimmed, undefined, excludeSideboard);
        if (!deckName.trim() && parsed.suggestedName) {
          setDeckName(parsed.suggestedName);
        }
      }
    } catch {
      setError('Browser blocked clipboard access. Tap inside the box and paste manually.');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      setUploadedFileName(file.name);
      setUploadedFileContent(text);
      const parsed = parseTextDecklist(text, file.name, excludeSideboard);
      if (!deckName.trim() && parsed.suggestedName) {
        setDeckName(parsed.suggestedName);
      }
    } catch {
      setError('Could not read the selected file.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsFetching(true);

    try {
      let parsed: ParsedDeckInput;

      if (mode === 'url') {
        if (!deckUrl.trim()) {
          setIsFetching(false);
          return;
        }
        setStatusMessage('Loading decklist from URL...');
        parsed = await fetchDeckFromUrl(deckUrl);
      } else if (mode === 'file') {
        if (!uploadedFileContent) {
          setIsFetching(false);
          return;
        }
        parsed = parseTextDecklist(
          uploadedFileContent,
          uploadedFileName || undefined,
          excludeSideboard
        );
      } else {
        const trimmed = rawDecklist.trim();
        if (!trimmed) {
          setIsFetching(false);
          return;
        }
        // If user pasted a supported URL directly into the Paste tab, handle it seamlessly!
        const inlineProvider = detectDeckUrlProvider(trimmed);
        if (inlineProvider && !trimmed.includes('\n')) {
          setStatusMessage('Loading decklist from URL...');
          parsed = await fetchDeckFromUrl(trimmed);
        } else {
          parsed = parseTextDecklist(trimmed, undefined, excludeSideboard);
        }
      }

      if (parsed.cardNames.length === 0 && parsed.scryfallIds.length === 0) {
        throw new Error('No cards were detected. Check the format and try again.');
      }

      setStatusMessage('Fetching tokens from Scryfall...');
      await onImport(parsed, deckName.trim() || undefined);
      resetAndClose();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Could not import deck. Check your link or decklist format.';
      setError(message);
    } finally {
      setIsFetching(false);
    }
  };

  if (!isOpen) return null;

  const canSubmit =
    !isFetching &&
    ((mode === 'url' && deckUrl.trim().length > 0) ||
      (mode === 'paste' && rawDecklist.trim().length > 0) ||
      (mode === 'file' && Boolean(uploadedFileContent)));

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        onClick={isFetching ? undefined : resetAndClose}
      />

      {/* Modal sheet — fixed height so switching tabs never shifts layout */}
      <div className="relative w-full max-w-[440px] sm:max-w-[520px] h-[min(620px,90dvh)] mtg-panel border border-[#D4AF66]/30 rounded-t-2xl sm:rounded-2xl shadow-2xl animate-scale-in overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 flex-shrink-0">
          <h2
            id="import-modal-title"
            className="font-display text-lg font-bold text-[#F6EEDD] tracking-wider"
          >
            Import Deck
          </h2>
          <button
            type="button"
            onClick={resetAndClose}
            disabled={isFetching}
            className="w-9 h-9 rounded-lg flex items-center justify-center mtg-btn text-app-muted hover:text-[#F4DFA6] active:scale-95 transition-all disabled:opacity-40"
            aria-label="Close import dialog"
          >
            <X size={18} />
          </button>
        </div>
        <div className="wubrg-divider flex-shrink-0" />

        {/* Mode tabs */}
        <div className="px-5 pt-3.5 flex-shrink-0">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl mtg-well">
            <button
              type="button"
              onClick={() => {
                setMode('paste');
                setError(null);
              }}
              className={`h-9 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-95 ${
                mode === 'paste'
                  ? 'mtg-btn-active'
                  : 'text-app-muted hover:text-app-ink border border-transparent'
              }`}
            >
              <ClipboardPaste size={13} />
              ManaBox / Text
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('url');
                setError(null);
              }}
              className={`h-9 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-95 ${
                mode === 'url'
                  ? 'mtg-btn-active'
                  : 'text-app-muted hover:text-app-ink border border-transparent'
              }`}
            >
              <Link2 size={13} />
              Deck URL
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('file');
                setError(null);
              }}
              className={`h-9 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-95 ${
                mode === 'file'
                  ? 'mtg-btn-active'
                  : 'text-app-muted hover:text-app-ink border border-transparent'
              }`}
            >
              <Upload size={13} />
              CSV / File
            </button>
          </div>
        </div>

        {/* Form with scrollable body and pinned footer */}
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 no-scrollbar">
          {/* Deck name (optional on URL / file / ManaBox commander export) */}
          <div>
            <label htmlFor="deckName" className="block font-display text-[11px] font-bold tracking-wider uppercase text-[#E6CFA0] mb-1.5">
              Deck name{' '}
              <span className="font-rules italic normal-case font-normal text-[12px] text-app-muted">
                (optional — auto-fills when detected)
              </span>
            </label>
            <input
              id="deckName"
              type="text"
              value={deckName}
              onChange={(e) => setDeckName(e.target.value)}
              placeholder="e.g., Baylen, the Haymaker"
              className="w-full px-3.5 py-2.5 mtg-well rounded-xl text-sm text-app-ink placeholder-[#746A5B] focus:outline-none focus:border-[#D4AF66]/65 transition-colors"
            />
          </div>

          {/* MODE 1: MANABOX / PASTE */}
          {mode === 'paste' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="decklist" className="font-display text-[11px] font-bold tracking-wider uppercase text-[#E6CFA0]">
                  Decklist text
                </label>
                <button
                  type="button"
                  onClick={handlePasteFromClipboard}
                  className="px-2.5 py-1 rounded-lg mtg-btn-active text-xs font-semibold flex items-center gap-1.5 active:scale-95 transition-all"
                >
                  <ClipboardPaste size={13} />
                  Paste clipboard
                </button>
              </div>

              <textarea
                id="decklist"
                value={rawDecklist}
                onChange={(e) => {
                  const val = e.target.value;
                  setRawDecklist(val);
                  if (!deckName.trim()) {
                    const parsed = parseTextDecklist(val, undefined, excludeSideboard);
                    if (parsed.suggestedName) setDeckName(parsed.suggestedName);
                  }
                }}
                placeholder={`Works with ManaBox, Moxfield, Archidekt, Arena & MTGO:\n\n[COMMANDER]\n1 Baylen, the Haymaker (BLB) 205\n\n[CREATURES]\n1 Cadira, Caller of the Small (CLB) 269`}
                rows={8}
                className="w-full px-3.5 py-2.5 mtg-well rounded-xl text-xs text-app-ink placeholder-[#746A5B] focus:outline-none focus:border-[#D4AF66]/65 resize-none transition-colors font-mono leading-relaxed"
              />

              <div className="flex items-center justify-between gap-2 text-[11px] text-app-muted">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={excludeSideboard}
                    onChange={(e) => setExcludeSideboard(e.target.checked)}
                    className="rounded accent-[#D4AF66]"
                  />
                  Ignore sideboard &amp; maybeboard
                </label>

                {pastedPreview && pastedPreview.cardNames.length + pastedPreview.scryfallIds.length > 0 && (
                  <span className="text-[#F4DFA6] font-semibold tabular-nums">
                    {pastedPreview.source === 'manabox' ? 'ManaBox · ' : ''}
                    {pastedPreview.cardNames.length + pastedPreview.scryfallIds.length} cards
                  </span>
                )}
              </div>

              <div className="p-3 rounded-xl mtg-well text-[12px] text-app-muted leading-relaxed">
                <span className="text-app-ink font-semibold">Using ManaBox?</span> Open your deck →{' '}
                <span className="text-app-ink">⋯ → Share → Text</span>, then tap{' '}
                <span className="text-[#F4DFA6] font-medium">Paste clipboard</span> above.
              </div>
            </div>
          )}

          {/* MODE 2: DIRECT URL */}
          {mode === 'url' && (
            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="deckUrl" className="font-display text-[11px] font-bold tracking-wider uppercase text-[#E6CFA0]">
                    Public deck URL
                  </label>
                  <button
                    type="button"
                    onClick={handlePasteFromClipboard}
                    className="px-2.5 py-1 rounded-lg mtg-btn-active text-xs font-semibold flex items-center gap-1.5 active:scale-95 transition-all"
                  >
                    <ClipboardPaste size={13} />
                    Paste link
                  </button>
                </div>
                <input
                  id="deckUrl"
                  type="url"
                  value={deckUrl}
                  onChange={(e) => setDeckUrl(e.target.value)}
                  placeholder="https://archidekt.com/decks/..."
                  className="w-full px-3.5 py-2.5 mtg-well rounded-xl text-sm text-app-ink placeholder-[#746A5B] focus:outline-none focus:border-[#D4AF66]/65 transition-colors"
                />
              </div>

              {/* Supported URL providers */}
              <div className="space-y-1.5">
                <p className="font-rules italic text-[13px] text-app-muted">Supported direct links:</p>
                <div className="flex flex-wrap gap-1.5">
                  {URL_PROVIDERS.map((p) => {
                    const matched = detectedUrlProvider === p.id;
                    return (
                      <span
                        key={p.id}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                          matched
                            ? 'mtg-btn-active'
                            : 'mtg-well text-app-muted'
                        }`}
                      >
                        {p.label}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="p-3 rounded-xl mtg-well text-[12px] text-app-muted leading-relaxed">
                Decks imported by URL can be re-synced anytime by tapping the refresh icon on the
                deck card. Make sure the deck is set to <span className="text-app-ink font-medium">Public</span>.
              </div>
            </div>
          )}

          {/* MODE 3: FILE UPLOAD (.csv / .txt / .dec / .cod) */}
          {mode === 'file' && (
            <div className="space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.txt,.dec,.cod,.mwdeck"
                onChange={handleFileChange}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-7 px-4 rounded-xl border border-dashed border-[#D4AF66]/30 bg-[#100D0A]/75 hover:border-[#D4AF66]/60 transition-all flex flex-col items-center justify-center gap-2 text-center"
              >
                {uploadedFileName ? (
                  <>
                    <CheckCircle2 size={24} className="text-[#4B9460]" />
                    <span className="text-sm font-semibold text-app-ink">{uploadedFileName}</span>
                    {filePreview && (
                      <span className="text-xs text-[#F4DFA6] font-semibold tabular-nums">
                        {filePreview.source === 'manabox' ? 'ManaBox CSV · ' : ''}
                        {filePreview.scryfallIds.length + filePreview.cardNames.length} cards ready
                      </span>
                    )}
                    <span className="font-rules italic text-[12px] text-app-muted">
                      Tap to choose a different file
                    </span>
                  </>
                ) : (
                  <>
                    <FileText size={24} className="text-[#D4AF66]/70" />
                    <span className="font-display text-sm font-semibold tracking-wide text-[#F6EEDD]">
                      Choose exported deck file
                    </span>
                    <span className="font-rules italic text-[13px] text-app-muted">
                      ManaBox CSV, Moxfield, Archidekt, Deckbox, Dragon Shield, Cockatrice (.csv,
                      .txt, .dec, .cod)
                    </span>
                  </>
                )}
              </button>

              <label className="flex items-center gap-2 text-xs text-app-muted cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={excludeSideboard}
                  onChange={(e) => setExcludeSideboard(e.target.checked)}
                  className="rounded accent-[#D4AF66]"
                />
                Ignore sideboard &amp; maybeboard rows
              </label>
            </div>
          )}

          </div>

          {/* Pinned footer */}
          <div className="flex-shrink-0 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-[#D4AF66]/14 bg-[#14100C]/95 space-y-2.5">
            {/* Error display */}
            {error && (
              <div className="p-3 bg-[#C83E37]/15 border border-[#C83E37]/45 rounded-xl text-[#FFD2CE] text-xs leading-relaxed">
                {error}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={!canSubmit}
              className={`w-full h-12 rounded-xl font-display font-bold text-sm tracking-wider transition-all active:scale-[0.98] ${
                !canSubmit
                  ? 'mtg-well text-app-muted/45 cursor-not-allowed'
                  : 'mtg-btn-gold'
              }`}
            >
              {isFetching ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                      fill="none"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  {statusMessage}
                </span>
              ) : (
                'Import & Fetch Tokens'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
