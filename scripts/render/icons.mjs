import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import * as simple from 'simple-icons';

const LUCIDE_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../node_modules/lucide-static/icons',
);

const customBrands = {
  customLinkedin:
    'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.125 2.062 2.062 0 0 1 0 4.125zM7.119 20.452H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.225 0z',
  customGithub: simple.siGithub.path,
  custom: {
    sql: 'ui:database',
    rag: 'ui:file-search',
    matplotlib: 'ui:chart-spline',
  },
};

const lucideCache = new Map();

function lucideIcon(name) {
  if (!lucideCache.has(name)) {
    const file = path.join(LUCIDE_DIR, `${name}.svg`);
    if (!fs.existsSync(file)) throw new Error(`Unknown Lucide icon: ${name}`);
    const raw = fs.readFileSync(file, 'utf8');
    const inner = raw
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/^[\s\S]*?<svg[^>]*>/, '')
      .replace(/<\/svg>[\s\S]*$/, '')
      .trim();
    lucideCache.set(name, inner);
  }
  return lucideCache.get(name);
}

export function brandPath(name) {
  if (customBrands[name]) return customBrands[name];
  const icon = simple[name];
  if (!icon) throw new Error(`Unknown Simple Icons export: ${name}`);
  return icon.path;
}

export function renderBrand(spec, x, y, size, color) {
  const name = spec.replace(/^brand:/, '');
  const pathData = brandPath(name);
  return `<g data-icon="${name}" transform="translate(${x} ${y}) scale(${size / 24})"><path d="${pathData}" fill="${color}"/></g>`;
}

export function renderUi(spec, x, y, size, color, strokeWidth = 1.8) {
  const name = spec.replace(/^ui:/, '');
  const inner = lucideIcon(name);
  return `<g data-icon="${name}" transform="translate(${x} ${y}) scale(${size / 24})" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${inner}</g>`;
}

export function renderIcon(spec, x, y, size, color, strokeWidth = 1.8) {
  if (spec.startsWith('brand:')) return renderBrand(spec, x, y, size, color);
  if (spec.startsWith('custom:')) {
    const mapped = customBrands.custom[spec.replace(/^custom:/, '')];
    if (!mapped) throw new Error(`Unknown custom icon: ${spec}`);
    return renderUi(mapped, x, y, size, color, strokeWidth);
  }
  if (spec.startsWith('ui:')) return renderUi(spec, x, y, size, color, strokeWidth);
  throw new Error(`Unknown icon spec: ${spec}`);
}

export function resolveIconSpec(spec) {
  if (spec.startsWith('custom:')) return customBrands.custom[spec.replace(/^custom:/, '')];
  return spec;
}
