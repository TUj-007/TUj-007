import {
  circle,
  ellipse,
  estimateTextWidth,
  f,
  formatNumber,
  line,
  linearGradient,
  path,
  pill,
  rect,
  sectionHeading,
  svgDocument,
  surfaceDefs,
  surfacePlate,
  text,
  sparkle,
} from './svg.mjs';
import { renderIcon } from './icons.mjs';
import { isDark, mixHex, rgba } from './theme.mjs';

const W = 840;

function formatPercent(value) {
  if (value >= 99.95) return '100%';
  if (value < 0.05) return '0%';
  return `${value.toFixed(1).replace(/\.0$/, '')}%`;
}

function prettyDate(iso, withYear = true) {
  const d = new Date(`${iso}T00:00:00Z`);
  const opts = withYear
    ? { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }
    : { month: 'short', day: 'numeric', timeZone: 'UTC' };
  return new Intl.DateTimeFormat('en-US', opts).format(d);
}

export async function statsSection(config, data, theme) {
  const w = W;
  const h = 316;
  const m = data.metrics;
  const p = theme.primary;
  const prefix = 'stats';
  const defs = [
    surfaceDefs(theme, p, prefix),
    linearGradient(`${prefix}-hero-tile`, [[0, p], [1, theme.indigo]], { x1: 0, y1: 0, x2: 1, y2: 1 }),
    linearGradient(`${prefix}-hero-sheen`, [[0, 'rgba(255,255,255,.24)'], [0.55, 'rgba(255,255,255,0)']], { x1: 0, y1: 0, x2: 0, y2: 1 }),
    `<clipPath id="${prefix}-hero-clip"><rect x="28" y="112" width="252" height="172" rx="28"/></clipPath>`,
  ].join('');

  const body = [surfacePlate(w, h, theme, prefix)];
  body.push(sectionHeading({ ...config.stats, theme, y: 76 }));

  // Contributions tile
  body.push(`<g class="rise" style="animation-delay:.08s">`);
  body.push(`<g clip-path="url(#${prefix}-hero-clip)">`);
  body.push(rect(28, 112, 252, 172, { rx: 28, fill: `url(#${prefix}-hero-tile)` }));
  body.push(rect(28, 112, 252, 172, { rx: 28, fill: `url(#${prefix}-hero-sheen)` }));
  body.push(
    `<g class="spin" style="transform-origin:254px 152px;opacity:.55">`,
    `<g transform="rotate(-20 254 152)">`,
    ellipse(254, 152, 78, 26, { fill: 'none', stroke: 'rgba(255,255,255,.42)', sw: 1.2 }),
    circle(332, 152, 3.4, { fill: '#FFFFFF' }),
    `</g></g>`,
  );
  body.push(circle(254, 152, 46, { fill: 'rgba(255,255,255,.08)', stroke: 'rgba(255,255,255,.2)', sw: 1 }));
  body.push(`</g>`);
  body.push(
    text(48, 143, config.stats.primary.label.toUpperCase(), {
      size: 10.5,
      fill: 'rgba(255,255,255,.82)',
      weight: 700,
      spacing: 1.6,
    }),
  );
  const primaryValue = formatNumber(m.contributions12mo);
  const primaryWidth = estimateTextWidth(primaryValue, 58, 0.58);
  const primarySize = primaryWidth <= 208 ? 58 : Math.max(30, Math.floor((58 * 208) / primaryWidth));
  body.push(
    text(46, 207, primaryValue, {
      size: primarySize,
      fill: '#FFFFFF',
      weight: 600,
      display: true,
      spacing: -2,
    }),
  );
  body.push(text(48, 236, config.stats.primary.sublabel, { size: 11.5, fill: 'rgba(255,255,255,.82)', weight: 500 }));
  body.push(text(48, 262, `${formatNumber(m.activeDays)} active days in window`, { size: 10.2, fill: 'rgba(255,255,255,.68)', weight: 500 }));
  body.push(renderIcon('ui:activity', 238, 128, 22, 'rgba(255,255,255,.9)', 2));
  body.push(`</g>`);

  const tileW = (520 - 24) / 3;
  config.stats.tiles.forEach((tile, i) => {
    const x = 292 + i * (tileW + 12);
    const y = 112;
    const value = m[tile.id] ?? 0;
    const accent = [theme.cyan, theme.violet, theme.primary][i % 3];
    body.push(`<g class="rise" style="animation-delay:${(0.15 + i * 0.07).toFixed(2)}s">`);
    body.push(
      rect(x, y, tileW, 172, {
        rx: 26,
        fill: theme.name === 'dark' ? rgba(theme.raised, 0.58) : rgba(theme.raised, 0.62),
        stroke: theme.borderSoft,
        sw: 1,
      }),
    );
    body.push(rect(x + 18, y + 20, 34, 34, { rx: 11, fill: rgba(accent, theme.name === 'dark' ? 0.15 : 0.1), stroke: rgba(accent, 0.22), sw: 1 }));
    body.push(renderIcon(tile.icon, x + 27, y + 29, 16, theme.name === 'dark' ? accent : theme.name === 'light' && i === 0 ? theme.primary : accent, 1.9));
    const valueStr = formatNumber(value);
    const valueWidth = estimateTextWidth(valueStr, 38, 0.58);
    const valueSize = valueWidth <= tileW - 36 ? 38 : Math.max(22, Math.floor((38 * (tileW - 36)) / valueWidth));
    body.push(
      text(x + 18, y + 98, valueStr, {
        size: valueSize,
        fill: theme.text,
        weight: 600,
        display: true,
        spacing: valueSize < 38 ? -0.6 : -1.2,
      }),
    );
    body.push(text(x + 18, y + 123, tile.label, { size: 11.2, fill: theme.text, weight: 600 }));
    body.push(text(x + 18, y + 141, tile.sublabel, { size: 9.8, fill: theme.muted, weight: 500 }));
    body.push(line(x + 18, y + 154, x + tileW - 18, y + 154, { stroke: theme.borderSoft, sw: 1 }));
    body.push(`<circle cx="${f(x + tileW - 24)}" cy="${y + 36}" r="2.5" fill="${accent}" class="twinkle" style="animation-delay:${(i * 0.6).toFixed(1)}s"/>`);
    body.push(`</g>`);
  });

  const desc = `${config.stats.title}: ${formatNumber(m.contributions12mo)} contributions and ${formatNumber(m.activeDays)} active days in the last 12 months; ${formatNumber(m.ownedPublicRepos)} owned public non-fork repositories; ${formatNumber(m.stars)} stars earned; ${formatNumber(m.followers)} followers.`;
  return svgDocument({ width: w, height: h, title: config.stats.title, desc, defs, body: body.join('\n'), theme });
}

export async function languagesSection(config, data, theme) {
  const w = W;
  const p = theme.primary;
  const items = data.languages.items;
  if (!items.length) {
    const h = 236;
    const defs = surfaceDefs(theme, p, 'langs');
    const body = [
      surfacePlate(w, h, theme, 'langs'),
      sectionHeading({ ...config.languages, theme, y: 76 }),
      text(32, 142, config.languages.empty, { size: 14, fill: theme.muted, weight: 500 }),
    ].join('\n');
    return svgDocument({ width: w, height: h, title: config.languages.title, desc: config.languages.empty, defs, body, theme });
  }

  const palette = [
    theme.primary,
    theme.cyan,
    theme.indigo,
    theme.violet,
    mixHex(theme.primary, theme.cyan, 0.5),
    mixHex(theme.indigo, theme.cyan, 0.45),
    mixHex(theme.violet, theme.primary, 0.45),
    theme.muted,
  ];
  const entries = items.map((entry, i) => ({
    name: entry.name,
    percent: entry.percent,
    color: palette[i % (palette.length - 1)],
  }));
  if (data.languages.other && data.languages.other.bytes > 0) {
    entries.push({ name: 'Other', percent: data.languages.other.percent, color: theme.muted });
  }
  const legendRows = Math.ceil(entries.length / 2);
  const h = 166 + legendRows * 36 + 26;
  const prefix = 'langs';
  const defs = [
    surfaceDefs(theme, p, prefix),
    `<clipPath id="${prefix}-bar-clip"><rect x="32" y="112" width="776" height="22" rx="11"/></clipPath>`,
  ].join('');

  const body = [surfacePlate(w, h, theme, prefix)];
  body.push(sectionHeading({ ...config.languages, theme, y: 76 }));
  body.push(rect(32, 112, 776, 22, { rx: 11, fill: theme.track }));
  body.push(`<g clip-path="url(#${prefix}-bar-clip)">`);
  let cursor = 32;
  entries.forEach((entry, i) => {
    const segW = (776 * entry.percent) / 100;
    body.push(
      `<g class="grow" style="animation-delay:${(0.12 + i * 0.05).toFixed(2)}s">`,
      rect(cursor, 112, Math.max(segW, 0), 22, { fill: entry.color }),
      rect(cursor, 112, Math.max(segW, 0), 8, { fill: 'rgba(255,255,255,.16)' }),
      `</g>`,
    );
    cursor += segW;
  });
  body.push(`</g>`);

  const colW = 368;
  entries.forEach((entry, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 32 + col * (colW + 40);
    const y = 162 + row * 36;
    body.push(`<g class="rise" style="animation-delay:${(0.16 + i * 0.04).toFixed(2)}s">`);
    body.push(circle(x + 5, y + 12, 5, { fill: entry.color }));
    body.push(text(x + 19, y + 16, entry.name, { size: 12.5, fill: theme.text, weight: 600 }));
    body.push(
      text(x + colW, y + 16, formatPercent(entry.percent), {
        size: 11.5,
        fill: theme.muted,
        weight: 600,
        anchor: 'end',
      }),
    );
    body.push(line(x, y + 29, x + colW, y + 29, { stroke: theme.borderSoft, sw: 1 }));
    body.push(`</g>`);
  });

  const desc = `${config.languages.title}: ${entries.map((e) => `${e.name} ${formatPercent(e.percent)}`).join(', ')}. Based on bytes of code in owned, non-fork, public repositories.`;
  return svgDocument({ width: w, height: h, title: config.languages.title, desc, defs, body: body.join('\n'), theme });
}

export async function streakSection(config, data, theme) {
  const w = W;
  const h = 252;
  const p = theme.primary;
  const prefix = 'streak';
  const m = data.metrics;
  const defs = [
    surfaceDefs(theme, p, prefix),
    linearGradient(`${prefix}-primary`, [[0, p], [1, theme.indigo]], { x1: 0, y1: 0, x2: 1, y2: 1 }),
    linearGradient(`${prefix}-sheen`, [[0, 'rgba(255,255,255,.2)'], [1, 'rgba(255,255,255,0)']], { x1: 0, y1: 0, x2: 0, y2: 1 }),
  ].join('');

  const body = [surfacePlate(w, h, theme, prefix)];
  body.push(sectionHeading({ ...config.streak, theme, y: 76 }));

  const tiles = [
    { ...config.streak.current, value: m.currentStreak, filled: true, accent: theme.cyan },
    { ...config.streak.longest, value: m.longestStreak, filled: false, accent: theme.violet },
  ];
  const tileW = (784 - 12) / 2;
  tiles.forEach((tile, i) => {
    const x = 32 + i * (tileW + 12);
    const y = 108;
    const fg = tile.filled ? '#FFFFFF' : theme.text;
    const sub = tile.filled ? 'rgba(255,255,255,.8)' : theme.muted;
    body.push(`<g class="rise" style="animation-delay:${(0.1 + i * 0.08).toFixed(2)}s">`);
    if (tile.filled) {
      body.push(rect(x, y, tileW, 104, { rx: 26, fill: `url(#${prefix}-primary)` }));
      body.push(rect(x, y, tileW, 104, { rx: 26, fill: `url(#${prefix}-sheen)` }));
      body.push(circle(x + tileW - 78, y + 40, 52, { fill: 'rgba(255,255,255,.05)', stroke: 'rgba(255,255,255,.14)', sw: 1 }));
      body.push(circle(x + tileW - 78, y + 40, 32, { fill: 'rgba(255,255,255,.06)' }));
    } else {
      body.push(rect(x, y, tileW, 104, {
        rx: 26,
        fill: theme.name === 'dark' ? rgba(theme.raised, 0.56) : rgba(theme.raised, 0.62),
        stroke: theme.borderSoft,
        sw: 1,
      }));
      body.push(circle(x + tileW - 68, y + 38, 44, { fill: 'none', stroke: rgba(tile.accent, 0.22), sw: 1, extra: 'stroke-dasharray="2 6"' }));
      body.push(circle(x + tileW - 68, y + 38, 27, { fill: rgba(tile.accent, 0.1) }));
    }
    body.push(rect(x + 18, y + 20, 46, 46, {
      rx: 15,
      fill: tile.filled ? 'rgba(255,255,255,.16)' : rgba(tile.accent, theme.name === 'dark' ? 0.16 : 0.1),
      stroke: tile.filled ? 'rgba(255,255,255,.25)' : rgba(tile.accent, 0.25),
      sw: 1,
    }));
    body.push(renderIcon(tile.icon, x + 31, y + 33, 20, tile.filled ? '#FFFFFF' : theme.name === 'dark' ? tile.accent : theme.violet));
    const valueText = formatNumber(tile.value);
    const valueW = estimateTextWidth(valueText, 42, 0.58);
    body.push(text(x + 82, y + 57, valueText, { size: 42, fill: fg, weight: 600, display: true, spacing: -1.2 }));
    body.push(text(x + 82 + valueW + 8, y + 57, config.streak.unit, { size: 14, fill: fg, weight: 600, opacity: tile.filled ? 0.9 : 0.85 }));
    body.push(text(x + 82, y + 80, tile.label, { size: 11.4, fill: fg, weight: 600 }));
    body.push(text(x + 82, y + 96, tile.sublabel, { size: 9.6, fill: sub, weight: 500, opacity: 0.92 }));
    body.push(`</g>`);
  });

  const windowText = `${prettyDate(data.calendar.start)} – ${prettyDate(data.calendar.end)}`;
  body.push(
    `<g class="fade" style="animation-delay:.45s">`,
    text(32, 234, `${config.streak.note} ${windowText}`, { size: 10.2, fill: theme.muted, weight: 500 }),
    `</g>`,
  );

  const desc = `${config.streak.title} for ${windowText}: current streak ${m.currentStreak} days, longest streak ${m.longestStreak} days. Longest streak is limited to the 12-month window.`;
  return svgDocument({ width: w, height: h, title: config.streak.title, desc, defs, body: body.join('\n'), theme });
}

export async function trophiesSection(config, data, theme) {
  const w = W;
  const p = theme.primary;
  const items = config.trophies.items;
  const prefix = 'trophies';
  const cols = 4;
  const tileW = (776 - 12 * (cols - 1)) / cols;
  const tileH = 132;
  const rows = Math.ceil(items.length / cols);
  const gridTop = 112;
  const gridBottom = gridTop + rows * tileH + (rows - 1) * 12;
  const h = gridBottom + 52;
  const accents = [p, theme.cyan, theme.indigo, theme.violet];
  const icons = ['folder-git-2', 'boxes', 'git-pull-request', 'flame', 'mountain', 'users', 'star', 'sparkles'];
  const earnedCount = items.filter((it) => (data.metrics[it.metric] ?? 0) >= it.threshold).length;
  const defs = surfaceDefs(theme, p, prefix);

  const body = [surfacePlate(w, h, theme, prefix)];
  body.push(
    sectionHeading({
      eyebrow: config.trophies.eyebrow,
      title: config.trophies.title,
      badge: `${earnedCount} of ${items.length} earned`,
      theme,
      y: 76,
    }),
  );

  items.forEach((item, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = 32 + col * (tileW + 12);
    const y = gridTop + row * (tileH + 12);
    const value = data.metrics[item.metric] ?? 0;
    const earned = value >= item.threshold;
    const progress = Math.max(0, Math.min(1, value / item.threshold));
    const accent = accents[i % accents.length];
    body.push(`<g class="rise" style="animation-delay:${(0.08 + i * 0.045).toFixed(3)}s">`);
    body.push(
      rect(x, y, tileW, tileH, {
        rx: 22,
        fill: earned
          ? rgba(accent, theme.name === 'dark' ? 0.13 : 0.07)
          : theme.name === 'dark'
            ? rgba(theme.raised, 0.3)
            : rgba(theme.raised, 0.36),
        stroke: earned ? rgba(accent, 0.42) : theme.borderSoft,
        sw: 1.2,
        extra: earned ? '' : 'stroke-dasharray="3 5"',
      }),
    );
    body.push(circle(x + 35, y + 35, 18, {
      fill: earned ? rgba(accent, theme.name === 'dark' ? 0.2 : 0.12) : 'transparent',
      stroke: earned ? rgba(accent, 0.45) : theme.border,
      sw: 1,
    }));
    body.push(renderIcon(`ui:${icons[i % icons.length]}`, x + 27, y + 27, 16, earned ? (theme.name === 'dark' ? accent : accent) : theme.faint, 1.9));
    // status chip
    const label = earned ? 'EARNED' : 'LOCKED';
    const chipW = earned ? 60 : 56;
    const chipX = x + tileW - chipW - 14;
    body.push(rect(chipX, y + 20, chipW, 22, {
      rx: 11,
      fill: earned ? rgba(accent, theme.name === 'dark' ? 0.18 : 0.11) : 'transparent',
      stroke: earned ? rgba(accent, 0.3) : theme.borderSoft,
      sw: 1,
    }));
    body.push(renderIcon(earned ? 'ui:check' : 'ui:lock', chipX + 8, y + 27, 9, earned ? (theme.name === 'dark' ? accent : accent) : theme.faint, 2.4));
    body.push(text(chipX + 21, y + 34.5, label, { size: 8.2, fill: earned ? (theme.name === 'dark' ? accent : accent) : theme.muted, weight: 700, spacing: 0.8 }));
    body.push(text(x + 16, y + 80, item.name, { size: 15.5, fill: earned ? theme.text : theme.muted, weight: 600, display: true, spacing: -0.2 }));
    body.push(text(x + 16, y + 98, item.criterion, { size: 9.6, fill: theme.muted, weight: 500 }));
    body.push(rect(x + 16, y + 110, tileW - 32, 4, { rx: 2, fill: theme.track }));
    if (progress > 0) {
      body.push(rect(x + 16, y + 110, Math.max(4, (tileW - 32) * progress), 4, { rx: 2, fill: earned ? accent : theme.faint, opacity: earned ? 0.95 : 0.7 }));
    }
    body.push(`</g>`);
  });

  body.push(
    `<g class="fade" style="animation-delay:.5s">`,
    rect(32, gridBottom + 18, 14, 14, { rx: 4, fill: rgba(p, 0.2), stroke: rgba(p, 0.4), sw: 1 }),
    renderIcon('ui:trophy', 34.5, gridBottom + 20.5, 9, theme.primary, 2.2),
    text(54, gridBottom + 29, `${config.trophies.badge}. Every badge uses the public metrics shown alongside this cabinet.`, {
      size: 10.2,
      fill: theme.muted,
      weight: 500,
    }),
    `</g>`,
  );

  const desc = `${config.trophies.title}: ${earnedCount} of ${items.length} earned. ${items
    .map((it) => `${it.name} (${it.criterion}) — ${(data.metrics[it.metric] ?? 0) >= it.threshold ? 'earned' : 'locked'}`)
    .join('; ')}.`;
  return svgDocument({ width: w, height: h, title: config.trophies.title, desc, defs, body: body.join('\n'), theme });
}

function levelColors(theme) {
  if (isDark(theme)) return ['#11233D', '#173F70', '#1E5FA8', '#2F86E0', '#6DCBFF'];
  return ['#E8EFF9', '#C8DBFA', '#8DB6F4', '#4087EC', '#1463E6'];
}

function weekLevel(count) {
  if (count <= 0) return 0;
  if (count <= 3) return 1;
  if (count <= 6) return 2;
  if (count <= 9) return 3;
  return 4;
}

function pacmanSprite() {
  return `<g class="arcade-mover">
    <animateMotion dur="17s" repeatCount="indefinite" rotate="0" path="M -24 0 L 792 0"/>
    <circle cx="0" cy="0" r="10" fill="rgba(255,210,74,.16)"/>
    <path d="M 0 0 L 5.1 -4.7 A 7 7 0 1 0 5.1 4.7 Z" fill="#FFD24A"/>
    <circle cx="-1.7" cy="-2.8" r="1.1" fill="#3B2600"/>
  </g>`;
}

function ghostSprite(color, begin) {
  return `<g class="arcade-mover">
    <animateMotion dur="17s" repeatCount="indefinite" rotate="0" begin="${begin}s" path="M -24 0 L 792 0"/>
    <path d="M -6.4 5.6 V -1 A 6.4 6.4 0 0 1 6.4 -1 V 5.6 L 3.9 3.8 L 1.3 5.6 L -1.3 3.8 L -3.9 5.6 Z" fill="${color}" stroke="rgba(6,13,26,.28)" stroke-width=".7"/>
    <circle cx="-2.3" cy="-1.4" r="1.7" fill="#FFFFFF"/>
    <circle cx="2.3" cy="-1.4" r="1.7" fill="#FFFFFF"/>
    <circle cx="-1.5" cy="-1.4" r="0.85" fill="#0A1B35"/>
    <circle cx="3.1" cy="-1.4" r="0.85" fill="#0A1B35"/>
  </g>`;
}

export async function contributionsSection(config, data, theme) {
  const w = W;
  const p = theme.primary;
  const weeks = data.calendar.weeks;
  const prefix = 'contrib';
  const x0 = 64;
  const step = Math.min(14, 748 / Math.max(1, weeks.length));
  const cell = step - 3;
  const gridW = weeks.length * step - 3;
  const gridY = 128;
  const gridH = 7 * step - 3;
  const h = gridY + gridH + 66;
  const levelFill = levelColors(theme);
  const defs = [
    surfaceDefs(theme, p, prefix),
    `<clipPath id="${prefix}-graph-clip"><rect x="${f(x0 - 6)}" y="${gridY - 6}" width="${f(gridW + 12)}" height="${f(gridH + 12)}" rx="10"/></clipPath>`,
    linearGradient(`${prefix}-legend`, [[0, levelFill[0]], [1, levelFill[4]]], { x1: 0, y1: 0, x2: 1, y2: 0 }),
  ].join('');

  const body = [surfacePlate(w, h, theme, prefix)];
  body.push(sectionHeading({ ...config.contributions, theme, y: 76 }));

  // Month labels
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  let lastMonth = -1;
  let lastLabelX = -100;
  let monthMarkup = '';
  weeks.forEach((week, wi) => {
    const first = week.days[0];
    if (!first) return;
    const month = new Date(`${first.date}T00:00:00Z`).getUTCMonth();
    const x = x0 + wi * step;
    if (month !== lastMonth && x - lastLabelX >= 38) {
      monthMarkup += text(x, gridY - 10, months[month], { size: 9.3, fill: theme.muted, weight: 700, spacing: 1.1 });
      lastLabelX = x;
    }
    lastMonth = month;
  });
  body.push(`<g class="fade" style="animation-delay:.1s">${monthMarkup}</g>`);

  // Weekday labels
  [['MON', 1], ['WED', 3], ['FRI', 5]].forEach(([label, row]) => {
    body.push(
      text(x0 - 10, gridY + row * step + cell * 0.82, label, {
        size: 9.1,
        fill: theme.muted,
        weight: 600,
        anchor: 'end',
        spacing: 0.4,
      }),
    );
  });

  // Cells
  const cells = [];
  weeks.forEach((week, wi) => {
    week.days.forEach((day) => {
      const row = day.weekday ?? new Date(`${day.date}T00:00:00Z`).getUTCDay();
      const x = x0 + wi * step;
      const y = gridY + row * step;
      const lvl = weekLevel(day.count);
      cells.push(
        `<rect x="${f(x)}" y="${f(y)}" width="${f(cell)}" height="${f(cell)}" rx="${f(Math.min(3, cell * 0.27))}" fill="${levelFill[lvl]}"><title>${day.count} contribution${day.count === 1 ? '' : 's'} on ${prettyDate(day.date)}</title></rect>`,
      );
    });
  });
  const total = data.metrics.contributions12mo;
  body.push(`<g class="fade" style="animation-delay:.16s">${cells.join('')}</g>`);

  // Arcade overlay
  const laneY = gridY + 3 * step + cell / 2;
  body.push(
    `<g clip-path="url(#${prefix}-graph-clip)">`,
    `<g transform="translate(0 ${f(laneY)})">`,
    ghostSprite('#FF6B9E', 1.7),
    ghostSprite('#5BE7D2', 3.1),
    pacmanSprite(),
    `</g>`,
    `</g>`,
  );

  // Legend
  const legendY = h - 34;
  body.push(
    `<g class="fade" style="animation-delay:.35s">`,
    text(32, legendY + 10, config.contributions.legendLess, { size: 10.2, fill: theme.muted, weight: 500 }),
  );
  let lx = 32 + estimateTextWidth(config.contributions.legendLess, 10.2, 0.54) + 9;
  for (let i = 0; i < 5; i += 1) {
    body.push(rect(lx + i * 15, legendY, 11, 11, { rx: 3, fill: levelFill[i] }));
  }
  body.push(
    text(lx + 5 * 15 + 5, legendY + 10, config.contributions.legendMore, { size: 10.2, fill: theme.muted, weight: 500 }),
    text(
      808,
      legendY + 10,
      `${formatNumber(total)} ${config.contributions.summary} · ${formatNumber(data.metrics.activeDays)} ${config.contributions.activeLabel}`,
      { size: 10.2, fill: theme.muted, weight: 600, anchor: 'end' },
    ),
    `</g>`,
  );

  const desc = `${config.contributions.title} for ${prettyDate(data.calendar.start)} to ${prettyDate(data.calendar.end)}: ${total} contributions across ${data.metrics.activeDays} active days. A Pac-Man and two ghosts move across the graph as a decorative arcade overlay.`;
  return svgDocument({ width: w, height: h, title: config.contributions.title, desc, defs, body: body.join('\n'), theme });
}
