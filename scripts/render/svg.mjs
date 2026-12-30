import { fontCss } from './fonts.mjs';
import { renderIcon } from './icons.mjs';
import { rgba } from './theme.mjs';

export const esc = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export const f = (n) => {
  const rounded = Math.round(Number(n) * 100) / 100;
  return Object.is(rounded, -0) ? '0' : String(rounded);
};

export function estimateTextWidth(str, size, factor = 0.56, spacing = 0) {
  return [...String(str)].reduce((total, ch) => {
    if (ch === ' ') return total + size * 0.3;
    if ('ilI.,:;!|\'`'.includes(ch)) return total + size * 0.28 * (factor / 0.56);
    if ('mwMW@'.includes(ch)) return total + size * 0.82 * (factor / 0.56);
    if ('ABCDEFGHJKLMNOPQRSTUVWXYZ'.includes(ch)) return total + size * 0.64 * (factor / 0.56);
    return total + size * factor;
  }, 0) + Math.max(0, [...String(str)].length - 1) * spacing;
}

export function baseCss(theme) {
  return `
text{font-family:'Inter',ui-sans-serif,system-ui,-apple-system,'Segoe UI',sans-serif;font-kerning:normal}
.display{font-family:'Space Grotesk','Inter',ui-sans-serif,system-ui,-apple-system,'Segoe UI',sans-serif}
.rise{animation:rise .72s cubic-bezier(.2,.72,.25,1) both}
.fade{animation:fade .8s ease both}
.spin{transform-box:view-box;transform-origin:center;animation:spin 30s linear infinite}
.spin-rev{transform-box:view-box;transform-origin:center;animation:spin-rev 42s linear infinite}
.float{animation:float 6s ease-in-out infinite alternate}
.float-slow{animation:float 9s ease-in-out infinite alternate}
.twinkle{animation:twinkle 3.8s ease-in-out infinite}
.pulse{animation:pulse 4.2s ease-in-out infinite}
.grow{transform-box:fill-box;transform-origin:left center;animation:grow 1.1s cubic-bezier(.2,.75,.2,1) both}
.sheen{animation:sheen 6s ease-in-out infinite}
.drift{animation:drift 22s linear infinite}
.arcade-mover{}
@keyframes rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
@keyframes fade{from{opacity:0}to{opacity:1}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes spin-rev{to{transform:rotate(-360deg)}}
@keyframes float{from{transform:translateY(-4px)}to{transform:translateY(4px)}}
@keyframes twinkle{0%,100%{opacity:.25}50%{opacity:1}}
@keyframes pulse{0%,100%{opacity:.34}50%{opacity:.78}}
@keyframes grow{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes sheen{0%,100%{opacity:.35}50%{opacity:.85}}
@keyframes drift{from{transform:translateX(-210px)}to{transform:translateX(0)}}
@media (prefers-reduced-motion:reduce){.rise,.fade,.spin,.spin-rev,.float,.float-slow,.twinkle,.pulse,.grow,.sheen,.drift{animation:none!important}.arcade-mover{display:none}}
`.trim();
}

export async function svgDocument({ width, height, title, desc, defs = '', body, theme }) {
  const css = await fontCss(`${body} ${title}`);
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="doc-title doc-desc">`,
    '<!-- Embedded font subsets: Space Grotesk & Inter (SIL OFL 1.1). Icons: Simple Icons (CC0 1.0), Lucide (ISC). See THIRD-PARTY-NOTICES.md. -->',
    `<title id="doc-title">${esc(title)}</title>`,
    `<desc id="doc-desc">${esc(desc)}</desc>`,
    `<defs><style>${css}\n${baseCss(theme)}</style>${defs}</defs>`,
    body,
    '</svg>',
    '',
  ].join('\n');
}

export function text(x, y, str, opts = {}) {
  const {
    size = 14,
    fill = '#000',
    weight = 500,
    anchor = 'start',
    display = false,
    cls = '',
    spacing = 0,
    opacity,
    extra = '',
  } = opts;
  const classes = [display ? 'display' : '', cls].filter(Boolean).join(' ');
  return `<text x="${f(x)}" y="${f(y)}" font-size="${f(size)}" font-weight="${weight}" fill="${fill}"${
    anchor !== 'start' ? ` text-anchor="${anchor}"` : ''
  }${classes ? ` class="${classes}"` : ''}${spacing ? ` letter-spacing="${f(spacing)}"` : ''}${
    opacity !== undefined ? ` opacity="${f(opacity)}"` : ''
  }${extra ? ` ${extra}` : ''}>${esc(str)}</text>`;
}

export function rect(x, y, w, h, opts = {}) {
  const {
    rx = 0,
    fill = 'none',
    stroke,
    sw = 1,
    opacity,
    extra = '',
  } = opts;
  return `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"${rx ? ` rx="${f(rx)}"` : ''} fill="${fill}"${
    stroke ? ` stroke="${stroke}" stroke-width="${f(sw)}"` : ''
  }${opacity !== undefined ? ` opacity="${f(opacity)}"` : ''}${extra ? ` ${extra}` : ''}/>`;
}

export function circle(cx, cy, r, opts = {}) {
  const { fill = 'none', stroke, sw = 1, opacity, extra = '' } = opts;
  return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${fill}"${
    stroke ? ` stroke="${stroke}" stroke-width="${f(sw)}"` : ''
  }${opacity !== undefined ? ` opacity="${f(opacity)}"` : ''}${extra ? ` ${extra}` : ''}/>`;
}

export function ellipse(cx, cy, rx, ry, opts = {}) {
  const { fill = 'none', stroke, sw = 1, opacity, extra = '' } = opts;
  return `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}"${
    stroke ? ` stroke="${stroke}" stroke-width="${f(sw)}"` : ''
  }${opacity !== undefined ? ` opacity="${f(opacity)}"` : ''}${extra ? ` ${extra}` : ''}/>`;
}

export function line(x1, y1, x2, y2, opts = {}) {
  const { stroke = '#000', sw = 1, opacity, extra = '' } = opts;
  return `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" stroke="${stroke}" stroke-width="${f(sw)}"${
    opacity !== undefined ? ` opacity="${f(opacity)}"` : ''
  }${extra ? ` ${extra}` : ''}/>`;
}

export function path(d, opts = {}) {
  const { fill = 'none', stroke, sw = 1, opacity, extra = '' } = opts;
  return `<path d="${d}" fill="${fill}"${
    stroke ? ` stroke="${stroke}" stroke-width="${f(sw)}"` : ''
  }${opacity !== undefined ? ` opacity="${f(opacity)}"` : ''}${extra ? ` ${extra}` : ''}/>`;
}

export function linearGradient(id, stops, coords = {}) {
  const { x1 = 0, y1 = 0, x2 = 1, y2 = 1 } = coords;
  const body = stops
    .map(
      ([offset, color, opacity = 1]) =>
        `<stop offset="${offset}" stop-color="${color}"${opacity !== 1 ? ` stop-opacity="${opacity}"` : ''}/>`,
    )
    .join('');
  return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${body}</linearGradient>`;
}

export function radialGradient(id, stops, coords = {}) {
  const { cx = 0.5, cy = 0.5, r = 0.5 } = coords;
  const body = stops
    .map(
      ([offset, color, opacity = 1]) =>
        `<stop offset="${offset}" stop-color="${color}"${opacity !== 1 ? ` stop-opacity="${opacity}"` : ''}/>`,
    )
    .join('');
  return `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${body}</radialGradient>`;
}

/** Shared definitions for a rounded section card. */
export function surfaceDefs(theme, accent = theme.primary, prefix = 'surface') {
  return [
    linearGradient(
      `${prefix}-fill`,
      [
        [0, theme.surface],
        [1, theme.surface2],
      ],
      { x1: 0, y1: 0, x2: 1, y2: 1 },
    ),
    radialGradient(
      `${prefix}-halo`,
      [
        [0, accent, theme.name === 'dark' ? 0.22 : 0.14],
        [0.55, accent, theme.name === 'dark' ? 0.05 : 0.04],
        [1, accent, 0],
      ],
      { cx: 0.86, cy: 0, r: 0.9 },
    ),
    `<pattern id="${prefix}-grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="${rgba(theme.grid, theme.name === 'dark' ? 0.45 : 0.55)}" stroke-width="1"/></pattern>`,
  ].join('');
}

export function surfacePlate(w, h, theme, prefix = 'surface', rx = 32) {
  return (
    rect(0, 0, w, h, { rx, fill: `url(#${prefix}-fill)` }) +
    rect(0, 0, w, h, { rx, fill: `url(#${prefix}-halo)` }) +
    rect(0.75, 0.75, w - 1.5, h - 1.5, { rx: rx - 0.75, fill: 'none', stroke: theme.border, sw: 1.5 }) +
    line(rx, 1, w - rx, 1, {
      stroke: theme.name === 'dark' ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,.9)',
      sw: 1,
    })
  );
}

export function sectionHeading({ eyebrow, title, badge, theme, x = 32, y = 76 }) {
  let out = '';
  out += rect(x, y - 40, 18, 3, { rx: 1.5, fill: theme.primary });
  out += text(x + 26, y - 35.5, eyebrow, {
    size: 10.5,
    fill: theme.primary,
    weight: 700,
    spacing: 1.7,
  });
  out += text(x, y + 2, title, {
    size: 28,
    fill: theme.text,
    weight: 600,
    display: true,
    spacing: -0.5,
  });
  if (badge) {
    const w = Math.ceil(estimateTextWidth(badge, 10.5, 0.54) + 28);
    const bx = x + (840 - x * 2) - w;
    out += rect(bx, y - 25, w, 28, {
      rx: 14,
      fill: theme.name === 'dark' ? rgba(theme.primary, 0.11) : rgba(theme.primary, 0.08),
      stroke: rgba(theme.primary, theme.name === 'dark' ? 0.3 : 0.22),
      sw: 1,
    });
    out += circle(bx + 14, y - 11, 2.5, { fill: theme.cyan });
    out += text(bx + 22, y - 7, badge, { size: 10.5, fill: theme.muted, weight: 600 });
  }
  return out;
}

export function pill(x, y, label, opts = {}) {
  const {
    icon,
    fill = 'none',
    textFill = '#000',
    stroke,
    height = 30,
    size = 11.5,
    padX = 12,
    weight = 600,
    opacity,
    anchor = 'start',
    iconColor,
  } = opts;
  const iconSize = size + 3;
  const labelW = estimateTextWidth(label, size, 0.55);
  const width = Math.ceil(padX * 2 + labelW + (icon ? iconSize + 7 : 0));
  const left = anchor === 'end' ? x - width : anchor === 'middle' ? x - width / 2 : x;
  return {
    width,
    svg:
      `<g${opacity !== undefined ? ` opacity="${f(opacity)}"` : ''}>` +
      rect(left, y, width, height, { rx: height / 2, fill, stroke, sw: 1 }) +
      (icon ? renderIcon(icon, left + padX, y + (height - iconSize) / 2, iconSize, iconColor || textFill) : '') +
      text(left + padX + (icon ? iconSize + 7 : 0), y + height / 2 + size * 0.36, label, {
        size,
        fill: textFill,
        weight,
      }) +
      '</g>',
  };
}

export function formatNumber(value) {
  return new Intl.NumberFormat('en-US').format(value);
}

export function sparkle(x, y, size, color, opacity = 1, cls = 'twinkle') {
  const s = size;
  return `<path class="${cls}" d="M${f(x)} ${f(y - s)} C${f(x + s * 0.18)} ${f(y - s * 0.18)} ${f(x + s * 0.18)} ${f(y - s * 0.18)} ${f(x + s)} ${f(y)} C${f(x + s * 0.18)} ${f(y + s * 0.18)} ${f(x + s * 0.18)} ${f(y + s * 0.18)} ${f(x)} ${f(y + s)} C${f(x - s * 0.18)} ${f(y + s * 0.18)} ${f(x - s * 0.18)} ${f(y + s * 0.18)} ${f(x - s)} ${f(y)} C${f(x - s * 0.18)} ${f(y - s * 0.18)} ${f(x - s * 0.18)} ${f(y - s * 0.18)} ${f(x)} ${f(y - s)}Z" fill="${color}" opacity="${f(opacity)}"/>`;
}
