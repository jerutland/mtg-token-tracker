import { Plus, Minus, Swords, RotateCw } from 'lucide-react';
import { TokenDefinition } from '../types';
import { getManaIdentityBackground } from './ManaPips';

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
  const identityBar = getManaIdentityBackground(token.colors, 'vertical');

  return (
    <div
      className={`relative overflow-hidden flex items-center py-2.5 pr-2.5 pl-3.5 rounded-xl border transition-all gap-3 ${
        isOnField
          ? 'mtg-panel-active border-[#D4AF66]/45'
          : 'mtg-panel border-[#D4AF66]/[0.14] hover:border-[#D4AF66]/30'
      }`}
    >
      {/* Full-identity mana color gradient border */}
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-[4px] pointer-events-none"
        style={{ background: identityBar }}
      />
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
          className="w-10 h-10 rounded-lg flex items-center justify-center mtg-btn text-app-ink active:scale-95 transition-all disabled:opacity-25 disabled:cursor-not-allowed"
        >
          <Minus size={16} />
        </button>

        <div
          aria-hidden={!isOnField}
          className={`w-8 text-center font-bold text-base tabular-nums select-none ${
            isOnField ? 'text-[#F4DFA6]' : 'text-transparent'
          }`}
        >
          {isOnField ? totalCount : '\u00A0'}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onActivate();
          }}
          aria-label={`Add ${tokenMultiplier} ${token.name}`}
          className={`w-10 h-10 rounded-lg flex items-center justify-center active:scale-95 transition-all ${
            tokenMultiplier > 1
              ? 'mtg-btn-active font-bold text-xs tabular-nums'
              : isOnField
              ? 'mtg-btn-active'
              : 'mtg-btn text-app-ink'
          }`}
        >
          {tokenMultiplier > 1 ? `+${tokenMultiplier}` : <Plus size={16} />}
        </button>
      </div>
    </div>
  );
}
