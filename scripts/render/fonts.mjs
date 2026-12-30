import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const FONT_FILES = {
  display: path.join(
    ROOT,
    'node_modules/@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2',
  ),
  body: path.join(
    ROOT,
    'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',
  ),
};

const source = {};
for (const [key, file] of Object.entries(FONT_FILES)) {
  source[key] = fs.readFileSync(file);
}

const cache = new Map();
const BASE_CHARS =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,:;!?()[]/+-–—·•%#&@|→←×';

function decodeEntities(s) {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&amp;/g, '&');
}

export function extractText(markup) {
  const parts = [];
  for (const match of markup.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/g)) {
    parts.push(decodeEntities(match[1].replace(/<[^>]+>/g, ' ')));
  }
  return parts.join(' ');
}

async function subset(kind, chars) {
  const key = `${kind}:${chars}`;
  if (!cache.has(key)) {
    const buf = await subsetFont(source[kind], chars, { targetFormat: 'woff2' });
    cache.set(key, buf.toString('base64'));
  }
  return cache.get(key);
}

export async function fontCss(markup) {
  const rendered = extractText(markup);
  const bodyChars = [...new Set([...BASE_CHARS, ...rendered])].join('');
  const bodyData = await subset('body', bodyChars);
  const face = (family, data) =>
    `@font-face{font-family:'${family}';font-style:normal;font-weight:300 800;font-display:swap;src:url(data:font/woff2;base64,${data}) format('woff2');}`;

  let css = face('Inter', bodyData);
  if (/class="[^"]*\bdisplay\b/.test(markup)) {
    const displayChars = [...new Set([...BASE_CHARS, rendered])].join('');
    const displayData = await subset('display', displayChars);
    css += face('Space Grotesk', displayData);
  }
  return css;
}
