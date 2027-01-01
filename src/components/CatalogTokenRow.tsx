import { Plus, Minus, Swords, RotateCw } from 'lucide-react';
import { TokenDefinition } from '../types';

interface CatalogTokenRowProps {
  token: TokenDefinition;
  activeCount: number;
  engagedCount: number;
  tappedCount?: number;
  sickCount?: number;
  tokenMultiplier?: 1 | 2 | 3 | 4;
  onActivate: () => void;
  onDeactivate: () => void;
  onPreview?: () => void;
}

/**
 * Single-column token row for Screen 2 (Catalog)
 */
export function CatalogTokenRow({
  token,
  activeCount,
  engagedCount,
  tappedCount = 0,
  sickCount = 0,
  tokenMultiplier = 1,
  onActivate,
  onDeactivate,
  onPreview,
}: CatalogTokenRowProps) {
  const totalCount = activeCount + engagedCount + tappedCount + sickCount;
  const isOnField = totalCount > 0;
  const isAttacking = engagedCount > 0;
  const isTapped = tappedCount > 0;
  const accentColor = token.accentHex || '#7C98B3';

  return (
    <div
      className={`flex items-center p-3 rounded-xl border transition-all gap-3 ${
        isOnField
          ? 'bg-[#161B26] border-[#C8A253]/35 shadow-brass'
          : 'bg-app-surface border-white/[0.07] shadow-card hover:bg-[#151A24]'
      }`}
      style={{ borderLeftWidth: '3px', borderLeftColor: accentColor }}
    >
      {/* Framed Scryfall art */}
      <button
        type="button"
        onClick={onPreview}
        className="w-14 h-14 rounded-lg overflow-hidden bg-app-elevated border border-white/10 flex-shrink-0 relative active:scale-95 transition-transform"
        aria-label={`Preview ${token.name}`}
      >
        {token.artUri ? (
          <img
            src={token.artUri}
            alt={token.name}
            loading="lazy"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#1B2230] to-[#11151E]">
            <span className="text-app-muted text-sm font-semibold">
              {token.name?.charAt(0) || '?'}
            </span>
          </div>
        )}
      </button>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-[15px] text-app-ink truncate">{token.name}</h3>
          {token.power && token.toughness && (
            <span
              className={`px-1.5 py-0.5 rounded text-[11px] font-semibold tabular-nums flex-shrink-0 ${
                isOnField
                  ? 'bg-[#C8A253]/15 text-[#E6CB88] border border-[#C8A253]/30'
                  : 'bg-white/[0.06] text-app-muted border border-white/[0.06]'
              }`}
            >
              {token.power}/{token.toughness}
            </span>
          )}
        </div>

        <p className="text-xs text-app-muted truncate mt-0.5" title={token.typeLine}>
          {token.typeLine.replace(/^Token\s+/i, '') || token.name}
        </p>

        {token.oracleText && (
          <p className="text-[11px] text-[#6F788A] truncate mt-0.5" title={token.oracleText}>
            {token.oracleText}
          </p>
        )}

        {/* Only shown when tokens are actively attacking or tapped */}
        {(isAttacking || isTapped) && (
          <div className="flex items-center gap-2.5 mt-1">
            {isAttacking && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#F3A0A0]">
                <Swords size={11} />
                {engagedCount} attacking
              </span>
            )}
            {isTapped && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#9EC5F5]">
                <RotateCw size={11} />
                {tappedCount} tapped
              </span>
            )}
          </div>
        )}
      </div>

      {/* Tactile count stepper */}
      <div className="flex items-center gap-1.5 flex-shrink-0">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDeactivate();
          }}
          disabled={totalCount === 0}
          aria-label={`Remove ${token.name}`}
          className="w-10 h-10 rounded-lg flex items-center justify-center bg-app-elevated border border-white/[0.08] text-app-ink hover:bg-white/[0.08] active:scale-95 transition-all disabled:opacity-25 disabled:cursor-not-allowed"
        >
          <Minus size={16} />
        </button>

        <div
          className={`w-8 text-center font-semibold text-base tabular-nums ${
            isOnField ? 'text-[#E6CB88]' : 'text-app-muted'
          }`}
        >
          {totalCount}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onActivate();
          }}
          aria-label={`Add ${tokenMultiplier} ${token.name}`}
          className={`w-10 h-10 rounded-lg flex items-center justify-center border active:scale-95 transition-all ${
            tokenMultiplier > 1
              ? 'bg-[#C8A253]/25 border-[#C8A253]/55 text-[#F4DFA6] font-bold text-xs tabular-nums hover:bg-[#C8A253]/35'
              : isOnField
              ? 'bg-[#C8A253]/20 border-[#C8A253]/40 text-[#F0D99E] hover:bg-[#C8A253]/30'
              : 'bg-app-elevated border-white/[0.08] text-app-ink hover:bg-white/[0.08]'
          }`}
        >
          {tokenMultiplier > 1 ? `+${tokenMultiplier}` : <Plus size={16} />}
        </button>
      </div>
    </div>
  );
}
