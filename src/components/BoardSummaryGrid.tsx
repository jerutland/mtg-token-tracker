import { Swords, RotateCw, Sparkles, Moon } from 'lucide-react';
import { TokenDefinition, TokenState, BoardModifiers, DEFAULT_BOARD_MODIFIERS } from '../types';
import { getManaIdentityBackground } from './ManaPips';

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
    <div
      className={`grid ${
        isCompact
          ? 'grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2'
          : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2.5'
      }`}
    >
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

        const badgeSizeClass = isCompact
          ? 'h-[22px] px-1 rounded-md text-[10px] font-extrabold tabular-nums inline-flex items-center justify-center gap-0.5 leading-none shadow-lg border backdrop-blur-md whitespace-nowrap'
          : 'h-7 px-2 rounded-lg text-xs font-extrabold tabular-nums inline-flex items-center justify-center gap-1 leading-none shadow-lg border backdrop-blur-md whitespace-nowrap';

        return (
          <button
            key={token.scryfallId}
            type="button"
            onClick={() => onPreview(token)}
            className={`group relative rounded-xl overflow-hidden text-left transition-all active:scale-[0.97] border ${
              isCompact ? 'aspect-[4/5] sm:aspect-square' : 'aspect-square'
            } ${
              isAttacking
                ? 'border-[#C83E37] shadow-combat'
                : isTapped
                ? 'border-[#4B83B8]/80 shadow-aether'
                : 'border-[#D4AF66]/35 shadow-card'
            }`}
            style={
              !isAttacking && !isTapped
                ? { borderColor: `${accentColor}88` }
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
                className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#231D17] to-[#0D0B09]"
                style={{
                  backgroundImage: `radial-gradient(circle at 50% 45%, ${accentColor}28, #0D0B09 75%)`,
                }}
              >
                <Sparkles size={isCompact ? 26 : 36} className="text-[#D4AF66]/25" />
              </div>
            )}

            {/* Top & bottom readability scrims leaving the central artwork clear */}
            <div className="absolute inset-0 bg-gradient-to-b from-[#0D0B09]/80 via-transparent to-[#0D0B09]/85" />

            {/* TOP STACK: Carved MTG title banner flush to top + status badges directly beneath it */}
            <div className="absolute inset-x-0 top-0 z-10 flex flex-col">
              <div
                className={`bg-[#120E0B]/80 backdrop-blur-md border-b border-[#D4AF66]/25 shadow-lg ${
                  isCompact ? 'px-1.5 py-1' : 'px-3 py-2'
                }`}
              >
                <p
                  className={`font-display font-bold text-[#F6EEDD] leading-tight truncate tracking-wide ${
                    isCompact ? 'text-[11px]' : 'text-[16px]'
                  }`}
                >
                  {token.name}
                </p>
                {displayKeywords.length > 0 && (
                  <p
                    className={`font-rules italic text-[#E6CFA0] font-medium truncate mt-0.5 leading-tight ${
                      isCompact ? 'text-[10px]' : 'text-[13px]'
                    }`}
                  >
                    {displayKeywords.join(' · ')}
                  </p>
                )}
              </div>

              {/* Status row directly under the token name header: Count, Attacking, Tapped (+ Sick) */}
              <div
                className={`flex flex-wrap items-center ${
                  isCompact ? 'px-1.5 pt-1 gap-[3px]' : 'px-2.5 pt-1.5 gap-1.5'
                }`}
              >
                <span
                  className={`${badgeSizeClass} ${
                    isAttacking
                      ? 'bg-[#2B100E]/92 border-[#C83E37]/80 text-[#FFD8D4]'
                      : 'bg-[#14100C]/90 border-[#D4AF66]/75 text-[#F7E5B4]'
                  }`}
                >
                  ×{total}
                </span>

                {isAttacking && (
                  <span
                    className={`${badgeSizeClass} bg-[#C83E37]/95 border-[#F4ABA6]/45 text-white`}
                  >
                    <Swords size={isCompact ? 10 : 12} />
                    {state.engagedCount}
                  </span>
                )}

                {isTapped && (
                  <span
                    className={`${badgeSizeClass} bg-[#4B83B8]/95 border-[#A8CDF0]/45 text-white`}
                  >
                    <RotateCw size={isCompact ? 10 : 12} />
                    {tapped}
                  </span>
                )}

                {allSick && (
                  <span
                    title="Summoning sick"
                    className={`${badgeSizeClass} bg-[#221C17]/92 border-[#D4AF66]/25 text-[#B5A896]`}
                  >
                    <Moon size={isCompact ? 10 : 12} />
                  </span>
                )}
              </div>
            </div>

            {/* BOTTOM-RIGHT: Carved MTG Power / Toughness box */}
            {ptDisplay && (
              <span
                className={`absolute z-10 ${
                  isCompact ? 'right-1.5 bottom-2' : 'right-2.5 bottom-2.5'
                } ${badgeSizeClass} ${
                  isBuffed
                    ? 'mtg-pt-box-buffed text-[#F7E5B4]'
                    : 'mtg-pt-box text-[#F6EEDD]'
                }`}
              >
                {ptDisplay}
              </span>
            )}

            {/* Subtle full-identity color gradient bottom accent bar */}
            <div
              className="absolute inset-x-0 bottom-0 h-[3px] z-20"
              style={{
                background: isAttacking
                  ? '#C83E37'
                  : getManaIdentityBackground(token.colors, 'horizontal'),
              }}
            />
          </button>
        );
      })}
    </div>
  );
}
