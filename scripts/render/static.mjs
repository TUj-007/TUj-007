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
  radialGradient,
  rect,
  svgDocument,
  surfaceDefs,
  surfacePlate,
  text,
  sparkle,
} from './svg.mjs';
import { renderIcon } from './icons.mjs';
import { accentPair, rgba } from './theme.mjs';

const W = 840;

function wrapWords(str, maxWidth, size, factor = 0.56) {
  const words = str.split(' ');
  const lines = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (current && estimateTextWidth(next, size, factor) > maxWidth) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function fitSize(str, maxWidth, preferred, factor = 0.6, min = 18) {
  const est = estimateTextWidth(str, preferred, factor);
  if (est <= maxWidth) return preferred;
  return Math.max(min, Math.floor((preferred * maxWidth) / est));
}

export async function heroSection(config, theme, ctx = {}) {
  const w = W;
  const h = 340;
  const p = theme.primary;
  const c = theme.cyan;
  const v = theme.violet;
  const avatarUri = ctx.avatarUri || null;
  const prefix = 'hero';
  const nameSize = fitSize(config.name, 486, 54, 0.6, 36);

  const defs = [
    surfaceDefs(theme, p, prefix),
    `<clipPath id="hero-card-clip"><rect width="${w}" height="${h}" rx="32"/></clipPath>`,
    `<clipPath id="hero-ava-clip"><rect x="48" y="66" width="212" height="212" rx="62"/></clipPath>`,
    linearGradient('hero-frame', [
      [0, p],
      [0.45, c],
      [0.75, v],
      [1, theme.border],
    ], { x1: 0, y1: 0, x2: 1, y2: 1 }),
    radialGradient('hero-ava-bg', [
      [0, theme.raised2],
      [1, theme.surface],
    ], { cx: 0.4, cy: 0.3, r: 0.85 }),
    linearGradient('hero-name-fill', [
      [0, theme.text],
      [1, theme.name === 'dark' ? '#A9D4FF' : '#173C78'],
    ], { x1: 0, y1: 0, x2: 1, y2: 0 }),
  ].join('');

  const stars = [
    [300, 54, 3.5, c, '.75'],
    [782, 64, 4, v, '.8'],
    [746, 280, 2.5, p, '.7'],
    [560, 50, 2, p, '.55'],
  ]
    .map(
      ([x, y, r, fill, op], i) =>
        `<circle class="twinkle" style="animation-delay:${(i * 0.7).toFixed(1)}s" cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="${op}"/>`,
    )
    .join('');

  const ticks = [];
  for (let i = 0; i <= 18; i += 1) {
    const x = 314 + i * 27.4;
    ticks.push(line(x, 284, x, i % 6 === 0 ? 294 : 289, { stroke: theme.border, sw: 1, opacity: i % 6 === 0 ? 0.95 : 0.55 }));
  }
  ticks.push(line(314, 283, 808, 283, { stroke: theme.border, sw: 1, opacity: 0.8 }));
  ticks.push(circle(314 + 3 * 27.4, 283, 3.2, { fill: c }));
  ticks.push(circle(314 + 14 * 27.4, 283, 2.4, { fill: v }));

  const orbit = `
    <g clip-path="url(#hero-card-clip)">
      <rect width="${w}" height="${h}" fill="url(#hero-grid)" opacity="${theme.name === 'dark' ? 0.3 : 0.4}"/>
      ${stars}
      <circle cx="154" cy="170" r="150" fill="url(#hero-halo)" opacity=".75"/>
      <g class="spin" style="transform-origin:154px 170px">
        <g transform="rotate(-25 154 170)">
          <ellipse cx="154" cy="170" rx="132" ry="48" fill="none" stroke="${rgba(c, 0.42)}" stroke-width="1.3" stroke-dasharray="2 8" stroke-linecap="round"/>
          <circle cx="286" cy="170" r="4.2" fill="${c}"/>
          <circle cx="286" cy="170" r="8" fill="${rgba(c, 0.18)}"/>
        </g>
      </g>
      <g class="spin-rev" style="transform-origin:154px 170px">
        <g transform="rotate(35 154 170)">
          <ellipse cx="154" cy="170" rx="126" ry="38" fill="none" stroke="${rgba(v, 0.45)}" stroke-width="1.4"/>
          <circle cx="28" cy="170" r="3.6" fill="${v}"/>
          <circle cx="28" cy="170" r="7.5" fill="${rgba(v, 0.16)}"/>
        </g>
      </g>
      <circle cx="154" cy="170" r="124" fill="none" stroke="${rgba(p, 0.16)}" stroke-width="1"/>
      <circle cx="154" cy="170" r="116" fill="none" stroke="${rgba(theme.text, 0.06)}" stroke-width="1"/>
    </g>`;

  const avatar = avatarUri
    ? `<image href="${avatarUri}" x="48" y="66" width="212" height="212" preserveAspectRatio="xMidYMid slice" clip-path="url(#hero-ava-clip)"/>
       <rect x="48" y="66" width="212" height="212" rx="62" fill="none" stroke="${rgba(theme.text, 0.14)}" stroke-width="1"/>`
    : `<rect x="48" y="66" width="212" height="212" rx="62" fill="url(#hero-ava-bg)"/>
       <circle cx="154" cy="170" r="72" fill="none" stroke="${rgba(p, 0.35)}" stroke-width="1" stroke-dasharray="3 7"/>
       ${text(154, 190, 'UT', { size: 64, fill: theme.text, weight: 600, anchor: 'middle', display: true, spacing: -2 })}`;

  const frame = `
    <g class="rise" style="animation-delay:.08s">
      <rect x="38" y="54" width="232" height="232" rx="70" fill="none" stroke="url(#hero-frame)" stroke-width="2"/>
      <rect x="43" y="59" width="222" height="222" rx="66" fill="${rgba(theme.surface, 0.78)}"/>
      ${avatar}
      <circle cx="248" cy="250" r="15" fill="${theme.surface}" stroke="${rgba(c, 0.5)}" stroke-width="1.5"/>
      ${sparkle(248, 250, 7.5, c, 0.95, '')}
    </g>`;

  let chips = '';
  let chipX = 314;
  config.identity.forEach((item, i) => {
    const result = pill(chipX, 207, item.label, {
      icon: item.icon,
      height: 36,
      size: 12.5,
      padX: 13,
      weight: 650,
      fill: i === 0 ? rgba(p, theme.name === 'dark' ? 0.2 : 0.12) : theme.name === 'dark' ? rgba(theme.raised, 0.8) : rgba(theme.raised, 0.72),
      stroke: i === 0 ? rgba(p, 0.5) : theme.border,
      textFill: theme.text,
      iconColor: i === 0 ? (theme.name === 'dark' ? c : p) : theme.primary,
    });
    chips += `<g class="rise" style="animation-delay:${(0.32 + i * 0.08).toFixed(2)}s">${result.svg}</g>`;
    chipX += result.width + 8;
  });

  const body = [
    surfacePlate(w, h, theme, prefix),
    orbit,
    frame,
    `<g class="rise" style="animation-delay:.12s">`,
    text(314, 100, config.greeting.toUpperCase(), {
      size: 11.5,
      fill: c,
      weight: 700,
      spacing: 2.4,
    }),
    `</g>`,
    `<g class="rise" style="animation-delay:.18s">`,
    text(312, 163, config.name, {
      size: nameSize,
      fill: 'url(#hero-name-fill)',
      weight: 600,
      display: true,
      spacing: -1.6,
    }),
    `</g>`,
    `<g class="rise" style="animation-delay:.25s">`,
    rect(314, 181, 64, 3.5, { rx: 1.75, fill: 'url(#hero-underline)' }),
    circle(392, 182.75, 2.5, { fill: c, opacity: 0.9 }),
    circle(402, 182.75, 1.8, { fill: v, opacity: 0.7 }),
    `</g>`,
    chips,
    `<g class="fade" style="animation-delay:.55s">${ticks.join('')}</g>`,
    `<g class="float-slow" style="animation-delay:.4s">${sparkle(795, 294, 5, c, 0.7)}</g>`,
  ].join('\n');

  return svgDocument({
    width: w,
    height: h,
    title: `${config.name} — AI Engineer, Machine Learning, Quantum Computing`,
    desc: `Profile banner for ${config.name}: ${config.identity.map((i) => i.label).join(', ')}.`,
    defs: defs + linearGradient('hero-underline', [[0, p], [1, v]], { x1: 0, y1: 0, x2: 1, y2: 0 }),
    body,
    theme,
  });
}

export async function socialSection(social, config, theme) {
  const w = 272;
  const h = 68;
  const p = theme.primary;
  const prefix = `social-${social.id}`;
  const defs = surfaceDefs(theme, p, prefix);
  const labelSize = social.id === 'email' ? 12.5 : 14;
  const body = [
    surfacePlate(w, h, theme, prefix, 22),
    `<g class="rise" style="animation-delay:.08s">`,
    rect(16, 15, 38, 38, {
      rx: 12,
      fill: rgba(p, theme.name === 'dark' ? 0.16 : 0.1),
      stroke: rgba(p, theme.name === 'dark' ? 0.3 : 0.2),
      sw: 1,
    }),
    renderIcon(social.icon, 25, 24, 20, theme.name === 'dark' ? theme.cyan : theme.primary),
    text(66, 31, social.label, { size: labelSize, fill: theme.text, weight: 650 }),
    text(66, 47, social.handle, { size: social.id === 'email' ? 10.2 : 10.8, fill: theme.muted, weight: 500 }),
    renderIcon('ui:arrow-up-right', 236, 26, 16, theme.faint, 1.8),
    `</g>`,
  ].join('\n');
  return svgDocument({
    width: w,
    height: h,
    title: `${social.label} — ${social.label === 'Email' ? social.handle : social.handle}`,
    desc: `Link to ${social.label}: ${social.handle}.`,
    defs,
    body,
    theme,
  });
}

export async function aboutSection(config, theme) {
  const w = W;
  const h = 362;
  const p = theme.primary;
  const v = theme.violet;
  const c = theme.cyan;
  const prefix = 'about';
  const defs = [
    surfaceDefs(theme, p, prefix),
    `<clipPath id="about-card-clip"><rect width="${w}" height="${h}" rx="32"/></clipPath>`,
    radialGradient('about-glow', [
      [0, v, theme.name === 'dark' ? 0.16 : 0.09],
      [1, v, 0],
    ], { cx: 0.5, cy: 0.5, r: 0.5 }),
  ].join('');

  const lines = config.about.lines;
  const y0 = 137;
  const lead = 38;
  const quote =
    `<text x="76" y="${y0}" font-size="26.5" font-weight="500" fill="${theme.text}" class="display" letter-spacing="-0.3">` +
    `${lines
      .map((ln, i) => {
        let inner;
        if (i === 0) {
          inner = `Creating <tspan fill="${p}" font-weight="600">Agentic AI</tspan>, Scientific Computing,`;
        } else if (i === 2) {
          inner = `<tspan fill="${v}" font-weight="600">Quantum Visualisation</tspan>, Physics simulations`;
        } else {
          inner = ln;
        }
        return `<tspan x="76" dy="${i === 0 ? 0 : lead}">${inner}</tspan>`;
      })
      .join('')}</text>`;

  const education = config.about.education;
  const stripY = 252;
  const stripH = 78;

  const body = [
    surfacePlate(w, h, theme, prefix),
    `<g clip-path="url(#about-card-clip)">`,
    rect(0, 0, w, h, { fill: 'url(#about-grid)', opacity: theme.name === 'dark' ? 0.25 : 0.35 }),
    circle(770, 30, 150, { fill: 'url(#about-glow)' }),
    `<g class="spin-rev" style="transform-origin:806px 44px">`,
    circle(806, 44, 62, { fill: 'none', stroke: rgba(p, 0.14), sw: 1, extra: 'stroke-dasharray="2 8"' }),
    circle(806, 44, 92, { fill: 'none', stroke: rgba(v, 0.1), sw: 1 }),
    `</g>`,
    `</g>`,
    text(31, 155, '“', { size: 108, fill: rgba(p, theme.name === 'dark' ? 0.34 : 0.22), weight: 600, display: true }),
    `<g class="rise" style="animation-delay:.08s">`,
    text(32, 62, config.about.eyebrow, { size: 10.5, fill: p, weight: 700, spacing: 1.7 }),
    text(32, 92, config.about.title, { size: 28, fill: theme.text, weight: 600, display: true, spacing: -0.5 }),
    `</g>`,
    `<g class="rise" style="animation-delay:.16s">${quote}</g>`,
    line(32, 237, 808, 237, { stroke: theme.borderSoft, sw: 1 }),
    `<g class="rise" style="animation-delay:.26s">`,
    rect(32, stripY, 776, stripH, {
      rx: 22,
      fill: theme.name === 'dark' ? rgba(theme.raised, 0.58) : rgba(theme.raised, 0.64),
      stroke: theme.borderSoft,
      sw: 1,
    }),
    rect(52, stripY + 19, 40, 40, {
      rx: 13,
      fill: rgba(p, theme.name === 'dark' ? 0.17 : 0.1),
      stroke: rgba(p, theme.name === 'dark' ? 0.28 : 0.18),
      sw: 1,
    }),
    renderIcon('ui:graduation-cap', 62, stripY + 29, 20, theme.name === 'dark' ? c : p),
    text(104, stripY + 22, education.label.toUpperCase(), { size: 9.2, fill: theme.muted, weight: 700, spacing: 1.5 }),
    text(104, stripY + 42, education.degree, { size: 13.2, fill: theme.text, weight: 600 }),
    text(104, stripY + 61, education.specialization, { size: 10.8, fill: theme.muted, weight: 500 }),
    line(491, stripY + 17, 491, stripY + 61, { stroke: theme.border, sw: 1 }),
    rect(507, stripY + 19, 40, 40, {
      rx: 13,
      fill: rgba(v, theme.name === 'dark' ? 0.17 : 0.09),
      stroke: rgba(v, theme.name === 'dark' ? 0.28 : 0.18),
      sw: 1,
    }),
    renderIcon('ui:landmark', 517, stripY + 29, 20, theme.name === 'dark' ? v : theme.violet),
    text(559, stripY + 22, 'INSTITUTION', { size: 9.2, fill: theme.muted, weight: 700, spacing: 1.5 }),
    text(559, stripY + 42, education.institution, { size: 13.2, fill: theme.text, weight: 600 }),
    text(559, stripY + 61, education.graduation, { size: 10.8, fill: theme.muted, weight: 500 }),
    `</g>`,
    `<g class="twinkle" style="animation-delay:1.2s">${sparkle(752, 118, 7, c, 0.65)}</g>`,
  ].join('\n');

  return svgDocument({
    width: w,
    height: h,
    title: 'About Ujwal Tatavarthi',
    desc: `${config.about.quote}. ${education.degree}, ${education.specialization}, ${education.institution}. ${education.graduation}.`,
    defs,
    body,
    theme,
  });
}

export function stackLayout(config) {
  const tilesX = 244;
  const tileW = 128;
  const tileH = 64;
  const gap = 10;
  const cols = 4;
  const rowPad = 8;
  const headerBottom = 112;
  let y = headerBottom;
  const rows = [];
  config.stack.categories.forEach((cat, index) => {
    const itemRows = Math.ceil(cat.items.length / cols);
    const contentH = itemRows * tileH + (itemRows - 1) * gap;
    const rowH = contentH + rowPad * 2;
    rows.push({ ...cat, index, y, rowH, itemRows, contentH });
    y += rowH + 8;
  });
  const height = y - 8 + 28;
  return { rows, height, tilesX, tileW, tileH, gap, cols, rowPad };
}

export async function stackSection(config, theme) {
  const w = W;
  const layout = stackLayout(config);
  const h = layout.height;
  const p = theme.primary;
  const prefix = 'stack';
  const accents = [p, theme.cyan, theme.indigo, theme.violet];
  const defs = surfaceDefs(theme, p, prefix);
  const body = [surfacePlate(w, h, theme, prefix)];

  // Heading
  body.push(
    `<g class="rise" style="animation-delay:.04s">`,
    rect(32, 38, 18, 3, { rx: 1.5, fill: p }),
    text(58, 42.5, config.stack.eyebrow, { size: 10.5, fill: p, weight: 700, spacing: 1.7 }),
    text(32, 80, config.stack.title, { size: 28, fill: theme.text, weight: 600, display: true, spacing: -0.5 }),
    `</g>`,
  );
  const badge = config.stack.subtitle;
  const bw = Math.ceil(estimateTextWidth(badge, 10.5, 0.54) + 28);
  const bx = 808 - bw;
  body.push(
    `<g class="fade" style="animation-delay:.15s">`,
    rect(bx, 53, bw, 28, {
      rx: 14,
      fill: theme.name === 'dark' ? rgba(p, 0.11) : rgba(p, 0.08),
      stroke: rgba(p, theme.name === 'dark' ? 0.3 : 0.22),
      sw: 1,
    }),
    text(bx + 14, 71, badge, { size: 10.5, fill: theme.muted, weight: 600 }),
    `</g>`,
  );

  let globalIndex = 0;
  layout.rows.forEach((row, ri) => {
    const accent = accents[ri % accents.length];
    const lines = wrapWords(row.title, 176, 13.6, 0.57);
    const labelLines = lines.slice(0, 3);
    const blockH = 14 + 22 + labelLines.length * 17 + 16;
    const top = row.y + (row.rowH - blockH) / 2;
    body.push(`<g class="rise" style="animation-delay:${(0.1 + ri * 0.055).toFixed(2)}s">`);
    body.push(
      rect(24, row.y, 792, row.rowH, {
        rx: 20,
        fill: theme.name === 'dark' ? rgba(theme.raised, 0.5) : rgba(theme.raised, 0.52),
      }),
    );
    body.push(text(42, top + 10, String(ri + 1).padStart(2, '0'), { size: 9.5, fill: accent, weight: 700, spacing: 1.6 }));
    labelLines.forEach((ln, li) => {
      body.push(text(42, top + 33 + li * 17, ln, { size: 13.6, fill: theme.text, weight: 600 }));
    });
    body.push(
      text(42, top + 33 + labelLines.length * 17 + 11, `${row.items.length} ${row.items.length === 1 ? 'tool' : 'tools'}`, {
        size: 10.2,
        fill: theme.muted,
        weight: 500,
      }),
    );
    const gridTop = row.y + (row.rowH - row.contentH) / 2;
    row.items.forEach((item, idx) => {
      const col = idx % layout.cols;
      const lineIdx = Math.floor(idx / layout.cols);
      const tx = layout.tilesX + col * (layout.tileW + layout.gap);
      const ty = gridTop + lineIdx * (layout.tileH + layout.gap);
      body.push(
        `<g class="rise" style="animation-delay:${(0.14 + globalIndex * 0.018).toFixed(3)}s">`,
        rect(tx, ty, layout.tileW, layout.tileH, {
          rx: 17,
          fill: theme.surface,
          stroke: theme.borderSoft,
          sw: 1,
        }),
        rect(tx + 1, ty + 1, layout.tileW - 2, 2.5, { rx: 1.25, fill: accent, opacity: 0.7 }),
        renderIcon(item.icon, tx + layout.tileW / 2 - 12, ty + 10, 24, theme.name === 'dark' ? accent : accent),
        text(tx + layout.tileW / 2, ty + 52, item.label, {
          size: 10.6,
          fill: theme.text,
          weight: 600,
          anchor: 'middle',
        }),
        `</g>`,
      );
      globalIndex += 1;
    });
    body.push('</g>');
  });

  const allItems = config.stack.categories.flatMap((c) => c.items.map((i) => i.label));
  return svgDocument({
    width: w,
    height: h,
    title: config.stack.title,
    desc: `${config.stack.subtitle}: ${config.stack.categories
      .map((c) => `${c.title}: ${c.items.map((i) => i.label).join(', ')}`)
      .join('. ')}.`,
    defs,
    body: body.join('\n'),
    theme,
  });
}

function projectMotif(project, theme, w, h, accentA, accentB) {
  if (project.motif === 'orbit') {
    const cx = w > 500 ? 690 : 312;
    const cy = 92;
    return `
      <g class="float-slow" style="animation-delay:.2s">
        <circle cx="${cx}" cy="${cy}" r="84" fill="none" stroke="${rgba(accentA, 0.16)}" stroke-width="1"/>
        <circle cx="${cx}" cy="${cy}" r="60" fill="none" stroke="${rgba(accentB, 0.22)}" stroke-width="1" stroke-dasharray="2 7"/>
        <g class="spin" style="transform-origin:${cx}px ${cy}px">
          <g transform="rotate(-24 ${cx} ${cy})">
            <ellipse cx="${cx}" cy="${cy}" rx="86" ry="30" fill="none" stroke="${rgba(accentA, 0.62)}" stroke-width="1.4"/>
            <circle cx="${cx + 86}" cy="${cy}" r="4" fill="${accentB}"/>
            <circle cx="${cx + 86}" cy="${cy}" r="8" fill="${rgba(accentB, 0.18)}"/>
          </g>
        </g>
        <g class="spin-rev" style="transform-origin:${cx}px ${cy}px">
          <g transform="rotate(42 ${cx} ${cy})">
            <ellipse cx="${cx}" cy="${cy}" rx="78" ry="25" fill="none" stroke="${rgba(accentB, 0.55)}" stroke-width="1.3"/>
            <circle cx="${cx - 78}" cy="${cy}" r="3" fill="${accentA}"/>
          </g>
        </g>
        <circle cx="${cx}" cy="${cy}" r="18" fill="${rgba(accentA, 0.18)}" stroke="${rgba(accentB, 0.65)}" stroke-width="1.2"/>
        <circle cx="${cx}" cy="${cy}" r="6" fill="${accentB}"/>
        ${sparkle(cx + 64, cy - 58, 5, accentB, 0.8)}
      </g>`;
  }
  if (project.motif === 'flow') {
    const cx = w > 500 ? 690 : 318;
    const cy = 92;
    return `
      <g class="float-slow" style="animation-delay:.35s">
        <circle cx="${cx}" cy="${cy}" r="88" fill="none" stroke="${rgba(accentA, 0.14)}" stroke-width="1"/>
        ${[-42, -21, 0, 21, 42]
          .map((offset, i) => {
            const d = `M${cx - 88} ${cy + offset + 12} C${cx - 42} ${cy + offset - 20}, ${cx + 18} ${cy + offset + 28}, ${cx + 86} ${cy + offset - 18 - i * 2}`;
            return `<path d="${d}" fill="none" stroke="${rgba(i % 2 ? accentB : accentA, 0.5)}" stroke-width="${i === 2 ? 1.7 : 1.2}" stroke-linecap="round"/>`;
          })
          .join('')}
        ${[
          [-80, -28, 3.2, accentA],
          [-52, -34, 3.8, accentB],
          [-12, -14, 3.2, accentA],
          [24, 22, 4.4, accentB],
          [58, -28, 3.4, accentA],
          [78, -34, 2.8, accentB],
        ]
          .map(
            ([dx, dy, r, fill]) =>
              `<circle class="twinkle" style="animation-delay:${(Math.abs(dx) / 90).toFixed(2)}s" cx="${cx + dx}" cy="${cy + dy}" r="${r}" fill="${fill}"/>`,
          )
          .join('')}
        ${sparkle(cx + 54, cy + 42, 5, accentB, 0.75)}
      </g>`;
  }
  const cx = w > 500 ? 676 : 314;
  const cy = 94;
  const nodes = [
    [-66, -24],
    [-22, -46],
    [26, -34],
    [68, -10],
    [-42, 26],
    [2, 4],
    [44, 34],
    [-12, 52],
  ];
  const links = [
    [0, 1],
    [1, 2],
    [2, 3],
    [0, 4],
    [1, 5],
    [2, 5],
    [3, 5],
    [4, 5],
    [5, 6],
    [4, 7],
    [5, 7],
    [6, 7],
  ];
  return `
    <g class="float-slow" style="animation-delay:.25s">
      <circle cx="${cx}" cy="${cy}" r="94" fill="none" stroke="${rgba(accentA, 0.14)}" stroke-width="1"/>
      <circle cx="${cx}" cy="${cy}" r="70" fill="none" stroke="${rgba(accentB, 0.2)}" stroke-width="1" stroke-dasharray="2 7"/>
      ${links
        .map(
          ([a, b]) =>
            `<line x1="${cx + nodes[a][0]}" y1="${cy + nodes[a][1]}" x2="${cx + nodes[b][0]}" y2="${cy + nodes[b][1]}" stroke="${rgba(accentA, 0.3)}" stroke-width="1.1"/>`,
        )
        .join('')}
      ${nodes
        .map(
          ([dx, dy], i) =>
            `<circle cx="${cx + dx}" cy="${cy + dy}" r="${i === 5 ? 8 : 4.6}" fill="${rgba(i % 2 ? accentB : accentA, i === 5 ? 0.95 : 0.75)}"/>` +
            (i === 5
              ? `<circle cx="${cx + dx}" cy="${cy + dy}" r="16" fill="none" stroke="${rgba(accentB, 0.4)}" stroke-width="1" class="pulse"/>`
              : ''),
        )
        .join('')}
      ${sparkle(cx + 76, cy - 68, 5, accentB, 0.8)}
    </g>`;
}

export async function projectSection(project, config, theme) {
  const wide = project.motif === 'network';
  const w = wide ? W : 412;
  const h = 232;
  const [accentA, accentB] = accentPair(theme, project.accent);
  const prefix = `project-${project.id}`;
  const linked = Boolean(project.linkEnabled && !project.private);
  const statusLabel = linked ? config.projects.publicLabel : config.projects.privateLabel;
  const statusIcon = linked ? 'ui:arrow-up-right' : 'ui:lock';

  const defs = [
    surfaceDefs(theme, accentA, prefix),
    `<clipPath id="${prefix}-clip"><rect width="${w}" height="${h}" rx="28"/></clipPath>`,
    linearGradient(`${prefix}-line`, [[0, accentA], [1, accentB]], { x1: 0, y1: 0, x2: 1, y2: 0 }),
    radialGradient(`${prefix}-orb`, [
      [0, accentA, theme.name === 'dark' ? 0.3 : 0.16],
      [0.6, accentA, 0.04],
      [1, accentA, 0],
    ], { cx: 0.5, cy: 0.5, r: 0.5 }),
    radialGradient(`${prefix}-glow`, [
      [0, accentA, theme.name === 'dark' ? 0.2 : 0.12],
      [1, accentA, 0],
    ], { cx: 0.5, cy: 0.5, r: 0.5 }),
  ].join('');

  const titleMax = wide ? 600 : 360;
  const titleSize = wide
    ? fitSize(project.title, titleMax, 40, 0.6, 28)
    : fitSize(project.title, titleMax, 28, 0.6, 20);
  const motifCx = wide ? 676 : 314;
  const motifCy = 94;

  const status = pill(24, 24, statusLabel, {
    icon: statusIcon,
    height: 28,
    size: 10.5,
    padX: 11,
    weight: 650,
    fill: rgba(accentA, theme.name === 'dark' ? 0.16 : 0.1),
    stroke: rgba(accentA, theme.name === 'dark' ? 0.42 : 0.3),
    textFill: theme.name === 'dark' ? accentB : accentA,
    iconColor: theme.name === 'dark' ? accentB : accentA,
  });

  const body = [
    surfacePlate(w, h, theme, prefix, 28),
    `<g clip-path="url(#${prefix}-clip)">`,
    rect(0, 0, w, h, { fill: `url(#${prefix}-grid)`, opacity: theme.name === 'dark' ? 0.24 : 0.32 }),
    circle(motifCx, motifCy, 150, { fill: `url(#${prefix}-glow)` }),
    projectMotif(project, theme, w, h, accentA, accentB),
    rect(0, 0, w, 3, { fill: `url(#${prefix}-line)`, opacity: 0.9 }),
    `</g>`,
    `<g class="rise" style="animation-delay:.06s">${status.svg}</g>`,
    `<g class="rise" style="animation-delay:.14s">`,
    text(26, h - 67, project.eyebrow, {
      size: 10.2,
      fill: theme.name === 'dark' ? accentB : accentA,
      weight: 700,
      spacing: 1.6,
    }),
    text(26, h - 28, project.title, {
      size: titleSize,
      fill: theme.text,
      weight: 600,
      display: true,
      spacing: -0.8,
    }),
    `</g>`,
  ].join('\n');

  return svgDocument({
    width: w,
    height: h,
    title: `${project.title} — ${linked ? 'public project' : 'private project, coming soon'}`,
    desc: linked
      ? `${project.title}, a public project by ${config.name}.`
      : `${project.title}, a selected project by ${config.name}. Currently private, coming soon.`,
    defs,
    body,
    theme,
  });
}

export async function footerSection(config, theme) {
  const w = W;
  const h = 92;
  const p = theme.primary;
  const c = theme.cyan;
  const v = theme.violet;
  const defs = [
    surfaceDefs(theme, p, 'footer'),
    `<clipPath id="footer-clip"><rect width="${w}" height="${h}" rx="28"/></clipPath>`,
    linearGradient('footer-wave-a', [
      [0, p, 0.02],
      [0.5, p, 0.24],
      [1, c, 0.05],
    ], { x1: 0, y1: 0, x2: 1, y2: 0 }),
    linearGradient('footer-wave-b', [
      [0, v, 0.04],
      [0.5, v, 0.18],
      [1, c, 0.04],
    ], { x1: 0, y1: 0, x2: 1, y2: 0 }),
  ].join('');

  // Filled waves live in the lower band so the centered note stays on a clean surface.
  const filledWave = (offset, baseY, amp, period) => {
    let d = `M${offset} ${baseY}`;
    for (let x = offset; x < offset + 840 + period * 2; x += period) {
      d += ` q${period / 4} ${-amp} ${period / 2} 0 t${period / 2} 0`;
    }
    d += ` V${h + 10} H${offset} Z`;
    return d;
  };
  const lineWave = (offset, y, amp, period) => {
    let d = `M${offset} ${y}`;
    for (let x = offset; x < 1300 + period; x += period) {
      d += ` q${period / 4} ${-amp} ${period / 2} 0 t${period / 2} 0`;
    }
    return d;
  };

  const note = config.footer.note;
  const noteW = estimateTextWidth(note, 11.5, 0.55, 1.1);
  const noteLeft = 420 - noteW / 2;
  const noteRight = 420 + noteW / 2;
  const dotL = noteLeft - 16;
  const dotR = noteRight + 16;

  const body = [
    surfacePlate(w, h, theme, 'footer', 28),
    `<g clip-path="url(#footer-clip)">`,
    rect(0, 0, w, h, { fill: 'url(#footer-grid)', opacity: theme.name === 'dark' ? 0.22 : 0.3 }),
    `<g class="drift">`,
    `<path d="${lineWave(-630, 60, 9, 210)}" fill="none" stroke="${rgba(c, 0.3)}" stroke-width="1.2"/>`,
    `<path d="${lineWave(-840, 68, 8, 280)}" fill="none" stroke="${rgba(v, 0.28)}" stroke-width="1.2"/>`,
    `</g>`,
    path(filledWave(-140, 74, 9, 420), { fill: 'url(#footer-wave-a)' }),
    path(filledWave(-260, 80, 7, 280), { fill: 'url(#footer-wave-b)', opacity: 0.9 }),
    `</g>`,
    `<g class="rise" style="animation-delay:.05s">`,
    line(Math.max(28, dotL - 42), 44, dotL, 44, { stroke: rgba(p, 0.5), sw: 1, opacity: dotL - 42 < 28 ? 0 : 1 }),
    line(dotR, 44, Math.min(812, dotR + 42), 44, { stroke: rgba(p, 0.5), sw: 1 }),
    circle(dotL, 44, 2.5, { fill: c }),
    circle(dotR, 44, 2.5, { fill: v }),
    text(420, 48, note, { size: 11.5, fill: theme.muted, weight: 600, anchor: 'middle', spacing: 1.1 }),
    `</g>`,
    `<g class="float-slow">${sparkle(Math.min(790, dotR + 48), 28, 4.5, c, 0.75)}</g>`,
    `<g class="twinkle" style="animation-delay:1.1s">${sparkle(Math.max(52, dotL - 52), 58, 3.8, v, 0.6)}</g>`,
  ].join('\n');

  return svgDocument({
    width: w,
    height: h,
    title: 'Decorative footer',
    desc: config.footer.note,
    defs,
    body,
    theme,
  });
}

export async function buttonSection(button, config, theme) {
  const w = 304;
  const h = 72;
  const filled = button.style === 'filled';
  const p = theme.primary;
  const prefix = `button-${button.id}`;
  const defs = [
    surfaceDefs(theme, filled ? theme.cyan : p, prefix),
    linearGradient(`${prefix}-gradient`, [[0, p], [1, theme.indigo]], { x1: 0, y1: 0, x2: 1, y2: 1 }),
  ].join('');
  const labelFill = filled ? '#FFFFFF' : theme.text;
  const subFill = filled ? 'rgba(255,255,255,.78)' : theme.muted;
  const iconFill = filled ? '#FFFFFF' : theme.name === 'dark' ? theme.cyan : p;

  const body = [
    surfacePlate(w, h, theme, prefix, 22),
    filled ? rect(1, 1, w - 2, h - 2, { rx: 21, fill: `url(#${prefix}-gradient)` }) : '',
    filled ? rect(10, 2, w - 20, 1.5, { rx: 0.75, fill: 'rgba(255,255,255,.28)' }) : '',
    `<g class="rise" style="animation-delay:.06s">`,
    rect(16, 18, 36, 36, {
      rx: 12,
      fill: filled ? 'rgba(255,255,255,.16)' : rgba(p, theme.name === 'dark' ? 0.15 : 0.09),
      stroke: filled ? 'rgba(255,255,255,.24)' : rgba(p, 0.2),
      sw: 1,
    }),
    renderIcon(button.icon, 25, 27, 18, iconFill),
    text(66, 33, button.label, { size: 14.2, fill: labelFill, weight: 650, spacing: -0.1 }),
    text(66, 49, button.sublabel, { size: 10.2, fill: subFill, weight: 500 }),
    renderIcon('ui:arrow-up-right', 264, 27, 18, filled ? '#FFFFFF' : theme.faint, 1.9),
    `</g>`,
  ].join('\n');

  return svgDocument({
    width: w,
    height: h,
    title: button.label,
    desc: `${button.label} — ${button.sublabel}`,
    defs,
    body,
    theme,
  });
}
