import { Swords, RotateCw, Sparkles, Moon } from 'lucide-react';
import { TokenDefinition, TokenState, BoardModifiers, DEFAULT_BOARD_MODIFIERS } from '../types';

export interface BoardSummaryEntry {
  token: TokenDefinition;
  state: TokenState;
}

interface BoardSummaryGridProps {
  entries: BoardSummaryEntry[];
  columns: 2 | 3;
  modifiers?: BoardModifiers;
  onPreview: (token: TokenDefinition) => void;
}

/**
 * Combat keywords ordered by tabletop tactical priority:
 * evasion first, then speed/combat modifiers, then defensive abilities.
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

function extractAllKeywords(oracleText: string, grantedKeywords: string[] = []): string[] {
  const matchedSet = new Set<string>();
  if (oracleText) {
    for (const { label, regex } of KEYWORD_REGEXES) {
      if (regex.test(oracleText)) {
        matchedSet.add(label);
      }
    }
  }
  for (const kw of grantedKeywords) {
    matchedSet.add(kw);
  }
  // Return in canonical tactical priority order
  return COMBAT_KEYWORDS.filter((kw) => matchedSet.has(kw));
}

function formatStat(base: string, mod: number): string {
  if (mod === 0) return base;
  const num = Number(base);
  if (Number.isFinite(num)) return String(Math.max(0, num + mod));
  return `${base}${mod > 0 ? `+${mod}` : mod}`;
}

interface ClassifiedEntry extends BoardSummaryEntry {
  keywords: string[];
  groupKey: string;
  groupOrder: number;
}

function classifyEntry(entry: BoardSummaryEntry, modifiers: BoardModifiers): ClassifiedEntry {
  const { token } = entry;
  const isCreature = token.behavior === 'creature';
  const keywords = extractAllKeywords(
    token.oracleText,
    isCreature ? modifiers.grantedKeywords : []
  );

  if (!isCreature) {
    const isArtifact = token.typeLine.toLowerCase().includes('artifact');
    return {
      ...entry,
      keywords,
      groupKey: isArtifact ? 'artifacts' : 'other',
      groupOrder: isArtifact ? 100 : 101,
    };
  }

  if (keywords.length > 0) {
    const primary = keywords[0];
    const primaryIdx = COMBAT_KEYWORDS.indexOf(primary as (typeof COMBAT_KEYWORDS)[number]);
    return {
      ...entry,
      keywords,
      groupKey: `kw:${primary.toLowerCase()}`,
      groupOrder: primaryIdx >= 0 ? primaryIdx : 50,
    };
  }

  if (token.oracleText && token.oracleText.trim().length > 0) {
    return {
      ...entry,
      keywords,
      groupKey: 'abilities',
      groupOrder: 80,
    };
  }

  return {
    ...entry,
    keywords,
    groupKey: 'vanilla',
    groupOrder: 90,
  };
}

function getSecondaryKeywordRank(keywords: string[]): number {
  if (keywords.length <= 1) return -1;
  const second = keywords[1];
  const idx = COMBAT_KEYWORDS.indexOf(second as (typeof COMBAT_KEYWORDS)[number]);
  return idx >= 0 ? idx : 99;
}

function sortEntriesByAbility(
  entries: BoardSummaryEntry[],
  modifiers: BoardModifiers
): ClassifiedEntry[] {
  const classified = entries.map((e) => classifyEntry(e, modifiers));

  classified.sort((a, b) => {
    if (a.groupOrder !== b.groupOrder) return a.groupOrder - b.groupOrder;

    const aMulti = a.keywords.length > 1 ? 1 : 0;
    const bMulti = b.keywords.length > 1 ? 1 : 0;
    if (aMulti !== bMulti) return aMulti - bMulti;

    if (aMulti === 1 && bMulti === 1) {
      const rankDiff = getSecondaryKeywordRank(a.keywords) - getSecondaryKeywordRank(b.keywords);
      if (rankDiff !== 0) return rankDiff;
      const comboDiff = a.keywords.join('|').localeCompare(b.keywords.join('|'));
      if (comboDiff !== 0) return comboDiff;
    }

    const powA = Number(a.token.power);
    const powB = Number(b.token.power);
    if (Number.isFinite(powA) && Number.isFinite(powB) && powA !== powB) {
      return powB - powA;
    }

    return a.token.name.localeCompare(b.token.name);
  });

  return classified;
}

/**
 * High-level "one box per token" visual avatar grid for Board View.
 * - Continuous compact grid sorted by combat ability (including granted anthem keywords)
 * - Dynamically displays buffed P/T when global creature modifiers are active
 */
export function BoardSummaryGrid({
  entries,
  columns,
  modifiers = DEFAULT_BOARD_MODIFIERS,
  onPreview,
}: BoardSummaryGridProps) {
  const isCompact = columns === 3;
  const sortedItems = sortEntriesByAbility(entries, modifiers);

  return (
    <div className={`grid gap-2.5 ${isCompact ? 'grid-cols-3' : 'grid-cols-2'}`}>
      {sortedItems.map(({ token, state, keywords }) => {
        const sick = state.sickCount || 0;
        const tapped = state.tappedCount || 0;
        const total = state.activeCount + state.engagedCount + tapped + sick;
        const isCreature = token.behavior === 'creature';
        const isAttacking = isCreature && state.engagedCount > 0;
        const isTapped = tapped > 0;
        const allSick =
          isCreature && sick > 0 && state.activeCount === 0 && state.engagedCount === 0 && tapped === 0;
        const accentColor = token.accentHex || '#7C98B3';
        const displayKeywords = keywords.slice(0, 3);
        const isBuffed = isCreature && (modifiers.powerMod !== 0 || modifiers.toughnessMod !== 0);

        const ptDisplay =
          token.power && token.toughness
            ? `${formatStat(token.power, isCreature ? modifiers.powerMod : 0)}/${formatStat(
                token.toughness,
                isCreature ? modifiers.toughnessMod : 0
              )}`
            : null;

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

              {/* Right group in the same bottom row: Engaged/Sick status + P/T */}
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
                    {tapped}
                  </span>
                )}

                {allSick && (
                  <span
                    title="Summoning sick"
                    className={`inline-flex items-center rounded-xl bg-[#181D29]/90 border border-white/15 text-[#9BA8BE] shadow-lg leading-none flex-shrink-0 ${
                      isCompact ? 'p-1' : 'p-1.5'
                    }`}
                  >
                    <Moon size={isCompact ? 11 : 14} />
                  </span>
                )}

                {ptDisplay && (
                  <span
                    className={`rounded-xl font-extrabold tabular-nums leading-none shadow-lg flex-shrink-0 border ${
                      isCompact ? 'px-1.5 py-1 text-xs' : 'px-2.5 py-1.5 text-lg'
                    } ${
                      isBuffed
                        ? 'bg-[#261E0D]/90 border-[#C8A253]/75 text-[#F4DFA6]'
                        : 'bg-black/85 border-white/25 text-white'
                    }`}
                  >
                    {ptDisplay}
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
