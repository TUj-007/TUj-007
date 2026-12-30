import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { XMLParser, XMLValidator } from 'fast-xml-parser';
import { streaks } from './data/github.mjs';
import { allAssetNames, assetFile, LIVE_ASSET_NAMES, readmeAssetOrder, staticAssetNames } from './manifest.mjs';
import { renderIcon } from './render/icons.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));
const fail = [];
const passes = [];
let currentGroup = '';

function group(name) {
  currentGroup = name;
}
function check(name, condition, detail = '') {
  if (condition) {
    passes.push(`${currentGroup}: ${name}`);
  } else {
    fail.push(`${currentGroup}: ${name}${detail ? ` — ${detail}` : ''}`);
  }
}
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const hasText = (svg, value) => new RegExp(`>${escapeRe(value)}<`).test(svg);
const flattenVisibleText = (svg) =>
  svg
    .replace(/<title[\s\S]*?<\/title>/g, '')
    .replace(/<desc[\s\S]*?<\/desc>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<[^>]+>/g, (tag) => (tag.startsWith('</') ? '' : ' '))
    .replace(/\s+/g, ' ')

// ---------------------------------------------------------------------------
// Spec constants
// ---------------------------------------------------------------------------

const EXPECTED_THEME = {
  dark: {
    canvas: '#060D1A',
    surface: '#0B1629',
    raised: '#10213B',
    border: '#1D3658',
    text: '#EAF2FF',
    muted: '#94A9C9',
    primary: '#2F8CFF',
    cyan: '#4BC8FF',
    indigo: '#5B6CFF',
    violet: '#9B7BFF',
  },
  light: {
    canvas: '#F5F8FD',
    surface: '#FFFFFF',
    raised: '#EAF1FB',
    border: '#C9D8EE',
    text: '#0A1930',
    muted: '#536A88',
    primary: '#1463E6',
    cyan: '#0787B5',
    indigo: '#4655D8',
    violet: '#7546D1',
  },
};

const EXPECTED_ABOUT =
  'Creating Agentic AI, Scientific Computing, and Machine Learning products and also do Quantum Visualisation, Physics simulations';

const EXPECTED_IDENTITY = ['AI Engineer', 'Machine Learning', 'Quantum Computing'];

const REMOVED_SECTION_LABELS = [
  'ABOUT / 01',
  'TOOLKIT / 02',
  'SELECTED WORK / 03',
  'GITHUB SIGNAL / LIVE',
  'LANGUAGES / LIVE',
  'STREAK / LIVE',
  'CONTRIBUTIONS / LIVE',
  'Public data · official GitHub API',
  'By bytes · non-fork public repos',
  'Last 12 months',
  'Last 12 months · official GitHub calendar',
  '32 tools across 8 domains',
];

const SECTION_ASSET_NAMES = ['about', 'stack', 'stats', 'languages', 'streak', 'contributions'];

const EXPECTED_STACK = [
  ['Programming Languages', ['Python', 'SQL', 'Java', 'C++']],
  ['AI and Machine Learning', ['PyTorch', 'Scikit-learn', 'Transformers', 'Ollama', 'LangChain', 'RAG']],
  ['Computer Vision', ['YOLO', 'OpenCV', 'Roboflow']],
  ['Scientific Computing and Data Science', ['NumPy', 'Pandas', 'SciPy', 'Matplotlib']],
  [
    'Web Development and Backend',
    ['React', 'JavaScript', 'HTML5', 'CSS', 'FastAPI', 'Flask', 'Streamlit', 'MongoDB'],
  ],
  ['Quantum Computing', ['Qiskit']],
  ['Robotics and Hardware', ['ROS2', 'Raspberry Pi', 'Arduino', 'ESP32']],
  ['Development Tools', ['Git', 'Linux']],
];

const FORBIDDEN_LOCATION = [
  /\bcoimbatore\b/i,
  /\btamil\s*nadu\b/i,
  /\bindia\b/i,
  /\bbengaluru\b/i,
  /\bbangalore\b/i,
  /\bchennai\b/i,
  /\bkerala\b/i,
  /\bkarnataka\b/i,
  /\bmumbai\b/i,
  /\bnew\s+delhi\b/i,
  /\bhyderabad\b/i,
  /\bpune\b/i,
];

const FORBIDDEN_TAGS = [
  'script',
  'foreignObject',
  'iframe',
  'object',
  'embed',
  'link',
  'meta',
  'base',
  'form',
  'input',
  'audio',
  'video',
  'canvas',
  'use',
  'filter',
];

const FIXED_SIZE = {
  hero: [840, 340],
  about: [840, 252],
  'social-github': [272, 68],
  'social-linkedin': [272, 68],
  'social-email': [272, 68],
  'project-openquantumn': [412, 232],
  'project-vicsek-jeffery-koopman': [412, 232],
  'project-multi-agent-paper-review-system': [840, 232],
  footer: [840, 92],
  'button-contact': [304, 72],
  'button-repositories': [304, 72],
  stats: [840, 316],
  streak: [840, 252],
};

const MAX_FILE_BYTES = 250 * 1024;
const MAX_TOTAL_BYTES = 3 * 1024 * 1024;

// ---------------------------------------------------------------------------
// Load inputs
// ---------------------------------------------------------------------------

const config = JSON.parse(read('profile.json'));
const snapshot = JSON.parse(read('.profile/data.json'));
const readme = read('README.md');
const sectionConfigs = [
  config.about,
  config.stack,
  config.projects,
  config.stats,
  config.languages,
  config.streak,
  config.contributions,
];
const assets = new Map();
for (const name of allAssetNames(config)) {
  for (const themeName of ['light', 'dark']) {
    const rel = assetFile(name, themeName);
    assets.set(`${name}-${themeName}`, exists(rel) ? read(rel) : null);
  }
}

// ---------------------------------------------------------------------------
// 1. Config schema
// ---------------------------------------------------------------------------

group('config');
check('login is TUj-007', config.login === 'TUj-007');
check('name is Ujwal Tatavarthi', config.name === 'Ujwal Tatavarthi');
check('greeting is a short non-empty label', typeof config.greeting === 'string' && config.greeting.length > 0);
check(
  'exactly three identity chips in order',
  Array.isArray(config.identity) &&
    config.identity.length === 3 &&
    config.identity.every((item, i) => item.label === EXPECTED_IDENTITY[i]),
);
check('exactly three social links', config.socials.map((s) => s.id).join(',') === 'github,linkedin,email');
check(
  'social URLs match the brief',
  config.socials[0].url === 'https://github.com/TUj-007' &&
    config.socials[1].url === 'https://www.linkedin.com/in/ujwal-tatavarthi/' &&
    config.socials[2].url === 'mailto:ujwal.tatavarthi@gmail.com',
);
check('about quote matches the exact supplied sentence', config.about.quote === EXPECTED_ABOUT);
check('about rendered lines rebuild the exact sentence', config.about.lines.join(' ') === EXPECTED_ABOUT);
check('about has no education strip block', !('education' in config.about));
check('trophies section is removed from config', !('trophies' in config));
check(
  'profile sections have no eyebrow or badge config',
  sectionConfigs.every((section) => !('eyebrow' in section) && !('badge' in section)),
);
check('stack has no subtitle config', !('subtitle' in config.stack));
check(
  'theme tokens match the specified dark/light values',
  Object.entries(EXPECTED_THEME).every(([themeName, expected]) =>
    Object.entries(expected).every(([key, value]) => config.theme[themeName][key]?.toUpperCase() === value),
  ),
);

// Stack
{
  const cats = config.stack.categories || [];
  check('stack has exactly eight categories', cats.length === 8);
  check(
    'stack category titles and order match the brief',
    cats.map((c) => c.title).join('|') === EXPECTED_STACK.map(([title]) => title).join('|'),
  );
  const flat = cats.flatMap((c) => c.items.map((i) => i.label));
  check('stack has exactly 32 entries', flat.length === 32, `found ${flat.length}`);
  check('stack entries are unique', new Set(flat).size === flat.length);
  const stackIcons = cats.flatMap((c) => c.items.map((i) => i.icon));
  check('every stack entry has a distinct icon spec', new Set(stackIcons).size === stackIcons.length);
  let stackOk = true;
  const stackDetail = [];
  EXPECTED_STACK.forEach(([title, expectedItems], ci) => {
    const cat = cats[ci];
    const actual = cat ? cat.items.map((i) => i.label) : [];
    if (!cat || cat.title !== title || actual.join('|') !== expectedItems.join('|')) {
      stackOk = false;
      stackDetail.push(`${title}: ${actual.join(', ')}`);
    }
  });
  check('stack entries match the brief per category', stackOk, stackDetail.join('; '));
  let iconsOk = true;
  const iconDetail = [];
  cats.forEach((c) =>
    (c.items || []).forEach((item) => {
      try {
        const svg = renderIcon(item.icon, 0, 0, 24, '#000000');
        if (!/<(path|circle|rect|line|polyline|polygon|ellipse)\b/.test(svg)) throw new Error('empty');
      } catch (err) {
        iconsOk = false;
        iconDetail.push(`${item.label}: ${err.message}`);
      }
    }),
  );
  check('every stack icon resolves (Simple Icons or custom/Lucide glyph)', iconsOk, iconDetail.join('; '));
}

// Projects
{
  const items = config.projects.items;
  check(
    'project titles match the brief and order',
    items.map((p) => p.title).join('|') ===
      'OpenQuantumn|Vicsek-Jeffery-Koopman|Multi-Agent-Paper-Review-System',
  );
  check(
    'project repositories are configured as private paths',
    items.every((p) => p.repository === `TUj-007/${p.title}`),
  );
  check(
    'private project cards have no links or metadata fields',
    items.every(
      (p) =>
        !('#anchor' in p) &&
        !('description' in p) &&
        !('tags' in p) &&
        !('metrics' in p) &&
        !('eyebrow' in p) &&
        (p.private ? p.linkEnabled === false : true),
    ),
  );
  check(
    'project cards carry no private/public status label config',
    !('privateLabel' in config.projects) && !('publicLabel' in config.projects),
  );
}

// ---------------------------------------------------------------------------
// 2. SVG structure, safety and budgets
// ---------------------------------------------------------------------------

group('assets');
const expectedFiles = allAssetNames(config).flatMap((name) => [assetFile(name, 'light'), assetFile(name, 'dark')]);
check('all expected light/dark SVG files exist', expectedFiles.every(exists));
const actualSvgFiles = fs
  .readdirSync(path.join(ROOT, 'assets'))
  .filter((f) => f.endsWith('.svg'))
  .map((f) => `assets/${f}`)
  .sort();
check(
  'no unexpected SVG files in assets/',
  actualSvgFiles.length === expectedFiles.length && [...expectedFiles].sort().every((f, i) => f === actualSvgFiles[i]),
  `${actualSvgFiles.length} svg files vs ${expectedFiles.length} expected`,
);

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  preserveOrder: true,
  allowBooleanAttributes: false,
  processEntities: true,
});

let totalBytes = 0;
let maxBytes = 0;
let maxFile = '';
for (const name of allAssetNames(config)) {
  for (const themeName of ['light', 'dark']) {
    const key = `${name}-${themeName}`;
    const svg = assets.get(key);
    check(`${key}: exists and is non-empty`, typeof svg === 'string' && svg.length > 0);
    if (!svg) continue;

    const bytes = Buffer.byteLength(svg, 'utf8');
    totalBytes += bytes;
    if (bytes > maxBytes) {
      maxBytes = bytes;
      maxFile = key;
    }
    check(`${key}: under 250 KB`, bytes <= MAX_FILE_BYTES, `${(bytes / 1024).toFixed(1)} KB`);

    // Well-formed XML
    const valid = XMLValidator.validate(svg);
    check(`${key}: well-formed XML`, valid === true, valid === true ? '' : JSON.stringify(valid.err).slice(0, 200));

    // Root size
    const rootMatch = svg.match(/^<svg\b[^>]*>/);
    const width = Number(rootMatch?.[0].match(/\bwidth="(\d+)"/)?.[1]);
    const height = Number(rootMatch?.[0].match(/\bheight="(\d+)"/)?.[1]);
    check(`${key}: root is responsive-width master SVG`, rootMatch && /viewBox="0 0 \d+ \d+"/.test(rootMatch[0]));
    if (FIXED_SIZE[name]) {
      check(
        `${key}: exact ${FIXED_SIZE[name][0]}×${FIXED_SIZE[name][1]} size`,
        width === FIXED_SIZE[name][0] && height === FIXED_SIZE[name][1],
        `${width}×${height}`,
      );
    } else {
      check(`${key}: master width 840`, width === 840, `${width}×${height}`);
      check(`${key}: height is a positive number`, Number.isFinite(height) && height > 100);
    }

    // Accessibility + embedded fonts + reduced motion
    check(`${key}: has <title> and <desc>`, /<title id="doc-title">[^<]+<\/title>/.test(svg) && /<desc id="doc-desc">[^<]+<\/desc>/.test(svg));
    check(`${key}: root exposes role=img and aria-labelledby`, /role="img"/.test(rootMatch?.[0] || '') && /aria-labelledby="doc-title doc-desc"/.test(rootMatch?.[0] || ''));
    const usesDisplay = /<text\b[^>]*class="[^"]*\bdisplay\b/.test(svg);
    check(
      `${key}: embeds Inter WOFF2 subset as data URI`,
      /@font-face\{[^}]*font-family:'Inter'[^}]*url\(data:font\/woff2;base64,/.test(svg),
    );
    check(
      usesDisplay
        ? `${key}: embeds Space Grotesk WOFF2 subset for display text`
        : `${key}: does not use display font without embedding it`,
      usesDisplay
        ? /@font-face\{[^}]*font-family:'Space Grotesk'[^}]*url\(data:font\/woff2;base64,/.test(svg)
        : true,
    );
    check(`${key}: honours prefers-reduced-motion`, /prefers-reduced-motion\s*:\s*reduce/.test(svg));
    check(`${key}: carries third-party font/icon licence comment`, /SIL OFL 1\.1/.test(svg) && /THIRD-PARTY-NOTICES\.md/.test(svg));

    // Forbidden elements / attributes / references
    const forbiddenTagHits = FORBIDDEN_TAGS.filter((tag) => new RegExp(`<${tag}\\b`, 'i').test(svg));
    check(`${key}: no forbidden elements (script/foreignObject/filter/…)`, forbiddenTagHits.length === 0, forbiddenTagHits.join(', '));
    check(`${key}: no inline event-handler attributes`, !/\son[a-z]{3,}\s*=/i.test(svg));
    check(`${key}: no javascript: URLs or CSS expressions`, !/javascript:/i.test(svg) && !/expression\s*\(/i.test(svg) && !/@import/i.test(svg));
    check(`${key}: no external http(s) references`, (svg.replace(/http:\/\/www\.w3\.org\/2000\/svg/g, '').replace(/http:\/\/www\.w3\.org\/1999\/xlink/g, '').match(/https?:\/\//g) || []).length === 0);
    const urls = [...svg.matchAll(/url\(([^)]+)\)/g)].map((m) => m[1].trim().replace(/^['"]|['"]$/g, ''));
    check(
      `${key}: every url() is a local fragment or data URI`,
      urls.every((u) => u.startsWith('#') || u.startsWith('data:')),
      urls.filter((u) => !u.startsWith('#') && !u.startsWith('data:')).slice(0, 3).join(', '),
    );

    // Theme sanity: uses its own theme surface/surface2 tokens
    const theme = config.theme[themeName];
    check(
      `${key}: uses ${themeName} surface tokens`,
      svg.includes(`stop-color="${theme.surface}"`) && svg.includes(`stop-color="${theme.surface2}"`),
    );

    // Parse and audit all attributes
    if (valid === true) {
      const tree = parser.parse(svg);
      let attrOk = true;
      let hrefOk = true;
      const attrBad = [];
      const hrefBad = [];
      let embeddedRaster = 0;
      const walk = (nodes) => {
        for (const node of nodes) {
          if (!node || typeof node !== 'object') continue;
          const tag = Object.keys(node).find((k) => k !== ':@' && k !== '#text' && k !== '#comment');
          if (tag) {
            const attrs = node[':@'] || {};
            for (const [attr, value] of Object.entries(attrs)) {
              const attrName = attr.replace(/^@_/, '');
              const val = String(value);
              if (/^on/i.test(attrName)) {
                attrOk = false;
                attrBad.push(attrName);
              }
              if (attrName === 'href' || attrName === 'xlink:href' || attrName === 'src') {
                if (attrName === 'src') {
                  hrefOk = false;
                  hrefBad.push('src attribute');
                } else if (!(val.startsWith('#') || val.startsWith('data:'))) {
                  hrefOk = false;
                  hrefBad.push(val.slice(0, 40));
                } else if (val.startsWith('data:image/')) {
                  embeddedRaster += 1;
                }
              }
            }
            walk(node[tag] || []);
          }
        }
      };
      walk(tree);
      check(`${key}: parsed attributes contain no event handlers`, attrOk, attrBad.join(', '));
      check(`${key}: all href values are fragments or data URIs`, hrefOk, hrefBad.join(', '));
      check(`${key}: at most one embedded raster (avatar)`, embeddedRaster <= 1);
    }
  }
}
check('total SVG size under 3 MB', totalBytes <= MAX_TOTAL_BYTES, `${(totalBytes / 1024).toFixed(1)} KB`);
check('largest SVG is reasonable', maxBytes <= MAX_FILE_BYTES, `${maxFile} ${(maxBytes / 1024).toFixed(1)} KB`);

// ---------------------------------------------------------------------------
// 3. Content checks inside SVGs
// ---------------------------------------------------------------------------

group('content');
{
  for (const t of ['light', 'dark']) {
    const hero = assets.get(`hero-${t}`);
    check(`hero-${t}: shows name and greeting`, hasText(hero, config.name) && hasText(hero, config.greeting.toUpperCase()));
    const chipCount = EXPECTED_IDENTITY.filter((label) => hasText(hero, label)).length;
    check(`hero-${t}: exactly the three identity chip labels`, chipCount === 3);
    const stack = assets.get(`stack-${t}`);
    const tileIcons = (stack.match(/data-icon="/g) || []).length;
    check(`stack-${t}: 32 icon tiles rendered`, tileIcons === 32, `${tileIcons}`);
    for (const [, labels] of EXPECTED_STACK) {
      for (const label of labels) {
        const count = (stack.match(new RegExp(`>${escapeRe(label)}<`, 'g')) || []).length;
        check(`stack-${t}: "${label}" appears exactly once as a visible label`, count === 1, `${count}`);
      }
    }
    for (const label of ['Python', 'PyTorch', 'Qiskit', 'Git']) {
      // Spot check that rendered icons come from the expected sources
      if (label === 'Python') check(`stack-${t}: Python uses Simple Icons path`, stack.includes('data-icon="siPython"'));
      if (label === 'PyTorch') check(`stack-${t}: PyTorch uses Simple Icons path`, stack.includes('data-icon="siPytorch"'));
      if (label === 'Qiskit') check(`stack-${t}: Qiskit uses Simple Icons path`, stack.includes('data-icon="siQiskit"'));
      if (label === 'Git') check(`stack-${t}: Git uses Simple Icons path`, stack.includes('data-icon="siGit"'));
    }
    check(
      `stack-${t}: neutral Lucide glyphs for RAG / SQL / Matplotlib`,
      ['database', 'file-search', 'chart-spline'].every((n) => stack.includes(`data-icon="${n}"`)),
    );

    const about = assets.get(`about-${t}`);
    check(`about-${t}: exact About sentence present as visible text`, flattenVisibleText(about).includes(EXPECTED_ABOUT));
    for (const name of SECTION_ASSET_NAMES) {
      const svg = assets.get(`${name}-${t}`);
      check(
        `${name}-${t}: removed section labels are absent`,
        REMOVED_SECTION_LABELS.every((label) => !hasText(svg, label)),
      );
    }
    check(
      `about-${t}: education strip is not rendered`,
      !flattenVisibleText(about).includes('B.Tech in Artificial Intelligence') &&
        !flattenVisibleText(about).includes('Amrita Vishwa Vidyapeetham') &&
        !flattenVisibleText(about).includes('Expected graduation'),
    );
  }

  // Projects: private cards
  for (const project of config.projects.items) {
    for (const t of ['light', 'dark']) {
      const svg = assets.get(`project-${project.id}-${t}`);
      const width = project.motif === 'network' ? 840 : 412;
      check(
        `project-${project.id}-${t}: no top gradient bar`,
        !svg.includes(`id="project-${project.id}-line"`) &&
          !svg.includes(`x="0" y="0" width="${width}" height="3"`),
      );
    }
    const isPrivate = project.private || !project.linkEnabled;
    if (!isPrivate) continue;
    for (const t of ['light', 'dark']) {
      const svg = assets.get(`project-${project.id}-${t}`);
      const visible = flattenVisibleText(svg);
      check(`project-${project.id}-${t}: title present`, svg.includes(project.title));
      check(
        `project-${project.id}-${t}: no "Private · Coming soon" status pill`,
        !hasText(svg, 'Private · Coming soon') && !visible.includes('Private · Coming soon'),
      );
      check(
        `project-${project.id}-${t}: no "SELECTED PROJECT" label`,
        !visible.toUpperCase().includes('SELECTED PROJECT'),
      );
      check(`project-${project.id}-${t}: no anchor element`, !/<a\b/i.test(svg));
      check(
        `project-${project.id}-${t}: no repository URL or github.com reference`,
        !/github\.com/i.test(svg) && !svg.includes(project.repository),
      );
    }
  }
}

// ---------------------------------------------------------------------------
// 4. Live numbers vs snapshot + rendered SVGs
// ---------------------------------------------------------------------------

group('data');
const fmt = new Intl.NumberFormat('en-US');
const formatPercent = (value) => {
  if (value >= 99.95) return '100%';
  if (value < 0.05) return '0%';
  return `${value.toFixed(1).replace(/\.0$/, '')}%`;
};

check('snapshot login matches config', snapshot.login === config.login);
check(
  'snapshot exposes only public fields',
  JSON.stringify(Object.keys(snapshot).sort()) ===
    JSON.stringify(['calendar', 'languages', 'login', 'metrics', 'name', 'repositories', 'source']),
);
check(
  'snapshot repositories contain only name/stars/language',
  snapshot.repositories.every(
    (r) => Object.keys(r).sort().join(',') === 'language,name,stars' && typeof r.name === 'string' && !/private/i.test(r.name),
  ),
);
check('snapshot source is an official GitHub source', /^github-/.test(snapshot.source));

{
  const cal = snapshot.calendar;
  const weeks = cal.weeks || [];
  const days = weeks.flatMap((w) => w.days);
  check('calendar spans 53 weeks', weeks.length === 53, `${weeks.length}`);
  check('calendar starts on a Sunday', new Date(`${cal.start}T00:00:00Z`).getUTCDay() === 0);
  check('calendar days are consecutive and in-window', days.every((d, i) => i === 0 || d.date > days[i - 1].date) && days[0].date === cal.start && days[days.length - 1].date === cal.end);
  check('calendar counts are non-negative integers', days.every((d) => Number.isInteger(d.count) && d.count >= 0));
  check(
    'calendar weekday fields are consistent',
    days.every((d) => (d.weekday ?? new Date(`${d.date}T00:00:00Z`).getUTCDay()) === new Date(`${d.date}T00:00:00Z`).getUTCDay()),
  );
  const windowDays = Math.round((new Date(`${cal.end}T00:00:00Z`) - new Date(`${cal.start}T00:00:00Z`)) / 86400000) + 1;
  check('calendar covers between 365 and 372 days', windowDays >= 365 && windowDays <= 372, `${windowDays}`);

  const total = days.reduce((sum, d) => sum + d.count, 0);
  const active = days.filter((d) => d.count > 0).length;
  const { current, longest } = streaks(days, cal.end);
  const m = snapshot.metrics;
  check('contributions12mo matches summed calendar days', m.contributions12mo === total, `${m.contributions12mo} vs ${total}`);
  check('activeDays matches calendar days > 0', m.activeDays === active, `${m.activeDays} vs ${active}`);
  check('currentStreak recomputes from calendar', m.currentStreak === current, `${m.currentStreak} vs ${current}`);
  check('longestStreak recomputes from calendar', m.longestStreak === longest, `${m.longestStreak} vs ${longest}`);
  check('current streak does not exceed longest', m.currentStreak <= m.longestStreak);
  check('ownedPublicRepos matches repository list length', m.ownedPublicRepos === snapshot.repositories.length);
  check('stars matches sum of repository stars', m.stars === snapshot.repositories.reduce((s, r) => s + r.stars, 0));
  check('followers is a non-negative integer', Number.isInteger(m.followers) && m.followers >= 0);

  // Languages
  const langs = snapshot.languages;
  const sumItemBytes = langs.items.reduce((s, i) => s + i.bytes, 0);
  const otherBytes = langs.other?.bytes || 0;
  check('language byte totals add up', langs.totalBytes === sumItemBytes + otherBytes);
  check('at most seven top languages listed', langs.items.length <= 7);
  check('languages sorted descending by bytes', langs.items.every((it, i) => i === 0 || langs.items[i - 1].bytes >= it.bytes));
  check(
    'language percentages derive from bytes',
    langs.items.every((it) => Math.abs(it.percent - (langs.totalBytes ? (it.bytes / langs.totalBytes) * 100 : 0)) < 1e-9),
  );
  if (langs.other) {
    check('other bucket excludes top languages and has positive bytes', langs.other.bytes > 0 && langs.items.length === 7);
    check('all percentages sum to ~100', Math.abs(langs.items.reduce((s, i) => s + i.percent, 0) + langs.other.percent - 100) < 1e-6);
  }

  // Stats SVG
  for (const t of ['light', 'dark']) {
    const stats = assets.get(`stats-${t}`);
    check(`stats-${t}: contributions value matches snapshot`, hasText(stats, fmt.format(m.contributions12mo)));
    check(`stats-${t}: active-days note matches snapshot`, stats.includes(`${fmt.format(m.activeDays)} active days in window`));
    check(`stats-${t}: owned public repos value matches snapshot`, hasText(stats, fmt.format(m.ownedPublicRepos)));
    check(`stats-${t}: stars value matches snapshot`, hasText(stats, fmt.format(m.stars)));
    check(`stats-${t}: followers value matches snapshot`, hasText(stats, fmt.format(m.followers)));
    check(`stats-${t}: labels state owned / non-fork public scope`, /OWNED PUBLIC|Owned public repos/.test(stats) && /non-fork/.test(stats));
    check(`stats-${t}: does not imply private data inclusion`, !/private repo|including private|all repos/i.test(stats));

    const langsSvg = assets.get(`languages-${t}`);
    if (langs.items.length === 0) {
      check(`languages-${t}: empty state rendered`, langsSvg.includes(config.languages.empty));
    } else {
      for (const item of langs.items) {
        check(`languages-${t}: ${item.name} label and ${formatPercent(item.percent)} percent rendered`, hasText(langsSvg, item.name) && hasText(langsSvg, formatPercent(item.percent)));
      }
      if (langs.other) check(`languages-${t}: Other bucket rendered`, hasText(langsSvg, 'Other'));
      check(`languages-${t}: repository scope is documented`, /non-fork, public repositories/.test(langsSvg));
    }

    const streakSvg = assets.get(`streak-${t}`);
    check(`streak-${t}: current streak matches snapshot`, streakSvg.includes(`current streak ${m.currentStreak} days`));
    check(`streak-${t}: longest streak matches snapshot`, streakSvg.includes(`longest streak ${m.longestStreak} days`));

    const contrib = assets.get(`contributions-${t}`);
    check(`contributions-${t}: summary matches snapshot`, contrib.includes(`${fmt.format(m.contributions12mo)} contributions · ${fmt.format(m.activeDays)} active days`));
    const cellCount = (contrib.match(/<rect /g) || []).length;
    check(`contributions-${t}: at least one cell per calendar day`, cellCount >= days.length, `${cellCount} rects for ${days.length} days`);
  }
  // Streak window label is generated from calendar dates; verify text appears in some form
  const streakSvg = assets.get('streak-light');
  const startLabel = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${cal.start}T00:00:00Z`));
  const endLabel = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${cal.end}T00:00:00Z`));
  check('streak SVG labels the exact 12-month window', streakSvg.includes(`${startLabel} – ${endLabel}`), `${startLabel} – ${endLabel}`);
}

// ---------------------------------------------------------------------------
// 5. README checks
// ---------------------------------------------------------------------------

group('readme');
{
  const names = readmeAssetOrder(config);
  const picRe = /<picture>\s*<source media="\(prefers-color-scheme: dark\)" srcset="([^"]+)">\s*<img src="([^"]+)" width="([^"]+)" alt="([^"]+)">\s*<\/picture>/g;
  const pictures = [...readme.matchAll(picRe)].map((m) => ({
    index: m.index,
    dark: m[1],
    light: m[2],
    width: m[3],
    alt: m[4],
    full: m[0],
  }));
  check('README contains one <picture> per asset pair', pictures.length === names.length, `${pictures.length} vs ${names.length}`);
  check(
    'README sections are in the required order',
    pictures.map((p) => p.light.match(/assets\/(.+)-light\.svg/)?.[1]).join('|') === names.join('|'),
    pictures.map((p) => p.light.match(/assets\/(.+)-light\.svg/)?.[1]).join('|'),
  );
  for (let i = 0; i < names.length; i += 1) {
    const name = names[i];
    const pic = pictures[i];
    if (!pic) {
      check(`${name}: picture present`, false);
      continue;
    }
    const darkFile = assetFile(name, 'dark');
    const lightFile = assetFile(name, 'light');
    const hash = crypto
      .createHash('sha256')
      .update((assets.get(`${name}-light`) || '') + (assets.get(`${name}-dark`) || ''))
      .digest('hex')
      .slice(0, 8);
    check(
      `${name}: dark/light srcset pair with valid content hash`,
      pic.dark === `${darkFile}?v=${hash}` && pic.light === `${lightFile}?v=${hash}`,
      `${pic.dark} / ${pic.light}`,
    );
    check(`${name}: dark source uses prefers-color-scheme: dark`, pic.full.includes('media="(prefers-color-scheme: dark)"'));
    check(`${name}: accessible non-empty alt text`, pic.alt.trim().length >= 8 && !/^image$/i.test(pic.alt.trim()));
  }

  // Widths
  const widthOf = (name) => pictures.find((p) => p.light.includes(`/${name}-light.svg`))?.width;
  check('hero/about/stack/graphs use 100% width', ['hero', 'about', 'stack', 'stats', 'languages', 'streak', 'contributions', 'footer', 'project-multi-agent-paper-review-system'].every((n) => widthOf(n) === '100%'));
  check('social buttons are 32.3% wide', config.socials.every((s) => widthOf(`social-${s.id}`) === '32.3%'));
  check('two small project cards are 49% wide', widthOf('project-openquantumn') === '49%' && widthOf('project-vicsek-jeffery-koopman') === '49%');
  check('CTA buttons are 36% wide', widthOf('button-contact') === '36%' && widthOf('button-repositories') === '36%');

  // Anchors
  const anchors = [...readme.matchAll(/<a href="([^"]+)">([\s\S]*?)<\/a>/g)].map((m) => ({ href: m[1], inner: m[2] }));
  const expectedHrefs = [
    ...config.socials.map((s) => s.url),
    'mailto:ujwal.tatavarthi@gmail.com',
    'https://github.com/TUj-007?tab=repositories',
  ];
  check(
    'README has exactly the expected social + CTA links',
    anchors.length === expectedHrefs.length && expectedHrefs.every((href) => anchors.some((a) => a.href === href)),
    anchors.map((a) => a.href).join(', '),
  );
  check('contact anchor wraps the contact button', anchors.some((a) => a.href.startsWith('mailto:') && a.inner.includes('button-contact-')));
  check('repositories anchor wraps the repositories button', anchors.some((a) => a.href.includes('tab=repositories') && a.inner.includes('button-repositories-')));
  config.socials.forEach((s) => {
    check(`${s.label} anchor wraps its icon button`, anchors.some((a) => a.href === s.url && a.inner.includes(`social-${s.id}-`)));
  });

  for (const project of config.projects.items) {
    const isPrivate = project.private || !project.linkEnabled;
    if (!isPrivate) continue;
    const pic = pictures.find((p) => p.light.includes(`/project-${project.id}-light.svg`));
    const before = pic ? readme.slice(Math.max(0, pic.index - 80), pic.index) : '';
    check(`README: ${project.title} card is not wrapped in an anchor`, pic && !/<a\b[^>]*>\s*$/.test(before));
    check(
      `README: no repository URL or raw link for private project ${project.title}`,
      !readme.includes(project.repository) && !new RegExp(`github\\.com/TUj-007/${escapeRe(project.title)}`, 'i').test(readme),
    );
  }

  // Raw HTML safety in README: only picture/source/img/a/div/br allowed
  const tags = [...readme.matchAll(/<\/?([a-zA-Z0-9-]+)/g)].map((m) => m[1].toLowerCase());
  const allowedTags = new Set(['div', 'picture', 'source', 'img', 'a']);
  check('README contains only safe HTML tags', tags.every((t) => allowedTags.has(t)), [...new Set(tags.filter((t) => !allowedTags.has(t)))].join(', '));
  check('README has no <script>, markdown links to project repos, or stray TODO markers', !/script|TODO|FIXME|localhost/i.test(readme));
  check('README ends with a trailing newline', readme.endsWith('\n'));
}

// ---------------------------------------------------------------------------
// 6. Privacy & location scan
// ---------------------------------------------------------------------------

group('privacy');
{
  const listTextFiles = (rel) => {
    const abs = path.join(ROOT, rel);
    if (!fs.existsSync(abs)) return [];
    const stat = fs.statSync(abs);
    if (stat.isFile()) return [rel];
    return fs.readdirSync(abs, { withFileTypes: true }).flatMap((entry) => {
      const child = `${rel}/${entry.name}`;
      return entry.isDirectory() ? listTextFiles(child) : [child];
    });
  };
  const scanFiles = [
    'README.md',
    'README-DEV.md',
    'THIRD-PARTY-NOTICES.md',
    'profile.json',
    '.profile/data.json',
    'scripts',
    '.github',
    ...fs
      .readdirSync(path.join(ROOT, 'assets'))
      .filter((f) => f.endsWith('.svg'))
      .map((f) => `assets/${f}`),
  ].flatMap(listTextFiles);
  let locationHits = [];
  for (const rel of scanFiles) {
    const text = read(rel);
    for (const re of FORBIDDEN_LOCATION) {
      if (re.test(text)) locationHits.push(`${rel}: ${re.source}`);
    }
    if (rel === '.profile/data.json') {
      if (/"(location|company|twitter_username|blog|bio|timezone)"/i.test(text)) locationHits.push(`${rel}: profile metadata field`);
    }
  }
  check('no location references in README, config, snapshot or SVGs', locationHits.length === 0, locationHits.join('; '));

  const projectHits = [];
  for (const project of config.projects.items) {
    if (!(project.private || !project.linkEnabled)) continue;
    for (const rel of ['README.md', '.profile/data.json', ...scanFiles.filter((f) => f.endsWith('.svg'))]) {
      const text = read(rel);
      if (text.includes(project.repository)) projectHits.push(`${rel}: ${project.repository}`);
    }
  }
  check('no private project repository paths leak into README, snapshot or SVGs', projectHits.length === 0, projectHits.join('; '));

  for (const rel of ['profile.json', '.profile/data.json', 'README.md']) {
    check(`${rel}: no fabricated-achievement keywords`, !/\b(award|winner|certified|rank\s*#|top\s*\d+%|hackathon\s+winner)\b/i.test(read(rel)));
  }
}

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------

const total = passes.length + fail.length;
console.log(`\nProfile validation: ${passes.length}/${total} checks passed.`);
console.log(`  SVG assets: ${expectedFiles.length} files, ${(totalBytes / 1024).toFixed(1)} KB total, largest ${(maxBytes / 1024).toFixed(1)} KB (${maxFile})`);
console.log(`  Snapshot: ${snapshot.metrics.contributions12mo} contributions, ${snapshot.metrics.activeDays} active days, ` +
  `${snapshot.metrics.ownedPublicRepos} owned public repos, ${snapshot.metrics.stars} stars, ${snapshot.metrics.followers} followers, ` +
  `streak ${snapshot.metrics.currentStreak}/${snapshot.metrics.longestStreak} days, ${snapshot.languages.items.length} languages`);
if (fail.length) {
  console.error(`\n${fail.length} check(s) failed:`);
  for (const f of fail) console.error(`  ✗ ${f}`);
  process.exitCode = 1;
} else {
  console.log('  ✓ all checks passed');
}
