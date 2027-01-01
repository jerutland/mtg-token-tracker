interface ManaPipsProps {
  colors: string[];
  size?: 'xs' | 'sm';
}

const MANA_STYLES: Record<string, { bg: string; ring: string; label: string }> = {
  W: { bg: '#E8DEC4', ring: '#B5A27B', label: 'White' },
  U: { bg: '#4A89C7', ring: '#2B5B8A', label: 'Blue' },
  B: { bg: '#8A6BA8', ring: '#4C3666', label: 'Black' },
  R: { bg: '#CF5343', ring: '#8A3024', label: 'Red' },
  G: { bg: '#4B9460', ring: '#2C613B', label: 'Green' },
  C: { bg: '#8E9BA6', ring: '#5C6770', label: 'Colorless' },
};

const WUBRG_ORDER = ['W', 'U', 'B', 'R', 'G'];

/**
 * Returns a CSS background value (solid color for mono/colorless, smooth WUBRG
 * linear-gradient for multicolor) representing a token's full color identity.
 */
export function getManaIdentityBackground(
  colors?: string[],
  direction: 'vertical' | 'horizontal' = 'vertical'
): string {
  const ordered =
    colors && colors.length > 0
      ? [...new Set(colors.filter((c) => MANA_STYLES[c]))].sort(
          (a, b) => WUBRG_ORDER.indexOf(a) - WUBRG_ORDER.indexOf(b)
        )
      : [];

  if (ordered.length === 0) return MANA_STYLES.C.bg;
  if (ordered.length === 1) return MANA_STYLES[ordered[0]].bg;

  const angle = direction === 'vertical' ? '180deg' : '90deg';
  const stops = ordered.map((c, idx) => {
    const pct = Math.round(12 + (idx / (ordered.length - 1)) * 76);
    return `${MANA_STYLES[c].bg} ${pct}%`;
  });

  return `linear-gradient(${angle}, ${stops.join(', ')})`;
}

/**
 * Compact MTG mana-color enamel pips (WUBRG or Colorless)
 */
export function ManaPips({ colors, size = 'xs' }: ManaPipsProps) {
  const ordered =
    colors && colors.length > 0
      ? [...new Set(colors)].sort((a, b) => WUBRG_ORDER.indexOf(a) - WUBRG_ORDER.indexOf(b))
      : ['C'];

  const dim = size === 'sm' ? 'w-2.5 h-2.5' : 'w-2 h-2';

  return (
    <span className="inline-flex items-center gap-0.5 flex-shrink-0" aria-label={ordered.join('')}>
      {ordered.map((c) => {
        const style = MANA_STYLES[c] || MANA_STYLES.C;
        return (
          <span
            key={c}
            title={style.label}
            className={`${dim} rounded-full inline-block shadow-sm`}
            style={{
              background: `radial-gradient(circle at 35% 30%, #FFFFFF88 0%, ${style.bg} 45%, ${style.ring} 100%)`,
              boxShadow: `0 0 0 1px ${style.ring}`,
            }}
          />
        );
      })}
    </span>
  );
}
