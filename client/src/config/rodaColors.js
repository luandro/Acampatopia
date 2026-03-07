/**
 * Predefined watercolor palette for rodas.
 * Each entry: [r, g, b, label].
 * Index is stored as `color` in node content.
 */
export const RODA_PALETTE = [
  [74, 155, 85, 'verde'],
  [205, 145, 58, 'ocre'],
  [85, 135, 180, 'azul'],
  [195, 95, 68, 'terra'],
  [155, 115, 175, 'lilás'],
  [48, 168, 140, 'verde-água'],
  [180, 125, 55, 'siena'],
  [192, 98, 118, 'coral'],
];

const _cache = {};

/**
 * Returns { bg, light } colors for a roda.
 * If colorIndex is provided and valid, uses the palette directly.
 * Otherwise falls back to deterministic hash from emoji.
 */
export function rodaColor(emoji, colorIndex) {
  if (typeof colorIndex === 'number' && colorIndex >= 0 && colorIndex < RODA_PALETTE.length) {
    const key = `idx:${colorIndex}`;
    if (_cache[key]) return _cache[key];
    const [r, g, b] = RODA_PALETTE[colorIndex];
    _cache[key] = {
      bg: `rgba(${r},${g},${b},0.18)`,
      light: `rgba(${r},${g},${b},0.08)`,
    };
    return _cache[key];
  }

  const key = `emoji:${emoji}`;
  if (_cache[key]) return _cache[key];
  let h = 0;
  for (let i = 0; i < emoji.length; i++) h = ((h << 5) - h + emoji.charCodeAt(i)) | 0;
  const [r, g, b] = RODA_PALETTE[Math.abs(h) % RODA_PALETTE.length];
  _cache[key] = {
    bg: `rgba(${r},${g},${b},0.18)`,
    light: `rgba(${r},${g},${b},0.08)`,
  };
  return _cache[key];
}

/**
 * Returns the swatch background color for a palette index (for the picker UI).
 */
export function swatchColor(index) {
  const [r, g, b] = RODA_PALETTE[index];
  return `rgb(${r},${g},${b})`;
}
