import { LIVE_ASSET_NAMES } from '../manifest.mjs';

const escAttr = (value) =>
  String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function picture(name, alt, width, hashes) {
  const suffix = `?v=${hashes[name]}`;
  return [
    '<picture>',
    `<source media="(prefers-color-scheme: dark)" srcset="assets/${name}-dark.svg${suffix}">`,
    `<img src="assets/${name}-light.svg${suffix}" width="${width}" alt="${escAttr(alt)}">`,
    '</picture>',
  ].join('\n');
}

function linked(href, inner) {
  return `<a href="${escAttr(href)}">${inner}</a>`;
}

export function renderReadme(config, hashes) {
  const socialBlock = config.socials
    .map((s) => linked(s.url, picture(`social-${s.id}`, `${s.label} — ${s.handle}`, '32.3%', hashes)))
    .join('&nbsp;');

  const projectBlocks = config.projects.items.map((p) => {
    const publicLink = Boolean(p.linkEnabled && !p.private);
    const alt = publicLink
      ? `${p.title} — public project`
      : `${p.title} — private project, coming soon`;
    const img = picture(`project-${p.id}`, alt, p.motif === 'network' ? '100%' : '49%', hashes);
    return publicLink ? linked(`https://github.com/${p.repository}`, img) : img;
  });

  const buttonBlock = config.buttons
    .map((b) => linked(b.url, picture(`button-${b.id}`, `${b.label} — ${b.sublabel}`, '36%', hashes)))
    .join('&nbsp;&nbsp;');

  const block = (name, alt, width = '100%') => picture(name, alt, width, hashes);

  const sections = [
    block('hero', `${config.name} — ${config.identity.map((i) => i.label).join(', ')}`),
    socialBlock,
    block('about', `About ${config.name} — education and focus`),
    block('stack', 'Technology stack — 32 tools across 8 domains'),
    `${projectBlocks[0] || ''}&nbsp;${projectBlocks[1] || ''}`,
    `${projectBlocks[2] || ''}`,
    block('stats', 'GitHub activity dashboard — contributions, owned public repositories, stars and followers'),
    block('languages', 'Top programming languages by bytes in owned, non-fork, public repositories'),
    block('streak', 'Contribution streak for the last 12 months'),
    block('trophies', 'Milestone cabinet earned from public GitHub metrics'),
    block('contributions', 'Contribution graph for the last 12 months with an animated Pac-Man arcade overlay'),
    block('footer', `Decorative footer — ${config.footer.note}`),
    buttonBlock,
  ];

  return ['<div align="center">', '', sections.join('\n\n'), '', '</div>', ''].join('\n');
}

export { LIVE_ASSET_NAMES };
