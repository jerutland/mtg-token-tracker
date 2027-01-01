import { Swords, RotateCw, Flame, Skull, Plus, Minus, Moon } from 'lucide-react';
import { TokenDefinition } from '../types';
import { getManaIdentityBackground } from './ManaPips';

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
 * - Compact single-column row when nothing is attacking or tapped
 * - Clean single-column multi-row stack (Ready, Attacking, Tapped) when engaged,
 *   with every [-  count  +] control aligned vertically on the right edge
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
  const isExpanded = isAttacking || isTapped;

  const identityBar = getManaIdentityBackground(token.colors, 'vertical');
  const isBuffed = isCreature && (powerMod !== 0 || toughnessMod !== 0);

  const ptDisplay =
    token.power && token.toughness
      ? `${formatStat(token.power, isCreature ? powerMod : 0)}/${formatStat(
          token.toughness,
          isCreature ? toughnessMod : 0
        )}`
      : null;

  // COMPACT IDLE STATE (nothing attacking and nothing tapped)
  if (!isExpanded) {
    return (
      <div className="relative rounded-xl mtg-panel border border-[#D4AF66]/[0.16] overflow-hidden transition-all">
        {/* Full-identity mana color gradient border */}
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-[4px] z-10 pointer-events-none"
          style={{ background: identityBar }}
        />

        <div className="py-3 pr-3 pl-3.5 flex items-center gap-3">
          <button
            type="button"
            onClick={onPreview}
            className="relative w-14 h-14 rounded-lg overflow-hidden bg-[#100D0A] border border-[#D4AF66]/25 flex-shrink-0 active:scale-95 transition-transform shadow-md"
            aria-label={`Preview ${token.name}`}
          >
            {token.artUri ? (
              <img src={token.artUri} alt={token.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center font-display text-app-brass/60 text-sm font-bold">
                {token.name?.charAt(0) || '?'}
              </div>
            )}
            {ptDisplay && (
              <span
                className={`absolute bottom-0.5 right-0.5 px-1.5 py-[1px] rounded text-[10px] font-extrabold leading-tight tabular-nums pointer-events-none ${
                  isBuffed ? 'mtg-pt-glass-buffed text-[#F7E5B4]' : 'mtg-pt-glass text-[#F6EEDD]'
                }`}
              >
                {ptDisplay}
              </span>
            )}
          </button>

          <div className="flex-1 min-w-0">
            <h3 className="font-display font-bold text-[17px] leading-snug text-[#F6EEDD] truncate tracking-wide">
              {token.name}
            </h3>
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
              className="w-10 h-10 rounded-lg flex items-center justify-center mtg-btn text-app-ink active:scale-95 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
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
              className={`w-10 h-10 rounded-lg flex items-center justify-center active:scale-95 transition-all ${
                tokenMultiplier > 1
                  ? 'mtg-btn-active font-bold text-xs tabular-nums'
                  : 'mtg-btn text-app-ink'
              }`}
            >
              {tokenMultiplier > 1 ? `+${tokenMultiplier}` : <Plus size={16} />}
            </button>
          </div>
        </div>

        {/* Action strip */}
        {untappedTotal > 0 && (
          <div className="pl-3.5 pr-3 pb-3 pt-0.5 flex items-center gap-1.5">
            {isCreature && activeCount > 0 && (
              <>
                <button
                  type="button"
                  onClick={onAttack}
                  className="flex-1 min-w-0 h-9 px-2 rounded-lg flex items-center justify-center gap-1.5 text-xs font-semibold whitespace-nowrap mtg-btn-combat active:scale-[0.98] transition-all"
                >
                  <Swords size={14} className="flex-shrink-0" />
                  <span className="truncate">Add attackers</span>
                </button>
                {activeCount > 1 && (
                  <button
                    type="button"
                    onClick={onAttackAll}
                    className="h-9 px-2.5 rounded-lg text-xs font-semibold whitespace-nowrap mtg-btn text-app-muted hover:text-[#F4DFA6] active:scale-[0.98] transition-all tabular-nums flex-shrink-0"
                  >
                    All ({activeCount})
                  </button>
                )}
                <button
                  type="button"
                  onClick={onTap}
                  title="Tap for ability (Baylen, Convoke, Earthcraft, Crew...)"
                  className="h-9 px-2.5 rounded-lg flex items-center justify-center gap-1 text-xs font-semibold whitespace-nowrap mtg-btn-aether active:scale-[0.98] transition-all flex-shrink-0"
                >
                  <RotateCw size={13} />
                  Tap
                </button>
                {sickCount > 0 && (
                  <span
                    title={`${sickCount} summoning sick (can still be tapped for Baylen/Convoke)`}
                    className="h-9 px-2 rounded-lg inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap mtg-well text-[#B5A896] tabular-nums flex-shrink-0"
                  >
                    <Moon size={12} />
                    {sickCount}
                  </span>
                )}
              </>
            )}

            {isCreature && activeCount === 0 && sickCount > 0 && (
              <>
                <div className="flex-1 h-9 px-2.5 rounded-lg flex items-center justify-center gap-1.5 text-xs font-medium mtg-well text-[#B5A896] tabular-nums truncate">
                  <Moon size={13} className="flex-shrink-0 text-app-brass/75" />
                  <span className="truncate">{sickCount} summoning sick</span>
                </div>
                <button
                  type="button"
                  onClick={onTap}
                  title="Tap summoning-sick token for ability (Baylen, Convoke, Earthcraft, Crew...)"
                  className="h-9 px-3 rounded-lg flex items-center justify-center gap-1.5 text-xs font-semibold mtg-btn-aether active:scale-[0.98] transition-all flex-shrink-0"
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
                  className="flex-1 h-9 rounded-lg flex items-center justify-center gap-1.5 text-xs font-semibold mtg-btn-aether active:scale-[0.98] transition-all"
                >
                  <RotateCw size={14} />
                  Tap
                </button>
                {activeCount > 1 && (
                  <button
                    type="button"
                    onClick={onTapAll}
                    className="h-9 px-3 rounded-lg text-xs font-semibold mtg-btn text-app-muted hover:text-[#F4DFA6] active:scale-[0.98] transition-all"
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
                  className="flex-1 h-9 rounded-lg flex items-center justify-center gap-1.5 text-xs font-semibold mtg-btn-active active:scale-[0.98] transition-all"
                >
                  <Flame size={14} />
                  Sacrifice
                </button>
                <button
                  type="button"
                  onClick={onTap}
                  title="Tap without sacrificing (Baylen, Jaheira, Urza, Improvise...)"
                  className="h-9 px-3 rounded-lg flex items-center justify-center gap-1.5 text-xs font-semibold mtg-btn-aether active:scale-[0.98] transition-all flex-shrink-0"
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

  // SINGLE-COLUMN MULTI-ROW ENGAGED VIEW (all controls inline & right-aligned)
  return (
    <div
      className={`relative rounded-xl mtg-panel border overflow-hidden transition-all ${
        isAttacking
          ? 'border-[#C83E37]/50 shadow-combat'
          : 'border-[#4B83B8]/50 shadow-aether'
      }`}
    >
      {/* Full-identity mana color gradient border */}
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-[4px] z-10 pointer-events-none"
        style={{ background: identityBar }}
      />

      {/* Header row */}
      <div className="pl-3.5 pr-3 py-2.5 flex items-center gap-2.5 border-b border-[#D4AF66]/[0.12] bg-[#1D1712]/80">
        <button
          type="button"
          onClick={onPreview}
          className="relative w-12 h-12 rounded-lg overflow-hidden bg-[#100D0A] border border-[#D4AF66]/25 flex-shrink-0 active:scale-95 transition-transform shadow-sm"
          aria-label={`Preview ${token.name}`}
        >
          {token.artUri ? (
            <img src={token.artUri} alt={token.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center font-display text-app-brass/60 text-xs font-bold">
              {token.name?.charAt(0) || '?'}
            </div>
          )}
          {ptDisplay && (
            <span
              className={`absolute bottom-0.5 right-0.5 px-1 py-[1px] rounded text-[10px] font-extrabold leading-tight tabular-nums pointer-events-none ${
                isBuffed ? 'mtg-pt-glass-buffed text-[#F7E5B4]' : 'mtg-pt-glass text-[#F6EEDD]'
              }`}
            >
              {ptDisplay}
            </span>
          )}
        </button>

        <div className="flex-1 min-w-0">
          <h3 className="font-display font-bold text-[17px] leading-snug text-[#F6EEDD] truncate tracking-wide">
            {token.name}
          </h3>
        </div>

        <span className="px-2 py-0.5 rounded-md mtg-well text-xs font-bold text-[#F4DFA6] tabular-nums flex-shrink-0">
          ×{totalCount}
        </span>
      </div>

      {/* Stacked single-column state rows with uniform inline controls */}
      <div className="divide-y divide-[#D4AF66]/[0.12]">
        {/* Row 1: Ready / Untapped */}
        <div className="pl-3.5 pr-3 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-display text-[11px] font-bold tracking-wider uppercase text-app-muted">
              {isCreature ? 'Ready' : 'Untapped'}
            </span>
            {isCreature && sickCount > 0 && (
              <span
                title={`${sickCount} summoning sick`}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded mtg-well text-[11px] font-semibold text-[#B5A896] tabular-nums"
              >
                <Moon size={10} />
                {sickCount} sick
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              type="button"
              onClick={onDeactivate}
              disabled={untappedTotal === 0}
              aria-label={`Decrease untapped ${token.name}`}
              className="w-9 h-9 rounded-lg flex items-center justify-center mtg-btn text-app-ink active:scale-95 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <Minus size={15} />
            </button>
            <div className="w-8 text-center font-bold text-base text-app-ink tabular-nums">
              {isCreature ? activeCount : untappedTotal}
            </div>
            <button
              type="button"
              onClick={onActivate}
              aria-label={`Add ${tokenMultiplier} ${token.name}`}
              className={`w-9 h-9 rounded-lg flex items-center justify-center active:scale-95 transition-all ${
                tokenMultiplier > 1
                  ? 'mtg-btn-active font-bold text-xs tabular-nums'
                  : 'mtg-btn text-app-ink'
              }`}
            >
              {tokenMultiplier > 1 ? `+${tokenMultiplier}` : <Plus size={15} />}
            </button>
          </div>
        </div>

        {/* Row 2: Attacking (only shown when attacking) */}
        {isAttacking && (
          <div className="pl-3.5 pr-3 py-2 flex items-center justify-between gap-2 bg-[#C83E37]/[0.11]">
            <span className="font-display text-[11px] font-bold tracking-wider uppercase flex items-center gap-1.5 text-[#F4ABA6]">
              <Swords size={13} />
              Attacking
            </span>

            <div className="flex items-center gap-1.5 flex-shrink-0">
              <button
                type="button"
                onClick={onKillEngaged}
                title="Remove dead attacker"
                aria-label={`Remove dead attacking ${token.name}`}
                className="w-9 h-9 rounded-lg flex items-center justify-center mtg-btn text-app-muted hover:text-[#FFD2CE] hover:border-[#C83E37]/55 active:scale-95 transition-all"
              >
                <Skull size={14} />
              </button>
              <button
                type="button"
                onClick={onUnengage}
                title="Pull back to ready"
                aria-label={`Pull one ${token.name} out of combat`}
                className="w-9 h-9 rounded-lg flex items-center justify-center mtg-btn text-app-ink active:scale-95 transition-all"
              >
                <Minus size={15} />
              </button>
              <div className="w-8 text-center font-bold text-base text-[#FFD2CE] tabular-nums">
                {engagedCount}
              </div>
              <button
                type="button"
                onClick={onAttack}
                disabled={activeCount === 0}
                title="Add another attacker"
                aria-label={`Add another attacking ${token.name}`}
                className="w-9 h-9 rounded-lg flex items-center justify-center mtg-btn-combat active:scale-95 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <Plus size={15} />
              </button>
            </div>
          </div>
        )}

        {/* Row 3: Tapped (only shown when tapped) */}
        {isTapped && (
          <div className="pl-3.5 pr-3 py-2 flex items-center justify-between gap-2 bg-[#4B83B8]/[0.11]">
            <span className="font-display text-[11px] font-bold tracking-wider uppercase flex items-center gap-1.5 text-[#A8CDF0]">
              <RotateCw size={13} />
              Tapped
            </span>

            <div className="flex items-center gap-1.5 flex-shrink-0">
              <button
                type="button"
                onClick={onUntap}
                title="Untap one"
                aria-label={`Untap one ${token.name}`}
                className="w-9 h-9 rounded-lg flex items-center justify-center mtg-btn text-app-ink active:scale-95 transition-all"
              >
                <Minus size={15} />
              </button>
              <div className="w-8 text-center font-bold text-base text-[#CDE3F8] tabular-nums">
                {tappedCount}
              </div>
              <button
                type="button"
                onClick={onTap}
                disabled={untappedTotal === 0}
                title="Tap another"
                aria-label={`Tap another ${token.name}`}
                className="w-9 h-9 rounded-lg flex items-center justify-center mtg-btn-aether active:scale-95 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <Plus size={15} />
              </button>
            </div>
          </div>
        )}

        {/* Quick secondary action row (only shown when another action is available on remaining untapped tokens) */}
        {((isAttacking && !isTapped && untappedTotal > 0) ||
          (!isAttacking && isTapped && isCreature && activeCount > 0) ||
          (!isAttacking && isTapped && isConsumable && activeCount > 0)) && (
          <div className="px-3 py-2 flex items-center justify-end gap-1.5">
            {isAttacking && !isTapped && untappedTotal > 0 && (
              <button
                type="button"
                onClick={onTap}
                className="h-8 px-3 rounded-lg flex items-center gap-1.5 text-xs font-semibold mtg-btn-aether active:scale-95 transition-all"
              >
                <RotateCw size={12} />
                Tap ({untappedTotal})
              </button>
            )}

            {!isAttacking && isTapped && isCreature && activeCount > 0 && (
              <button
                type="button"
                onClick={onAttack}
                className="h-8 px-3 rounded-lg flex items-center gap-1.5 text-xs font-semibold mtg-btn-combat active:scale-95 transition-all"
              >
                <Swords size={12} />
                Add attackers ({activeCount})
              </button>
            )}

            {!isAttacking && isTapped && isConsumable && activeCount > 0 && (
              <button
                type="button"
                onClick={onSacrifice}
                className="h-8 px-3 rounded-lg flex items-center gap-1.5 text-xs font-semibold mtg-btn-active active:scale-95 transition-all"
              >
                <Flame size={12} />
                Sacrifice untapped
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
