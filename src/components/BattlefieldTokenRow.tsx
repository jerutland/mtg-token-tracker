import { Swords, RotateCw, Flame, Skull, Plus, Minus, Moon } from 'lucide-react';
import { TokenDefinition } from '../types';
import { ManaPips } from './ManaPips';

interface BattlefieldTokenRowProps {
  token: TokenDefinition;
  activeCount: number;
  engagedCount: number;
  tappedCount?: number;
  sickCount?: number;
  powerMod?: number;
  toughnessMod?: number;
  tokenMultiplier?: 1 | 2 | 3 | 4;
  onActivate: () => void;
  onDeactivate: () => void;
  onAttack: () => void;
  onAttackAll: () => void;
  onUnengage: () => void;
  onKillEngaged: () => void;
  onTap: () => void;
  onTapAll: () => void;
  onUntap: () => void;
  onSacrifice: () => void;
  onPreview?: () => void;
}

function formatStat(base: string, mod: number): string {
  if (mod === 0) return base;
  const num = Number(base);
  if (Number.isFinite(num)) return String(Math.max(0, num + mod));
  return `${base}${mod > 0 ? `+${mod}` : mod}`;
}

/**
 * Carved MTG card-frame Battlefield row:
 * - Single-column default when nothing is attacking or tapped
 * - Universal Tap across all token types (Baylen, Convoke, Improvise, Jaheira, Urza, Earthcraft)
 * - Attacking (crimson wax) and Tapped (aether blue) cleanly separated
 */
export function BattlefieldTokenRow({
  token,
  activeCount,
  engagedCount,
  tappedCount = 0,
  sickCount = 0,
  powerMod = 0,
  toughnessMod = 0,
  tokenMultiplier = 1,
  onActivate,
  onDeactivate,
  onAttack,
  onAttackAll,
  onUnengage,
  onKillEngaged,
  onTap,
  onTapAll,
  onUntap,
  onSacrifice,
  onPreview,
}: BattlefieldTokenRowProps) {
  const isCreature = token.behavior === 'creature';
  const isTappable = token.behavior === 'tappable';
  const isConsumable = token.behavior === 'consumable';

  const untappedTotal = activeCount + sickCount;
  const totalCount = untappedTotal + engagedCount + tappedCount;
  const isAttacking = isCreature && engagedCount > 0;
  const isTapped = tappedCount > 0;
  const isSplit = isAttacking || isTapped;

  const accentColor = token.accentHex || '#8E9BA6';
  const isBuffed = isCreature && (powerMod !== 0 || toughnessMod !== 0);

  const ptDisplay =
    token.power && token.toughness
      ? `${formatStat(token.power, isCreature ? powerMod : 0)}/${formatStat(
          token.toughness,
          isCreature ? toughnessMod : 0
        )}`
      : null;

  // SINGLE-COLUMN DEFAULT
  if (!isSplit) {
    return (
      <div
        className="rounded-xl mtg-panel border border-[#D4AF66]/[0.16] overflow-hidden transition-all"
        style={{ borderLeftWidth: '3px', borderLeftColor: accentColor }}
      >
        <div className="p-3 flex items-center gap-3">
          <button
            type="button"
            onClick={onPreview}
            className="w-12 h-12 rounded-lg overflow-hidden bg-[#100D0A] border border-[#D4AF66]/25 flex-shrink-0 active:scale-95 transition-transform shadow-md"
            aria-label={`Preview ${token.name}`}
          >
            {token.artUri ? (
              <img src={token.artUri} alt={token.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center font-display text-app-brass/60 text-sm font-bold">
                {token.name?.charAt(0) || '?'}
              </div>
            )}
          </button>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <ManaPips colors={token.colors} />
              <h3 className="font-display font-semibold text-[14px] text-app-ink truncate tracking-wide">
                {token.name}
              </h3>
              {ptDisplay && (
                <span
                  className={`px-1.5 py-0.5 rounded text-[11px] font-bold tabular-nums flex-shrink-0 ${
                    isBuffed ? 'mtg-pt-box-buffed text-[#F7E5B4]' : 'mtg-pt-box text-app-ink'
                  }`}
                >
                  {ptDisplay}
                </span>
              )}
            </div>
            {sickCount > 0 ? (
              <p className="text-xs text-[#B5A896] flex items-center gap-1 mt-0.5 tabular-nums">
                <Moon size={11} className="flex-shrink-0 text-app-brass/80" />
                {activeCount > 0
                  ? `${activeCount} ready · ${sickCount} summoning sick`
                  : `${sickCount} summoning sick`}
              </p>
            ) : (
              <p className="font-rules italic text-[13px] text-app-muted truncate mt-0.5 leading-tight">
                {token.oracleText || token.typeLine}
              </p>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              type="button"
              onClick={onDeactivate}
              disabled={totalCount === 0}
              aria-label={`Remove one ${token.name}`}
              className="w-10 h-10 rounded-lg flex items-center justify-center bg-app-elevated border border-[#D4AF66]/15 text-app-ink hover:border-[#D4AF66]/35 active:scale-95 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <Minus size={16} />
            </button>
            <div className="w-9 text-center font-bold text-lg text-[#F4DFA6] tabular-nums">
              {totalCount}
            </div>
            <button
              type="button"
              onClick={onActivate}
              aria-label={`Add ${tokenMultiplier} ${token.name}`}
              className={`w-10 h-10 rounded-lg flex items-center justify-center border active:scale-95 transition-all ${
                tokenMultiplier > 1
                  ? 'bg-[#D4AF66]/25 border-[#D4AF66]/55 text-[#F7E5B4] font-bold text-xs tabular-nums'
                  : 'bg-app-elevated border-[#D4AF66]/15 text-app-ink hover:border-[#D4AF66]/35'
              }`}
            >
              {tokenMultiplier > 1 ? `+${tokenMultiplier}` : <Plus size={16} />}
            </button>
          </div>
        </div>

        {/* Single-column action strip */}
        {untappedTotal > 0 && (
          <div className="px-3 pb-3 pt-0.5 flex items-center gap-1.5">
            {isCreature && activeCount > 0 && (
              <>
                <button
                  type="button"
                  onClick={onAttack}
                  className="flex-1 h-9 rounded-lg flex items-center justify-center gap-1.5 text-xs font-semibold bg-[#C83E37]/18 border border-[#C83E37]/40 text-[#F4ABA6] hover:bg-[#C83E37]/28 active:scale-[0.98] transition-all"
                >
                  <Swords size={14} />
                  Add attackers
                </button>
                {activeCount > 1 && (
                  <button
                    type="button"
                    onClick={onAttackAll}
                    className="h-9 px-2.5 rounded-lg text-xs font-semibold bg-app-elevated border border-[#D4AF66]/15 text-app-muted hover:text-app-ink active:scale-[0.98] transition-all tabular-nums"
                  >
                    All ({activeCount})
                  </button>
                )}
                <button
                  type="button"
                  onClick={onTap}
                  title="Tap for ability (Baylen, Convoke, Earthcraft, Crew...)"
                  className="h-9 px-2.5 rounded-lg flex items-center justify-center gap-1 text-xs font-semibold bg-[#4B83B8]/18 border border-[#4B83B8]/40 text-[#A8CDF0] hover:bg-[#4B83B8]/28 active:scale-[0.98] transition-all flex-shrink-0"
                >
                  <RotateCw size={13} />
                  Tap
                </button>
                {sickCount > 0 && (
                  <span
                    title={`${sickCount} summoning sick (can still be tapped for Baylen/Convoke)`}
                    className="h-9 px-2 rounded-lg inline-flex items-center gap-1 text-xs font-semibold bg-[#221C17] border border-[#D4AF66]/18 text-[#B5A896] tabular-nums flex-shrink-0"
                  >
                    <Moon size={12} />
                    {sickCount}
                  </span>
                )}
              </>
            )}

            {isCreature && activeCount === 0 && sickCount > 0 && (
              <>
                <div className="flex-1 h-9 px-2.5 rounded-lg flex items-center justify-center gap-1.5 text-xs font-medium bg-[#1C1713] border border-[#D4AF66]/12 text-[#B5A896] tabular-nums truncate">
                  <Moon size={13} className="flex-shrink-0 text-app-brass/75" />
                  <span className="truncate">{sickCount} summoning sick</span>
                </div>
                <button
                  type="button"
                  onClick={onTap}
                  title="Tap summoning-sick token for ability (Baylen, Convoke, Earthcraft, Crew...)"
                  className="h-9 px-3 rounded-lg flex items-center justify-center gap-1.5 text-xs font-semibold bg-[#4B83B8]/18 border border-[#4B83B8]/40 text-[#A8CDF0] hover:bg-[#4B83B8]/28 active:scale-[0.98] transition-all flex-shrink-0"
                >
                  <RotateCw size={13} />
                  Tap
                </button>
              </>
            )}

            {isTappable && (
              <>
                <button
                  type="button"
                  onClick={onTap}
                  className="flex-1 h-9 rounded-lg flex items-center justify-center gap-1.5 text-xs font-semibold bg-[#4B83B8]/18 border border-[#4B83B8]/40 text-[#A8CDF0] hover:bg-[#4B83B8]/28 active:scale-[0.98] transition-all"
                >
                  <RotateCw size={14} />
                  Tap
                </button>
                {activeCount > 1 && (
                  <button
                    type="button"
                    onClick={onTapAll}
                    className="h-9 px-3 rounded-lg text-xs font-semibold bg-app-elevated border border-[#D4AF66]/15 text-app-muted hover:text-app-ink active:scale-[0.98] transition-all"
                  >
                    Tap all
                  </button>
                )}
              </>
            )}

            {isConsumable && (
              <>
                <button
                  type="button"
                  onClick={onSacrifice}
                  className="flex-1 h-9 rounded-lg flex items-center justify-center gap-1.5 text-xs font-semibold bg-[#D4AF66]/16 border border-[#D4AF66]/38 text-[#F4DFA6] hover:bg-[#D4AF66]/26 active:scale-[0.98] transition-all"
                >
                  <Flame size={14} />
                  Sacrifice
                </button>
                <button
                  type="button"
                  onClick={onTap}
                  title="Tap without sacrificing (Baylen, Jaheira, Urza, Improvise...)"
                  className="h-9 px-3 rounded-lg flex items-center justify-center gap-1.5 text-xs font-semibold bg-[#4B83B8]/18 border border-[#4B83B8]/40 text-[#A8CDF0] hover:bg-[#4B83B8]/28 active:scale-[0.98] transition-all flex-shrink-0"
                >
                  <RotateCw size={13} />
                  Tap
                </button>
              </>
            )}
          </div>
        )}
      </div>
    );
  }

  // EXPANDED SPLIT LAYOUT
  return (
    <div
      className={`rounded-xl mtg-panel border overflow-hidden transition-all ${
        isAttacking
          ? 'border-[#C83E37]/50 shadow-combat'
          : 'border-[#4B83B8]/50 shadow-aether'
      }`}
      style={{ borderLeftWidth: '3px', borderLeftColor: accentColor }}
    >
      <div className="px-3 py-2.5 flex items-center gap-2.5 border-b border-[#D4AF66]/[0.12] bg-[#1D1712]/80">
        <button
          type="button"
          onClick={onPreview}
          className="w-9 h-9 rounded-md overflow-hidden bg-[#100D0A] border border-[#D4AF66]/25 flex-shrink-0 active:scale-95 transition-transform"
          aria-label={`Preview ${token.name}`}
        >
          {token.artUri ? (
            <img src={token.artUri} alt={token.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center font-display text-app-brass/60 text-xs font-bold">
              {token.name?.charAt(0) || '?'}
            </div>
          )}
        </button>

        <div className="flex-1 min-w-0 flex items-center gap-1.5">
          <ManaPips colors={token.colors} />
          <h3 className="font-display font-semibold text-sm text-app-ink truncate tracking-wide">
            {token.name}
          </h3>
          {ptDisplay && (
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-bold tabular-nums flex-shrink-0 ${
                isBuffed ? 'mtg-pt-box-buffed text-[#F7E5B4]' : 'mtg-pt-box text-app-ink'
              }`}
            >
              {ptDisplay}
            </span>
          )}
        </div>

        <span className="text-xs text-app-muted tabular-nums flex-shrink-0">
          {totalCount} total
        </span>
      </div>

      <div className="grid grid-cols-2 divide-x divide-[#D4AF66]/[0.12]">
        {/* Left: Ready / Untapped */}
        <div className="p-3 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-xs font-medium text-app-muted">
                {isCreature ? 'Ready' : 'Untapped'}
              </span>
              {isCreature && sickCount > 0 && (
                <span
                  title={`${sickCount} summoning sick`}
                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#221C17] border border-[#D4AF66]/18 text-[10px] font-semibold text-[#B5A896] tabular-nums"
                >
                  <Moon size={10} />
                  {sickCount}
                </span>
              )}
            </div>
            <span className="text-xl font-bold text-app-ink tabular-nums">
              {isCreature ? activeCount : untappedTotal}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onDeactivate}
              disabled={untappedTotal === 0}
              aria-label={`Decrease untapped ${token.name}`}
              className="flex-1 h-9 rounded-lg flex items-center justify-center bg-app-elevated border border-[#D4AF66]/15 text-app-ink hover:border-[#D4AF66]/35 active:scale-95 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <Minus size={15} />
            </button>
            <button
              type="button"
              onClick={onActivate}
              aria-label={`Add ${tokenMultiplier} ${token.name}`}
              className={`flex-1 h-9 rounded-lg flex items-center justify-center border active:scale-95 transition-all ${
                tokenMultiplier > 1
                  ? 'bg-[#D4AF66]/25 border-[#D4AF66]/55 text-[#F7E5B4] font-bold text-xs tabular-nums'
                  : 'bg-app-elevated border-[#D4AF66]/15 text-app-ink hover:border-[#D4AF66]/35'
              }`}
            >
              {tokenMultiplier > 1 ? `+${tokenMultiplier}` : <Plus size={15} />}
            </button>
          </div>
        </div>

        {/* Right: Attacking OR Tapped */}
        {isAttacking ? (
          <div className="p-3 flex flex-col justify-between gap-2.5 bg-[#C83E37]/[0.11]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold flex items-center gap-1 text-[#F4ABA6]">
                <Swords size={12} />
                Attacking
              </span>
              <span className="text-xl font-bold tabular-nums text-[#FFD2CE]">
                {engagedCount}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onUnengage}
                title="Pull back to ready"
                aria-label={`Pull one ${token.name} out of combat`}
                className="flex-1 h-9 rounded-lg flex items-center justify-center bg-black/30 border border-white/[0.12] text-app-ink hover:bg-black/45 active:scale-95 transition-all"
              >
                <Minus size={15} />
              </button>
              <button
                type="button"
                onClick={onAttack}
                disabled={activeCount === 0}
                title="Add another attacker"
                aria-label={`Add another attacking ${token.name}`}
                className="flex-1 h-9 rounded-lg flex items-center justify-center border bg-[#C83E37]/28 border-[#C83E37]/50 text-[#FFD2CE] hover:bg-[#C83E37]/40 active:scale-95 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <Plus size={15} />
              </button>
              <button
                type="button"
                onClick={onKillEngaged}
                title="Remove dead attacker"
                aria-label={`Remove dead attacking ${token.name}`}
                className="w-9 h-9 rounded-lg flex items-center justify-center bg-black/35 border border-white/[0.1] text-app-muted hover:text-[#FFD2CE] hover:border-[#C83E37]/50 active:scale-95 transition-all flex-shrink-0"
              >
                <Skull size={14} />
              </button>
            </div>
          </div>
        ) : (
          <div className="p-3 flex flex-col justify-between gap-2.5 bg-[#4B83B8]/[0.11]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold flex items-center gap-1 text-[#A8CDF0]">
                <RotateCw size={12} />
                Tapped
              </span>
              <span className="text-xl font-bold tabular-nums text-[#CDE3F8]">
                {tappedCount}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onUntap}
                title="Untap one"
                aria-label={`Untap one ${token.name}`}
                className="flex-1 h-9 rounded-lg flex items-center justify-center bg-black/30 border border-white/[0.12] text-app-ink hover:bg-black/45 active:scale-95 transition-all"
              >
                <Minus size={15} />
              </button>
              <button
                type="button"
                onClick={onTap}
                disabled={untappedTotal === 0}
                title="Tap another"
                aria-label={`Tap another ${token.name}`}
                className="flex-1 h-9 rounded-lg flex items-center justify-center border bg-[#4B83B8]/28 border-[#4B83B8]/50 text-[#CDE3F8] hover:bg-[#4B83B8]/40 active:scale-95 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <Plus size={15} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Combined-state secondary bars */}
      {isAttacking && isTapped && (
        <div className="px-3 py-2.5 border-t border-[#D4AF66]/[0.12] bg-[#4B83B8]/[0.1] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[#A8CDF0] flex items-center gap-1">
              <RotateCw size={12} />
              Tapped
            </span>
            <span className="text-lg font-bold tabular-nums text-[#CDE3F8]">
              {tappedCount}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onUntap}
              aria-label={`Untap one ${token.name}`}
              className="w-10 h-9 rounded-lg flex items-center justify-center bg-black/30 border border-white/[0.12] text-app-ink hover:bg-black/45 active:scale-95 transition-all"
            >
              <Minus size={15} />
            </button>
            <button
              type="button"
              onClick={onTap}
              disabled={untappedTotal === 0}
              aria-label={`Tap another ${token.name}`}
              className="w-10 h-9 rounded-lg flex items-center justify-center bg-[#4B83B8]/28 border border-[#4B83B8]/50 text-[#CDE3F8] hover:bg-[#4B83B8]/40 active:scale-95 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <Plus size={15} />
            </button>
          </div>
        </div>
      )}

      {isAttacking && !isTapped && untappedTotal > 0 && (
        <div className="px-3 py-2 border-t border-[#D4AF66]/[0.1] flex items-center justify-end">
          <button
            type="button"
            onClick={onTap}
            className="h-8 px-3 rounded-lg flex items-center gap-1.5 text-xs font-semibold bg-[#4B83B8]/18 border border-[#4B83B8]/40 text-[#A8CDF0] hover:bg-[#4B83B8]/28 active:scale-95 transition-all"
          >
            <RotateCw size={12} />
            Tap ({untappedTotal} available)
          </button>
        </div>
      )}

      {!isAttacking && isTapped && isCreature && activeCount > 0 && (
        <div className="px-3 py-2 border-t border-[#D4AF66]/[0.1] flex items-center justify-end">
          <button
            type="button"
            onClick={onAttack}
            className="h-8 px-3 rounded-lg flex items-center gap-1.5 text-xs font-semibold bg-[#C83E37]/18 border border-[#C83E37]/40 text-[#F4ABA6] hover:bg-[#C83E37]/28 active:scale-95 transition-all"
          >
            <Swords size={12} />
            Add attackers ({activeCount} ready)
          </button>
        </div>
      )}

      {!isAttacking && isTapped && isConsumable && activeCount > 0 && (
        <div className="px-3 py-2 border-t border-[#D4AF66]/[0.1] flex items-center justify-end">
          <button
            type="button"
            onClick={onSacrifice}
            className="h-8 px-3 rounded-lg flex items-center gap-1.5 text-xs font-semibold bg-[#D4AF66]/16 border border-[#D4AF66]/38 text-[#F4DFA6] hover:bg-[#D4AF66]/26 active:scale-95 transition-all"
          >
            <Flame size={12} />
            Sacrifice untapped
          </button>
        </div>
      )}
    </div>
  );
}
