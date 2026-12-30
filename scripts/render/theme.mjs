export const THEME_NAMES = ['light', 'dark'];

export function buildThemes(config) {
  return {
    light: { name: 'light', ...config.theme.light },
    dark: { name: 'dark', ...config.theme.dark },
  };
}

export function accentPair(theme, key) {
  if (key === 'indigo') return [theme.indigo, theme.violet];
  if (key === 'violet') return [theme.violet, theme.cyan];
  return [theme.primary, theme.cyan];
}

export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
}

export function rgba(hex, alpha) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}

export function mixHex(a, b, amount) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  const toHex = (v) => Math.round(v).toString(16).padStart(2, '0');
  return `#${A.map((v, i) => toHex(v + (B[i] - v) * amount)).join('')}`;
}

export function isDark(theme) {
  return theme.name === 'dark';
}
