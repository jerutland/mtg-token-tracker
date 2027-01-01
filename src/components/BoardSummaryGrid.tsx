import { Swords, RotateCw, Sparkles } from 'lucide-react';
import { TokenDefinition, TokenState } from '../types';

export interface BoardSummaryEntry {
  token: TokenDefinition;
  state: TokenState;
}

interface BoardSummaryGridProps {
  entries: BoardSummaryEntry[];
  columns: 2 | 3;
  onPreview: (token: TokenDefinition) => void;
}

/**
 * Combat keywords ordered by tabletop tactical priority:
 * evasion first (Flying, Menace, Trample), then combat/speed modifiers, then defensive abilities.
 */
const COMBAT_KEYWORDS = [
  'Flying',
  'Haste',
  'Vigilance',
  'Lifelink',
  'Deathtouch',
  'First strike',
  'Double strike',
  'Trample',
  'Menace',
  'Reach',
  'Defender',
  'Hexproof',
  'Indestructible',
] as const;

const KEYWORD_REGEXES = COMBAT_KEYWORDS.map((kw) => ({
  label: kw,
  regex: new RegExp(`\\b${kw.replace(/\s+/g, '\\s+')}\\b`, 'i'),
}));

function extractAllKeywords(oracleText: string): string[] {
  if (!oracleText) return [];
  const matched: string[] = [];
  for (const { label, regex } of KEYWORD_REGEXES) {
    if (regex.test(oracleText)) {
      matched.push(label);
    }
  }
  return matched;
}

interface ClassifiedEntry extends BoardSummaryEntry {
  keywords: string[];
  groupKey: string;
  groupLabel: string;
  groupOrder: number;
}

function classifyEntry(entry: BoardSummaryEntry): ClassifiedEntry {
  const { token } = entry;
  const keywords = extractAllKeywords(token.oracleText);
  const isCreature = token.behavior === 'creature';

  // Non-creature tokens (Treasure, Food, Clue, Powerstone, Roles, Auras) grouped at the bottom
  if (!isCreature) {
    const isArtifact = token.typeLine.toLowerCase().includes('artifact');
    return {
      ...entry,
      keywords,
      groupKey: isArtifact ? 'artifacts' : 'other',
      groupLabel: isArtifact ? 'Artifacts' : 'Other tokens',
      groupOrder: isArtifact ? 100 : 101,
    };
  }

  // Creatures with 1+ combat keywords: grouped by primary tactical keyword
  // (Multi-keyword creatures like "Flying · Vigilance" stay in their highest-priority group
  // and sort cleanly by their full keyword combination while displaying all keywords on the tile.)
  if (keywords.length > 0) {
    const primary = keywords[0];
    const primaryIdx = COMBAT_KEYWORDS.indexOf(primary as (typeof COMBAT_KEYWORDS)[number]);
    return {
      ...entry,
      keywords,
      groupKey: `kw:${primary.toLowerCase()}`,
      groupLabel: primary,
      groupOrder: primaryIdx >= 0 ? primaryIdx : 50,
    };
  }

  // Creatures with custom triggered/activated abilities (e.g. Pest, Mercenary, tap-ping Elemental)
  if (token.oracleText && token.oracleText.trim().length > 0) {
    return {
      ...entry,
      keywords,
      groupKey: 'abilities',
      groupLabel: 'Special abilities',
      groupOrder: 80,
    };
  }

  // Vanilla creatures (Soldier, Rabbit, Saproling, Goblin, etc.)
  return {
    ...entry,
    keywords,
    groupKey: 'vanilla',
    groupLabel: 'Creatures',
    groupOrder: 90,
  };
}

function getSecondaryKeywordRank(keywords: string[]): number {
  if (keywords.length <= 1) return -1;
  const second = keywords[1];
  const idx = COMBAT_KEYWORDS.indexOf(second as (typeof COMBAT_KEYWORDS)[number]);
  return idx >= 0 ? idx : 99;
}

function sortEntriesByAbility(entries: BoardSummaryEntry[]): ClassifiedEntry[] {
  const classified = entries.map(classifyEntry);

  classified.sort((a, b) => {
    // 1. Primary ability group order (Flying, Haste, Vigilance, Lifelink, ..., Special, Vanilla, Artifacts)
    if (a.groupOrder !== b.groupOrder) return a.groupOrder - b.groupOrder;

    // 2. Inside a keyword group, put single-keyword tokens first, then multi-keyword combos
    // ordered by their secondary keyword (so e.g. "Flying · Haste" sits right beside "Haste")
    const aMulti = a.keywords.length > 1 ? 1 : 0;
    const bMulti = b.keywords.length > 1 ? 1 : 0;
    if (aMulti !== bMulti) return aMulti - bMulti;

    if (aMulti === 1 && bMulti === 1) {
      const rankDiff = getSecondaryKeywordRank(a.keywords) - getSecondaryKeywordRank(b.keywords);
      if (rankDiff !== 0) return rankDiff;
      const comboDiff = a.keywords.join('|').localeCompare(b.keywords.join('|'));
      if (comboDiff !== 0) return comboDiff;
    }

    // 3. Higher power first for combat clarity
    const powA = Number(a.token.power);
    const powB = Number(b.token.power);
    if (Number.isFinite(powA) && Number.isFinite(powB) && powA !== powB) {
      return powB - powA;
    }

    // 4. Alphabetical by token name
    return a.token.name.localeCompare(b.token.name);
  });

  return classified;
}

/**
 * High-level "one box per token" visual avatar grid for Screen 4 (Board View).
 * - Continuous compact grid sorted by combat ability (Flying, Haste, Vigilance, Lifelink, ..., Vanilla, Artifacts)
 * - Multi-keyword creatures sort under their highest-priority tactical ability and next to secondary abilities,
 *   while displaying all keywords directly on each card's top frosted panel.
 */
export function BoardSummaryGrid({ entries, columns, onPreview }: BoardSummaryGridProps) {
  const isCompact = columns === 3;
  const sortedItems = sortEntriesByAbility(entries);

  return (
    <div className={`grid gap-2.5 ${isCompact ? 'grid-cols-3' : 'grid-cols-2'}`}>
      {sortedItems.map(({ token, state, keywords }) => {
        const total = state.activeCount + state.engagedCount;
        const isAttacking = token.behavior === 'creature' && state.engagedCount > 0;
        const isTapped = token.behavior === 'tappable' && state.engagedCount > 0;
        const accentColor = token.accentHex || '#7C98B3';
        const displayKeywords = keywords.slice(0, 3);

        return (
          <button
            key={token.scryfallId}
            type="button"
            onClick={() => onPreview(token)}
            className={`group relative rounded-2xl overflow-hidden text-left transition-all active:scale-[0.97] border ${
              isCompact ? 'aspect-[4/5]' : 'aspect-square'
            } ${
              isAttacking
                ? 'border-[#D94848] shadow-combat'
                : isTapped
                ? 'border-[#4A90E2]/70 shadow-card'
                : 'border-white/[0.12] shadow-card'
            }`}
            style={
              !isAttacking && !isTapped
                ? { borderColor: `${accentColor}70` }
                : undefined
            }
          >
            {/* Full-bleed Scryfall token artwork */}
            {token.artUri ? (
              <img
                src={token.artUri}
                alt={token.name}
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            ) : (
              <div
                className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#1B2230] to-[#0B0E14]"
                style={{
                  backgroundImage: `radial-gradient(circle at 50% 45%, ${accentColor}28, #0A0C10 75%)`,
                }}
              >
                <Sparkles size={isCompact ? 26 : 36} className="text-white/20" />
              </div>
            )}

            {/* Top & bottom readability scrims leaving the central artwork clear */}
            <div className="absolute inset-0 bg-gradient-to-b from-[#07090D]/80 via-transparent to-[#07090D]/90" />

            {/* TOP: Large prominent Token Name (+ all keywords) pinned flush to the very top */}
            <div
              className={`absolute inset-x-0 top-0 z-10 bg-[#0A0C10]/75 backdrop-blur-md border-b border-white/15 shadow-lg ${
                isCompact ? 'px-2 py-1' : 'px-3 py-2'
              }`}
            >
              <p
                className={`font-bold text-white leading-tight truncate ${
                  isCompact ? 'text-sm' : 'text-lg'
                }`}
              >
                {token.name}
              </p>
              {displayKeywords.length > 0 && (
                <p
                  className={`text-[#E6D5B8] font-medium truncate mt-0.5 leading-tight ${
                    isCompact ? 'text-[10px]' : 'text-xs'
                  }`}
                >
                  {displayKeywords.join(' · ')}
                </p>
              )}
            </div>

            {/* BOTTOM: All stats enlarged in ONE clean horizontal row */}
            <div
              className={`absolute inset-x-0 bottom-0 z-10 flex items-center justify-between flex-nowrap ${
                isCompact ? 'px-2 pb-2.5 gap-1' : 'px-3 pb-3 gap-1.5'
              }`}
            >
              {/* Enlarged total count badge */}
              <span
                className={`rounded-xl font-extrabold tabular-nums leading-none shadow-lg border backdrop-blur-md flex-shrink-0 ${
                  isCompact ? 'px-2 py-1 text-base' : 'px-2.5 py-1.5 text-2xl'
                } ${
                  isAttacking
                    ? 'bg-[#260D0F]/92 border-[#D94848]/75 text-[#FFD6D6]'
                    : 'bg-[#0A0C10]/88 border-[#C8A253]/70 text-[#F4DFA6]'
                }`}
              >
                ×{total}
              </span>

              {/* Right group in the same bottom row: Engaged status + P/T */}
              <div className={`flex items-center flex-nowrap ${isCompact ? 'gap-1' : 'gap-1.5'}`}>
                {isAttacking && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-xl bg-[#D94848] text-white font-extrabold shadow-lg tabular-nums leading-none flex-shrink-0 ${
                      isCompact ? 'px-1.5 py-1 text-xs' : 'px-2 py-1.5 text-base'
                    }`}
                  >
                    <Swords size={isCompact ? 11 : 14} />
                    {state.engagedCount}
                  </span>
                )}

                {isTapped && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-xl bg-[#4A90E2] text-white font-extrabold shadow-lg tabular-nums leading-none flex-shrink-0 ${
                      isCompact ? 'px-1.5 py-1 text-xs' : 'px-2 py-1.5 text-base'
                    }`}
                  >
                    <RotateCw size={isCompact ? 11 : 14} />
                    {state.engagedCount}
                  </span>
                )}

                {token.power && token.toughness && (
                  <span
                    className={`rounded-xl bg-black/85 border border-white/25 font-extrabold text-white tabular-nums leading-none shadow-lg flex-shrink-0 ${
                      isCompact ? 'px-1.5 py-1 text-xs' : 'px-2.5 py-1.5 text-lg'
                    }`}
                  >
                    {token.power}/{token.toughness}
                  </span>
                )}
              </div>
            </div>

            {/* Subtle color-identity bottom accent bar */}
            <div
              className="absolute inset-x-0 bottom-0 h-[3px] z-20"
              style={{ backgroundColor: isAttacking ? '#D94848' : accentColor }}
            />
          </button>
        );
      })}
    </div>
  );
}
