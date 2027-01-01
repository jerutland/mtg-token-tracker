import { Swords, RotateCw, Flame, Skull, Plus, Minus, Moon } from 'lucide-react';
import { TokenDefinition } from '../types';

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
 * Battlefield token card:
 * - Single-column row by default when nothing is attacking or tapped
 * - Supports tapping ANY token (creatures, consumables like Food/Treasure/Clue, artifacts)
 *   for abilities like Baylen, Convoke, Improvise, Jaheira, Urza, Earthcraft, Crew, etc.
 * - Keeps Attacking (combat) and Tapped (abilities) completely distinct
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

  const accentColor = token.accentHex || '#7C98B3';
  const isBuffed = isCreature && (powerMod !== 0 || toughnessMod !== 0);

  const ptDisplay =
    token.power && token.toughness
      ? `${formatStat(token.power, isCreature ? powerMod : 0)}/${formatStat(
          token.toughness,
          isCreature ? toughnessMod : 0
        )}`
      : null;

  // SINGLE-COLUMN DEFAULT (nothing attacking and nothing tapped)
  if (!isSplit) {
    return (
      <div
        className="rounded-xl bg-app-surface border border-white/[0.08] shadow-card overflow-hidden transition-all"
        style={{ borderLeftWidth: '3px', borderLeftColor: accentColor }}
      >
        <div className="p-3 flex items-center gap-3">
          {/* Art thumbnail */}
          <button
            type="button"
            onClick={onPreview}
            className="w-12 h-12 rounded-lg overflow-hidden bg-app-elevated border border-white/10 flex-shrink-0 active:scale-95 transition-transform"
            aria-label={`Preview ${token.name}`}
          >
            {token.artUri ? (
              <img src={token.artUri} alt={token.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-app-muted text-sm font-semibold">
                {token.name?.charAt(0) || '?'}
              </div>
            )}
          </button>

          {/* Token identity */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-[15px] text-app-ink truncate">{token.name}</h3>
              {ptDisplay && (
                <span
                  className={`px-1.5 py-0.5 rounded text-[11px] font-semibold tabular-nums flex-shrink-0 border ${
                    isBuffed
                      ? 'bg-[#C8A253]/20 border-[#C8A253]/45 text-[#F4DFA6]'
                      : 'bg-white/[0.06] border-white/[0.08] text-app-ink'
                  }`}
                >
                  {ptDisplay}
                </span>
              )}
            </div>
            {sickCount > 0 ? (
              <p className="text-xs text-[#9BA8BE] flex items-center gap-1 mt-0.5 tabular-nums">
                <Moon size={11} className="flex-shrink-0" />
                {activeCount > 0
                  ? `${activeCount} ready · ${sickCount} summoning sick`
                  : `${sickCount} summoning sick`}
              </p>
            ) : (
              <p className="text-xs text-app-muted truncate mt-0.5">
                {token.oracleText || token.typeLine}
              </p>
            )}
          </div>

          {/* Count stepper */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              type="button"
              onClick={onDeactivate}
              disabled={totalCount === 0}
              aria-label={`Remove one ${token.name}`}
              className="w-10 h-10 rounded-lg flex items-center justify-center bg-app-elevated border border-white/[0.08] text-app-ink hover:bg-white/[0.08] active:scale-95 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <Minus size={16} />
            </button>
            <div className="w-9 text-center font-semibold text-lg text-app-ink tabular-nums">
              {totalCount}
            </div>
            <button
              type="button"
              onClick={onActivate}
              aria-label={`Add ${tokenMultiplier} ${token.name}`}
              className={`w-10 h-10 rounded-lg flex items-center justify-center border active:scale-95 transition-all ${
                tokenMultiplier > 1
                  ? 'bg-[#C8A253]/20 border-[#C8A253]/45 text-[#F4DFA6] font-bold text-xs tabular-nums'
                  : 'bg-app-elevated border-white/[0.08] text-app-ink hover:bg-white/[0.08]'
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
                  className="flex-1 h-9 rounded-lg flex items-center justify-center gap-1.5 text-xs font-semibold bg-[#D94848]/15 border border-[#D94848]/30 text-[#F3A0A0] hover:bg-[#D94848]/25 active:scale-[0.98] transition-all"
                >
                  <Swords size={14} />
                  Add attackers
                </button>
                {activeCount > 1 && (
                  <button
                    type="button"
                    onClick={onAttackAll}
                    className="h-9 px-2.5 rounded-lg text-xs font-semibold bg-app-elevated border border-white/[0.08] text-app-muted hover:text-app-ink hover:bg-white/[0.07] active:scale-[0.98] transition-all tabular-nums"
                  >
                    All ({activeCount})
                  </button>
                )}
                <button
                  type="button"
                  onClick={onTap}
                  title="Tap for ability (Baylen, Convoke, Earthcraft, Crew...)"
                  className="h-9 px-2.5 rounded-lg flex items-center justify-center gap-1 text-xs font-semibold bg-[#4A90E2]/15 border border-[#4A90E2]/30 text-[#9EC5F5] hover:bg-[#4A90E2]/25 active:scale-[0.98] transition-all flex-shrink-0"
                >
                  <RotateCw size={13} />
                  Tap
                </button>
                {sickCount > 0 && (
                  <span
                    title={`${sickCount} summoning sick (can still be tapped for Baylen/Convoke)`}
                    className="h-9 px-2 rounded-lg inline-flex items-center gap-1 text-xs font-semibold bg-[#181D29] border border-white/[0.08] text-[#9BA8BE] tabular-nums flex-shrink-0"
                  >
                    <Moon size={12} />
                    {sickCount}
                  </span>
                )}
              </>
            )}

            {/* All copies are summoning sick: cannot attack, CAN still tap for Baylen/Convoke! */}
            {isCreature && activeCount === 0 && sickCount > 0 && (
              <>
                <div className="flex-1 h-9 px-2.5 rounded-lg flex items-center justify-center gap-1.5 text-xs font-medium bg-[#181D29]/80 border border-white/[0.07] text-[#9BA8BE] tabular-nums truncate">
                  <Moon size={13} className="flex-shrink-0" />
                  <span className="truncate">{sickCount} summoning sick</span>
                </div>
                <button
                  type="button"
                  onClick={onTap}
                  title="Tap summoning-sick token for ability (Baylen, Convoke, Earthcraft, Crew...)"
                  className="h-9 px-3 rounded-lg flex items-center justify-center gap-1.5 text-xs font-semibold bg-[#4A90E2]/15 border border-[#4A90E2]/30 text-[#9EC5F5] hover:bg-[#4A90E2]/25 active:scale-[0.98] transition-all flex-shrink-0"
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
                  className="flex-1 h-9 rounded-lg flex items-center justify-center gap-1.5 text-xs font-semibold bg-[#4A90E2]/15 border border-[#4A90E2]/30 text-[#9EC5F5] hover:bg-[#4A90E2]/25 active:scale-[0.98] transition-all"
                >
                  <RotateCw size={14} />
                  Tap
                </button>
                {activeCount > 1 && (
                  <button
                    type="button"
                    onClick={onTapAll}
                    className="h-9 px-3 rounded-lg text-xs font-semibold bg-app-elevated border border-white/[0.08] text-app-muted hover:text-app-ink hover:bg-white/[0.07] active:scale-[0.98] transition-all"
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
                  className="flex-1 h-9 rounded-lg flex items-center justify-center gap-1.5 text-xs font-semibold bg-[#C8A253]/15 border border-[#C8A253]/30 text-[#E6CB88] hover:bg-[#C8A253]/25 active:scale-[0.98] transition-all"
                >
                  <Flame size={14} />
                  Sacrifice
                </button>
                <button
                  type="button"
                  onClick={onTap}
                  title="Tap without sacrificing (Baylen, Jaheira, Urza, Improvise...)"
                  className="h-9 px-3 rounded-lg flex items-center justify-center gap-1.5 text-xs font-semibold bg-[#4A90E2]/15 border border-[#4A90E2]/30 text-[#9EC5F5] hover:bg-[#4A90E2]/25 active:scale-[0.98] transition-all flex-shrink-0"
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

  // EXPANDED SPLIT LAYOUT (ONLY when attacking and/or tapped)
  return (
    <div
      className={`rounded-xl bg-app-surface border overflow-hidden transition-all ${
        isAttacking ? 'border-[#D94848]/35 shadow-combat' : 'border-[#4A90E2]/35 shadow-card'
      }`}
      style={{ borderLeftWidth: '3px', borderLeftColor: accentColor }}
    >
      {/* Shared compact token header */}
      <div className="px-3 py-2.5 flex items-center gap-2.5 border-b border-white/[0.07] bg-white/[0.015]">
        <button
          type="button"
          onClick={onPreview}
          className="w-9 h-9 rounded-md overflow-hidden bg-app-elevated border border-white/10 flex-shrink-0 active:scale-95 transition-transform"
          aria-label={`Preview ${token.name}`}
        >
          {token.artUri ? (
            <img src={token.artUri} alt={token.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-app-muted text-xs font-semibold">
              {token.name?.charAt(0) || '?'}
            </div>
          )}
        </button>

        <div className="flex-1 min-w-0 flex items-center gap-2">
          <h3 className="font-semibold text-sm text-app-ink truncate">{token.name}</h3>
          {ptDisplay && (
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold tabular-nums flex-shrink-0 ${
                isBuffed
                  ? 'bg-[#C8A253]/20 text-[#F4DFA6] border border-[#C8A253]/40'
                  : 'bg-white/[0.06] text-app-ink'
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

      {/* Primary 2-column split: Untapped/Ready | Active Engagement (Attacking or Tapped) */}
      <div className="grid grid-cols-2 divide-x divide-white/[0.07]">
        {/* Left: Untapped / Ready pool */}
        <div className="p-3 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-xs font-medium text-app-muted">
                {isCreature ? 'Ready' : 'Untapped'}
              </span>
              {isCreature && sickCount > 0 && (
                <span
                  title={`${sickCount} summoning sick`}
                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#181D29] border border-white/[0.08] text-[10px] font-semibold text-[#9BA8BE] tabular-nums"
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
              className="flex-1 h-9 rounded-lg flex items-center justify-center bg-app-elevated border border-white/[0.08] text-app-ink hover:bg-white/[0.08] active:scale-95 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <Minus size={15} />
            </button>
            <button
              type="button"
              onClick={onActivate}
              aria-label={`Add ${tokenMultiplier} ${token.name}`}
              className={`flex-1 h-9 rounded-lg flex items-center justify-center border active:scale-95 transition-all ${
                tokenMultiplier > 1
                  ? 'bg-[#C8A253]/20 border-[#C8A253]/45 text-[#F4DFA6] font-bold text-xs tabular-nums'
                  : 'bg-app-elevated border-white/[0.08] text-app-ink hover:bg-white/[0.08]'
              }`}
            >
              {tokenMultiplier > 1 ? `+${tokenMultiplier}` : <Plus size={15} />}
            </button>
          </div>
        </div>

        {/* Right: Attacking (if attacking) OR Tapped (if only tapped) */}
        {isAttacking ? (
          <div className="p-3 flex flex-col justify-between gap-2.5 bg-[#D94848]/[0.08]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold flex items-center gap-1 text-[#F3A0A0]">
                <Swords size={12} />
                Attacking
              </span>
              <span className="text-xl font-bold tabular-nums text-[#F8B4B4]">
                {engagedCount}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onUnengage}
                title="Pull back to ready"
                aria-label={`Pull one ${token.name} out of combat`}
                className="flex-1 h-9 rounded-lg flex items-center justify-center bg-white/[0.06] border border-white/[0.1] text-app-ink hover:bg-white/[0.12] active:scale-95 transition-all"
              >
                <Minus size={15} />
              </button>
              <button
                type="button"
                onClick={onAttack}
                disabled={activeCount === 0}
                title="Add another attacker"
                aria-label={`Add another attacking ${token.name}`}
                className="flex-1 h-9 rounded-lg flex items-center justify-center border bg-[#D94848]/20 border-[#D94848]/40 text-[#F8B4B4] hover:bg-[#D94848]/30 active:scale-95 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <Plus size={15} />
              </button>
              <button
                type="button"
                onClick={onKillEngaged}
                title="Remove dead attacker"
                aria-label={`Remove dead attacking ${token.name}`}
                className="w-9 h-9 rounded-lg flex items-center justify-center bg-black/30 border border-white/[0.08] text-app-muted hover:text-[#F8B4B4] hover:border-[#D94848]/40 active:scale-95 transition-all flex-shrink-0"
              >
                <Skull size={14} />
              </button>
            </div>
          </div>
        ) : (
          <div className="p-3 flex flex-col justify-between gap-2.5 bg-[#4A90E2]/[0.08]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold flex items-center gap-1 text-[#9EC5F5]">
                <RotateCw size={12} />
                Tapped
              </span>
              <span className="text-xl font-bold tabular-nums text-[#B8D6FA]">
                {tappedCount}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onUntap}
                title="Untap one"
                aria-label={`Untap one ${token.name}`}
                className="flex-1 h-9 rounded-lg flex items-center justify-center bg-white/[0.06] border border-white/[0.1] text-app-ink hover:bg-white/[0.12] active:scale-95 transition-all"
              >
                <Minus size={15} />
              </button>
              <button
                type="button"
                onClick={onTap}
                disabled={untappedTotal === 0}
                title="Tap another"
                aria-label={`Tap another ${token.name}`}
                className="flex-1 h-9 rounded-lg flex items-center justify-center border bg-[#4A90E2]/20 border-[#4A90E2]/40 text-[#B8D6FA] hover:bg-[#4A90E2]/30 active:scale-95 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <Plus size={15} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Secondary bottom bar for combined states:
          - Attacking creature that ALSO has tapped copies (or wants to tap for Baylen/Convoke)
          - Tapped creature that can still declare attackers with remaining Ready copies
          - Tapped consumable (Treasure/Food/Clue) that can still Sacrifice untapped copies */}
      {isAttacking && isTapped && (
        <div className="px-3 py-2.5 border-t border-white/[0.07] bg-[#4A90E2]/[0.08] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[#9EC5F5] flex items-center gap-1">
              <RotateCw size={12} />
              Tapped
            </span>
            <span className="text-lg font-bold tabular-nums text-[#B8D6FA]">
              {tappedCount}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onUntap}
              aria-label={`Untap one ${token.name}`}
              className="w-10 h-9 rounded-lg flex items-center justify-center bg-white/[0.06] border border-white/[0.1] text-app-ink hover:bg-white/[0.12] active:scale-95 transition-all"
            >
              <Minus size={15} />
            </button>
            <button
              type="button"
              onClick={onTap}
              disabled={untappedTotal === 0}
              aria-label={`Tap another ${token.name}`}
              className="w-10 h-9 rounded-lg flex items-center justify-center bg-[#4A90E2]/20 border border-[#4A90E2]/40 text-[#B8D6FA] hover:bg-[#4A90E2]/30 active:scale-95 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <Plus size={15} />
            </button>
          </div>
        </div>
      )}

      {isAttacking && !isTapped && untappedTotal > 0 && (
        <div className="px-3 py-2 border-t border-white/[0.07] flex items-center justify-end">
          <button
            type="button"
            onClick={onTap}
            className="h-8 px-3 rounded-lg flex items-center gap-1.5 text-xs font-semibold bg-[#4A90E2]/15 border border-[#4A90E2]/30 text-[#9EC5F5] hover:bg-[#4A90E2]/25 active:scale-95 transition-all"
          >
            <RotateCw size={12} />
            Tap ({untappedTotal} available)
          </button>
        </div>
      )}

      {!isAttacking && isTapped && isCreature && activeCount > 0 && (
        <div className="px-3 py-2 border-t border-white/[0.07] flex items-center justify-end">
          <button
            type="button"
            onClick={onAttack}
            className="h-8 px-3 rounded-lg flex items-center gap-1.5 text-xs font-semibold bg-[#D94848]/15 border border-[#D94848]/30 text-[#F3A0A0] hover:bg-[#D94848]/25 active:scale-95 transition-all"
          >
            <Swords size={12} />
            Add attackers ({activeCount} ready)
          </button>
        </div>
      )}

      {!isAttacking && isTapped && isConsumable && activeCount > 0 && (
        <div className="px-3 py-2 border-t border-white/[0.07] flex items-center justify-end">
          <button
            type="button"
            onClick={onSacrifice}
            className="h-8 px-3 rounded-lg flex items-center gap-1.5 text-xs font-semibold bg-[#C8A253]/15 border border-[#C8A253]/30 text-[#E6CB88] hover:bg-[#C8A253]/25 active:scale-95 transition-all"
          >
            <Flame size={12} />
            Sacrifice untapped
          </button>
        </div>
      )}
    </div>
  );
}
