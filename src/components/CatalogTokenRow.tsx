import { Plus, Minus, Swords, RotateCw } from 'lucide-react';
import { TokenDefinition } from '../types';
import { ManaPips } from './ManaPips';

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
 * Carved MTG card-frame token row for Screen 2 (Catalog)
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
  const accentColor = token.accentHex || '#8E9BA6';

  return (
    <div
      className={`flex items-center p-2.5 rounded-xl border transition-all gap-3 ${
        isOnField
          ? 'mtg-panel-active border-[#D4AF66]/45'
          : 'mtg-panel border-[#D4AF66]/[0.14] hover:border-[#D4AF66]/30'
      }`}
      style={{ borderLeftWidth: '3px', borderLeftColor: accentColor }}
    >
      {/* Framed Scryfall art */}
      <button
        type="button"
        onClick={onPreview}
        className="w-14 h-14 rounded-lg overflow-hidden bg-[#100D0A] border border-[#D4AF66]/25 flex-shrink-0 relative active:scale-95 transition-transform shadow-md"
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
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#241E18] to-[#120E0B]">
            <span className="font-display text-app-brass/60 text-sm font-bold">
              {token.name?.charAt(0) || '?'}
            </span>
          </div>
        )}
      </button>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <ManaPips colors={token.colors} />
          <h3 className="font-display font-semibold text-[14px] text-app-ink truncate tracking-wide">
            {token.name}
          </h3>
          {token.power && token.toughness && (
            <span
              className={`px-1.5 py-0.5 rounded text-[11px] font-bold tabular-nums flex-shrink-0 ${
                isOnField ? 'mtg-pt-box-buffed text-[#F7E5B4]' : 'mtg-pt-box text-app-ink'
              }`}
            >
              {token.power}/{token.toughness}
            </span>
          )}
        </div>

        <p
          className="font-rules text-[13px] text-app-muted truncate mt-0.5 leading-tight"
          title={token.typeLine}
        >
          {token.typeLine.replace(/^Token\s+/i, '') || token.name}
        </p>

        {token.oracleText && (
          <p
            className="font-rules italic text-[12px] text-[#837868] truncate leading-tight"
            title={token.oracleText}
          >
            {token.oracleText}
          </p>
        )}

        {/* Only shown when tokens are actively attacking or tapped */}
        {(isAttacking || isTapped) && (
          <div className="flex items-center gap-2.5 mt-1">
            {isAttacking && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#F09A95]">
                <Swords size={11} />
                {engagedCount} attacking
              </span>
            )}
            {isTapped && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9BC3E8]">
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
          className="w-10 h-10 rounded-lg flex items-center justify-center bg-app-elevated border border-[#D4AF66]/15 text-app-ink hover:border-[#D4AF66]/35 active:scale-95 transition-all disabled:opacity-25 disabled:cursor-not-allowed"
        >
          <Minus size={16} />
        </button>

        <div
          className={`w-8 text-center font-bold text-base tabular-nums ${
            isOnField ? 'text-[#F4DFA6]' : 'text-app-muted/70'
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
              ? 'bg-[#D4AF66]/25 border-[#D4AF66]/60 text-[#F7E5B4] font-bold text-xs tabular-nums hover:bg-[#D4AF66]/35'
              : isOnField
              ? 'bg-[#D4AF66]/20 border-[#D4AF66]/45 text-[#F4DFA6] hover:bg-[#D4AF66]/30'
              : 'bg-app-elevated border-[#D4AF66]/15 text-app-ink hover:border-[#D4AF66]/35'
          }`}
        >
          {tokenMultiplier > 1 ? `+${tokenMultiplier}` : <Plus size={16} />}
        </button>
      </div>
    </div>
  );
}
