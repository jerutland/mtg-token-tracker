import { useEffect, useRef, useState } from 'react';
import {
  X,
  BookOpen,
  Layers,
  LayoutGrid,
  Swords,
  Grid2x2,
  Sparkles,
  Settings,
  Sun,
  RotateCw,
  Skull,
  Moon,
  Flame,
  FlipVertical2,
} from 'lucide-react';
import decksShot from '../assets/guide/portrait-decks.jpg';
import catalogShot from '../assets/guide/portrait-catalog.jpg';
import fieldShot from '../assets/guide/portrait-field.jpg';
import boardShot from '../assets/guide/portrait-board.jpg';
import previewControlsShot from '../assets/guide/portrait-preview-controls.jpg';
import modifiersShot from '../assets/guide/portrait-modifiers.jpg';

interface UserGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type GuideSectionId =
  | 'start'
  | 'decks'
  | 'catalog'
  | 'field'
  | 'board'
  | 'modifiers'
  | 'tools';

interface GuideSectionMeta {
  id: GuideSectionId;
  label: string;
}

const GUIDE_SECTIONS: GuideSectionMeta[] = [
  { id: 'start', label: 'Start' },
  { id: 'decks', label: 'Deck List' },
  { id: 'catalog', label: 'Catalog' },
  { id: 'field', label: 'Field' },
  { id: 'board', label: 'Board View' },
  { id: 'modifiers', label: 'Modifiers' },
  { id: 'tools', label: 'Tools' },
];

/**
 * Integrated ASD-STE100 User Guide accessible directly from the Deck List screen.
 * Uses short, active-voice instructions, consistent terminology, and bundled offline
 * control screenshots so players can check any feature at the table.
 */
export function UserGuideModal({ isOpen, onClose }: UserGuideModalProps) {
  const [activeSection, setActiveSection] = useState<GuideSectionId>('start');
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    setActiveSection('start');
    bodyRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [isOpen]);

  if (!isOpen) return null;

  const jumpToSection = (id: GuideSectionId) => {
    setActiveSection(id);
    const container = bodyRef.current;
    if (!container) return;
    const target = container.querySelector<HTMLElement>(`[data-guide-section="${id}"]`);
    if (target) {
      container.scrollTo({ top: Math.max(0, target.offsetTop - 8), behavior: 'smooth' });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-guide-title"
    >
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-[440px] sm:max-w-[640px] h-[min(680px,90dvh)] mtg-panel border border-[#D4AF66]/30 rounded-t-2xl sm:rounded-2xl shadow-2xl animate-scale-in overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 flex-shrink-0 gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <BookOpen size={18} className="text-[#F4DFA6] flex-shrink-0" />
            <div className="min-w-0">
              <h2
                id="user-guide-title"
                className="font-display text-lg font-bold text-[#F6EEDD] tracking-wider truncate"
              >
                User Guide
              </h2>
              <p className="font-rules italic text-[13px] text-app-muted truncate leading-tight">
                How to import decks, track combat, and run Board View
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center mtg-btn text-app-muted hover:text-[#F4DFA6] active:scale-95 transition-all flex-shrink-0"
            aria-label="Close user guide"
          >
            <X size={18} />
          </button>
        </div>

        {/* Section jump bar */}
        <div className="px-4 pb-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar flex-shrink-0">
          {GUIDE_SECTIONS.map((sec) => {
            const active = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => jumpToSection(sec.id)}
                className={`px-3 py-1.5 rounded-lg font-display text-[11px] font-bold tracking-wider whitespace-nowrap transition-all active:scale-95 ${
                  active ? 'mtg-btn-active' : 'mtg-btn text-app-muted hover:text-app-ink'
                }`}
              >
                {sec.label}
              </button>
            );
          })}
        </div>

        <div className="wubrg-divider flex-shrink-0" />

        {/* Scrollable guide content */}
        <div
          ref={bodyRef}
          className="relative flex-1 overflow-y-auto px-5 py-4 space-y-6 text-[13px] text-app-ink leading-relaxed no-scrollbar"
        >
          {/* SECTION 1: QUICK START & NAVIGATION */}
          <section data-guide-section="start" className="space-y-2.5">
            <h3 className="font-display text-sm font-bold tracking-wider uppercase text-[#F4DFA6] flex items-center gap-2">
              <Layers size={14} />
              1. Quick Start and Navigation
            </h3>
            <p className="text-app-muted">
              MTG Token Tracker uses three main screens. Swipe left or right on any screen, or tap a
              tab in the bottom bar:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="p-3 rounded-xl mtg-well space-y-1">
                <div className="font-display text-xs font-bold text-[#F6EEDD]">Deck List</div>
                <p className="text-xs text-app-muted">
                  Import decks, choose the active deck, change token art, and set the Screen Timer.
                </p>
              </div>
              <div className="p-3 rounded-xl mtg-well space-y-1">
                <div className="font-display text-xs font-bold text-[#F6EEDD]">Catalog</div>
                <p className="text-xs text-app-muted">
                  Add tokens to play, remove tokens, search by keyword, or clear the board.
                </p>
              </div>
              <div className="p-3 rounded-xl mtg-well space-y-1">
                <div className="font-display text-xs font-bold text-[#F6EEDD]">Field</div>
                <p className="text-xs text-app-muted">
                  Manage attackers and tapped tokens in List view, or show opponents Board View.
                </p>
              </div>
            </div>
            <p className="text-xs text-app-muted">
              The app saves all decks, token art, and board counts locally on your device. After you
              import a deck on Wi-Fi, you can play offline.
            </p>
          </section>

          <div className="wubrg-divider" />

          {/* SECTION 2: DECK LIST & IMPORT */}
          <section data-guide-section="decks" className="space-y-3">
            <h3 className="font-display text-sm font-bold tracking-wider uppercase text-[#F4DFA6] flex items-center gap-2">
              <Layers size={14} />
              2. Deck List and Importing Decks
            </h3>

            <figure className="p-2.5 rounded-xl mtg-well flex flex-col items-center gap-2">
              <img
                src={decksShot}
                alt="Deck List screen controls"
                loading="lazy"
                className="w-full max-w-[240px] rounded-xl border border-[#D4AF66]/25 shadow-lg"
              />
              <figcaption className="font-rules italic text-xs text-app-muted text-center">
                Deck List header tools (Screen Timer, User Guide, About, Import) and per-deck controls.
              </figcaption>
            </figure>

            <div className="p-3.5 rounded-xl mtg-well space-y-2">
              <div className="font-display text-xs font-bold uppercase tracking-wider text-[#E6CFA0]">
                Import from ManaBox (Fastest)
              </div>
              <ol className="list-decimal list-inside space-y-1 text-xs text-app-muted">
                <li>Open your deck in <strong className="text-app-ink">ManaBox</strong>.</li>
                <li>Tap <strong className="text-app-ink">⋯ → Share → Text</strong>.</li>
                <li>Select <strong className="text-app-ink">MTG Token Tracker</strong> in the Android Share Sheet.</li>
                <li>Tap <strong className="text-app-ink">Import &amp; Fetch Tokens</strong>.</li>
              </ol>
            </div>

            <div className="p-3.5 rounded-xl mtg-well space-y-2">
              <div className="font-display text-xs font-bold uppercase tracking-wider text-[#E6CFA0]">
                Other Import Methods
              </div>
              <ul className="list-disc list-inside space-y-1 text-xs text-app-muted">
                <li><strong className="text-app-ink">Paste tab:</strong> Paste any decklist text or tap <strong className="text-app-ink">Paste clipboard</strong>.</li>
                <li><strong className="text-app-ink">URL tab:</strong> Paste a public <strong className="text-app-ink">Archidekt</strong>, <strong className="text-app-ink">Moxfield</strong>, <strong className="text-app-ink">Deckstats</strong>, or <strong className="text-app-ink">MTGGoldfish</strong> link.</li>
                <li><strong className="text-app-ink">File tab:</strong> Upload <code className="text-[#F4DFA6]">.csv</code> (ManaBox Scryfall IDs), <code className="text-[#F4DFA6]">.txt</code>, <code className="text-[#F4DFA6]">.dec</code>, <code className="text-[#F4DFA6]">.cod</code>, or <code className="text-[#F4DFA6]">.mwDeck</code> files.</li>
              </ul>
            </div>

            <div className="p-3.5 rounded-xl mtg-well space-y-1.5 text-xs text-app-muted">
              <div className="font-display text-xs font-bold uppercase tracking-wider text-[#E6CFA0]">
                Deck Card Buttons
              </div>
              <p><strong className="text-app-ink">Tap card:</strong> Select the deck and open its Catalog.</p>
              <p><strong className="text-app-ink">Gear icon:</strong> Change the Scryfall set artwork for any token in that deck.</p>
              <p><strong className="text-app-ink">Refresh icon:</strong> Re-fetch tokens from Scryfall after deck edits.</p>
              <p><strong className="text-app-ink">Trash icon:</strong> Remove the deck from your device.</p>
            </div>
          </section>

          <div className="wubrg-divider" />

          {/* SECTION 3: TOKEN CATALOG */}
          <section data-guide-section="catalog" className="space-y-3">
            <h3 className="font-display text-sm font-bold tracking-wider uppercase text-[#F4DFA6] flex items-center gap-2">
              <LayoutGrid size={14} />
              3. Token Catalog
            </h3>

            <figure className="p-2.5 rounded-xl mtg-well flex flex-col items-center gap-2">
              <img
                src={catalogShot}
                alt="Token Catalog screen controls"
                loading="lazy"
                className="w-full max-w-[240px] rounded-xl border border-[#D4AF66]/25 shadow-lg"
              />
              <figcaption className="font-rules italic text-xs text-app-muted text-center">
                Catalog rows with WUBRG color borders, frosted P/T badges, search, and filter pills.
              </figcaption>
            </figure>

            <ul className="list-disc list-inside space-y-1.5 text-xs text-app-muted">
              <li><strong className="text-app-ink">Add or remove tokens:</strong> Tap <strong className="text-app-ink">+</strong> to put a token on the battlefield. Tap <strong className="text-app-ink">−</strong> to remove one. Zero counts stay hidden while the buttons keep fixed spacing.</li>
              <li><strong className="text-app-ink">Preview card art:</strong> Tap the square art thumbnail on any row to view the full Scryfall card.</li>
              <li><strong className="text-app-ink">Filter fast:</strong> Use the search box or tap <strong className="text-app-ink">All</strong>, <strong className="text-app-ink">On field</strong>, <strong className="text-app-ink">Creatures</strong>, or <strong className="text-app-ink">Artifacts &amp; more</strong>.</li>
              <li><strong className="text-app-ink">A–Z scroll rail:</strong> On decks with 12 or more tokens that scroll vertically, drag the translucent letter rail on the right edge to jump to any letter. The target card pulses gold.</li>
              <li><strong className="text-app-ink">Clear all:</strong> Tap <strong className="text-app-ink">Clear all</strong> twice to reset all token quantities to zero for a new game.</li>
            </ul>
          </section>

          <div className="wubrg-divider" />

          {/* SECTION 4: FIELD & COMBAT */}
          <section data-guide-section="field" className="space-y-3">
            <h3 className="font-display text-sm font-bold tracking-wider uppercase text-[#F4DFA6] flex items-center gap-2">
              <Swords size={14} />
              4. Field Combat and Tapping
            </h3>

            <figure className="p-2.5 rounded-xl mtg-well flex flex-col items-center gap-2">
              <img
                src={fieldShot}
                alt="Battlefield List screen controls"
                loading="lazy"
                className="w-full max-w-[240px] rounded-xl border border-[#D4AF66]/25 shadow-lg"
              />
              <figcaption className="font-rules italic text-xs text-app-muted text-center">
                Engaged creature split into Ready and Attacking rows, alongside compact ready tokens.
              </figcaption>
            </figure>

            <ul className="list-disc list-inside space-y-1.5 text-xs text-app-muted">
              <li><strong className="text-app-ink">Declare attackers:</strong> Tap <strong className="text-app-ink">Add attackers</strong> to send one creature to combat, or tap <strong className="text-app-ink">All (N)</strong> to attack with every ready copy.</li>
              <li><strong className="text-app-ink">Manage combat:</strong> Engaged rows open into aligned <strong className="text-app-ink">Ready</strong>, <strong className="text-app-ink">Attacking</strong>, and <strong className="text-app-ink">Tapped</strong> lines. Tap the skull button to remove a dead attacker. Tap <strong className="text-app-ink">−</strong> to pull an attacker back.</li>
              <li><strong className="text-app-ink">Tap without sacrificing:</strong> Tap <strong className="text-app-ink">Tap</strong> on creatures, Food, Clues, Blood, or Treasures for abilities such as <em>Baylen</em>, <em>Convoke</em>, <em>Improvise</em>, or <em>Jaheira</em>. The app taps summoning-sick creatures first so ready attackers stay free.</li>
              <li><strong className="text-app-ink">Sacrifice consumables:</strong> Tap <strong className="text-app-ink">Sacrifice</strong> on Treasure, Food, Clue, or Blood tokens to remove one untapped copy.</li>
              <li><strong className="text-app-ink">End turn:</strong> Tap <strong className="text-app-ink">End turn</strong> to untap all tokens, clear summoning sickness, and remove temporary buffs marked <em>Until end of turn</em>.</li>
            </ul>
          </section>

          <div className="wubrg-divider" />

          {/* SECTION 5: BOARD VIEW & POPUP CONTROLS */}
          <section data-guide-section="board" className="space-y-3">
            <h3 className="font-display text-sm font-bold tracking-wider uppercase text-[#F4DFA6] flex items-center gap-2">
              <Grid2x2 size={14} />
              5. Board View and Direct Controls
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <figure className="p-2.5 rounded-xl mtg-well flex flex-col items-center gap-2">
                <img
                  src={boardShot}
                  alt="Opponent-facing Board View grid"
                  loading="lazy"
                  className="w-full max-w-[210px] rounded-xl border border-[#D4AF66]/25 shadow-lg"
                />
                <figcaption className="font-rules italic text-xs text-app-muted text-center">
                  Ability-sorted Board View with badges under the title and P/T in the bottom-right.
                </figcaption>
              </figure>

              <figure className="p-2.5 rounded-xl mtg-well flex flex-col items-center gap-2">
                <img
                  src={previewControlsShot}
                  alt="Board View card preview with left controls and right modifiers"
                  loading="lazy"
                  className="w-full max-w-[210px] rounded-xl border border-[#D4AF66]/25 shadow-lg"
                />
                <figcaption className="font-rules italic text-xs text-app-muted text-center">
                  Tap any tile in Board View to open left-side Controls and right-side Modifiers.
                </figcaption>
              </figure>
            </div>

            <ul className="list-disc list-inside space-y-1.5 text-xs text-app-muted">
              <li><strong className="text-app-ink">Switch views:</strong> Tap <strong className="text-app-ink">Board</strong> in the Field header to show a 2-per-row artwork grid of every active token (expanding up to 6 columns on foldables and tablets).</li>
              <li><strong className="text-app-ink">Automatic ability sorting:</strong> Tokens group by combat priority (<em>Flying</em>, <em>Haste</em>, <em>Vigilance</em>, <em>Lifelink</em>, <em>Deathtouch</em>, <em>Trample</em>, and more), followed by artifacts.</li>
              <li><strong className="text-app-ink">Flip 180°, Clear, and End turn:</strong> Tap <strong className="text-app-ink">Flip</strong> to rotate the grid for opponents while all header buttons stay upright. Use <strong className="text-app-ink">Clear</strong> and <strong className="text-app-ink">End turn</strong> directly from the Board View header.</li>
              <li><strong className="text-app-ink">Manage tokens directly from Board View:</strong> Tap any token tile to open three matching panels: always-visible <strong className="text-app-ink">Controls</strong> on the left (<strong className="text-app-ink">Ready</strong>, <strong className="text-app-ink">Attack</strong>, <strong className="text-app-ink">Tapped</strong>, <strong className="text-app-ink">Attack all</strong>, or <strong className="text-app-ink">Sacrifice</strong>), the full Scryfall card in the center, and active <strong className="text-app-ink">Modifiers</strong> on the right.</li>
            </ul>
          </section>

          <div className="wubrg-divider" />

          {/* SECTION 6: MODIFIERS */}
          <section data-guide-section="modifiers" className="space-y-3">
            <h3 className="font-display text-sm font-bold tracking-wider uppercase text-[#F4DFA6] flex items-center gap-2">
              <Sparkles size={14} />
              6. Board Modifiers
            </h3>

            <figure className="p-2.5 rounded-xl mtg-well flex flex-col items-center gap-2">
              <img
                src={modifiersShot}
                alt="Board Modifiers modal controls"
                loading="lazy"
                className="w-full max-w-[240px] rounded-xl border border-[#D4AF66]/25 shadow-lg"
              />
              <figcaption className="font-rules italic text-xs text-app-muted text-center">
                Token multipliers, global creature anthems, granted keywords, and summoning sickness.
              </figcaption>
            </figure>

            <ul className="list-disc list-inside space-y-1.5 text-xs text-app-muted">
              <li><strong className="text-app-ink">Token Multiplier:</strong> Select <strong className="text-app-ink">×1</strong>, <strong className="text-app-ink">×2</strong>, <strong className="text-app-ink">×3</strong>, or <strong className="text-app-ink">×4</strong> for effects such as <em>Doubling Season</em>, <em>Mondrak</em>, or <em>Ojer Taq</em>. Every tap of <strong className="text-app-ink">+</strong> adds that amount.</li>
              <li><strong className="text-app-ink">Creature Anthem &amp; Buffs:</strong> Adjust global <strong className="text-app-ink">Power</strong> and <strong className="text-app-ink">Toughness</strong> or tap a preset (<strong className="text-app-ink">+1/+1</strong>, <strong className="text-app-ink">+2/+2</strong>, <strong className="text-app-ink">+3/+3</strong>). All creature P/T values and total combat damage update immediately.</li>
              <li><strong className="text-app-ink">Grant Keywords:</strong> Tap keywords such as <em>Trample</em>, <em>Haste</em>, or <em>Vigilance</em> to apply them across all creature tokens.</li>
              <li><strong className="text-app-ink">Until End of Turn:</strong> Turn on automatic clearing so temporary pumps (such as <em>Craterhoof Behemoth</em>) reset when you tap <strong className="text-app-ink">End turn</strong>.</li>
              <li><strong className="text-app-ink">Summoning Sickness:</strong> Turn on optional tracking so newly created non-Haste creatures cannot attack until the next turn (but can still tap for <em>Baylen</em> or <em>Convoke</em>).</li>
            </ul>
          </section>

          <div className="wubrg-divider" />

          {/* SECTION 7: SET ART, SCREEN TIMER, LAYOUTS & ICON LEGEND */}
          <section data-guide-section="tools" className="space-y-3 pb-2">
            <h3 className="font-display text-sm font-bold tracking-wider uppercase text-[#F4DFA6] flex items-center gap-2">
              <Settings size={14} />
              7. Custom Art, Screen Timer, and Icon Legend
            </h3>

            <ul className="list-disc list-inside space-y-1.5 text-xs text-app-muted">
              <li><strong className="text-app-ink">Custom Set Art:</strong> Tap the gear icon on any deck card in Deck List. Select any token to browse and pick any Scryfall printing. Your active battlefield counts stay intact.</li>
              <li><strong className="text-app-ink">Screen Timer:</strong> Tap the sun/moon icon in the Deck List header (or inside Modifiers). Select <strong className="text-app-ink">Off</strong>, <strong className="text-app-ink">15m</strong>, <strong className="text-app-ink">30m</strong>, <strong className="text-app-ink">60m</strong>, or <strong className="text-app-ink">Always</strong> to keep the screen awake during games. Timed modes reset automatically when you tap the screen.</li>
              <li><strong className="text-app-ink">Landscape, Foldables, and Tablets:</strong> Rotate your device or unfold a foldable screen at any time. Lists expand cleanly to 2–4 columns and Board View expands up to 6 columns while keeping your current tab locked in place.</li>
            </ul>

            {/* Quick icon legend */}
            <div className="p-3.5 rounded-xl mtg-well space-y-2">
              <div className="font-display text-xs font-bold uppercase tracking-wider text-[#E6CFA0]">
                Control Icon Legend
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs text-app-muted">
                <div className="flex items-center gap-2">
                  <Swords size={13} className="text-[#FFD2CE] flex-shrink-0" />
                  <span>Attacking creatures</span>
                </div>
                <div className="flex items-center gap-2">
                  <RotateCw size={13} className="text-[#A8CDF0] flex-shrink-0" />
                  <span>Tapped for abilities</span>
                </div>
                <div className="flex items-center gap-2">
                  <Skull size={13} className="text-[#FFD2CE] flex-shrink-0" />
                  <span>Remove dead attacker</span>
                </div>
                <div className="flex items-center gap-2">
                  <Flame size={13} className="text-[#F4DFA6] flex-shrink-0" />
                  <span>Sacrifice consumable</span>
                </div>
                <div className="flex items-center gap-2">
                  <Moon size={13} className="text-[#D4AF66] flex-shrink-0" />
                  <span>Summoning sick</span>
                </div>
                <div className="flex items-center gap-2">
                  <FlipVertical2 size={13} className="text-[#D4AF66] flex-shrink-0" />
                  <span>Flip Board View 180°</span>
                </div>
                <div className="flex items-center gap-2">
                  <Sun size={13} className="text-[#F4DFA6] flex-shrink-0" />
                  <span>Screen awake timer</span>
                </div>
                <div className="flex items-center gap-2">
                  <Settings size={13} className="text-[#D4AF66] flex-shrink-0" />
                  <span>Custom token set art</span>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
