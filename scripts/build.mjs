import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { fetchPublicProfile } from './data/github.mjs';
import {
  allAssetNames,
  assetFile,
  LIVE_ASSET_NAMES,
  readmeAssetOrder,
  staticAssetNames,
} from './manifest.mjs';
import { renderReadme } from './render/readme.mjs';
import {
  aboutSection,
  buttonSection,
  footerSection,
  heroSection,
  projectSection,
  socialSection,
  stackSection,
} from './render/static.mjs';
import {
  contributionsSection,
  languagesSection,
  statsSection,
  streakSection,
  trophiesSection,
} from './render/live.mjs';
import { buildThemes } from './render/theme.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = new Set(process.argv.slice(2));
const offline = args.has('--offline');
const strict = args.has('--strict') || process.env.CI === 'true';
const CACHE_FILE = path.join(ROOT, '.profile', 'data.json');

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function sha256(text, length = 8) {
  return crypto.createHash('sha256').update(text).digest('hex').slice(0, length);
}

function writeIfChanged(relativePath, content) {
  const absolute = path.join(ROOT, relativePath);
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  const next = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8');
  if (fs.existsSync(absolute) && fs.readFileSync(absolute).equals(next)) return false;
  fs.writeFileSync(absolute, next);
  return true;
}

async function loadAvatar(config) {
  const avatarPath = path.join(ROOT, config.avatar);
  if (!fs.existsSync(avatarPath)) return { uri: null, missing: true };
  const resized = await sharp(avatarPath)
    .rotate()
    .resize(384, 384, { fit: 'cover', position: 'centre' })
    .webp({ quality: 84, effort: 5 })
    .toBuffer();
  return { uri: `data:image/webp;base64,${resized.toString('base64')}`, missing: false };
}

async function loadData(config) {
  const cached = fs.existsSync(CACHE_FILE) ? readJson(CACHE_FILE) : null;
  if (offline) {
    if (!cached) throw new Error('No cached snapshot found. Run `npm run build` with network access first.');
    return { snapshot: cached, source: 'cache' };
  }
  try {
    const token = process.env.GITHUB_TOKEN || null;
    const { snapshot, warning } = await fetchPublicProfile(config.login, { token });
    if (warning) console.warn(`Warning: ${warning}`);
    return { snapshot, source: token ? 'live (token calendar)' : 'live (public calendar)' };
  } catch (err) {
    if (strict) throw err;
    if (cached) {
      console.warn(`Warning: live GitHub fetch failed; using cached snapshot. ${err.message}`);
      return { snapshot: cached, source: 'cache' };
    }
    throw err;
  }
}

async function main() {
  const config = readJson(path.join(ROOT, 'profile.json'));
  const themes = buildThemes(config);
  const { snapshot, source } = await loadData(config);
  const avatar = await loadAvatar(config);

  const assets = new Map();
  const staticNames = staticAssetNames(config);
  for (const themeName of ['light', 'dark']) {
    const theme = themes[themeName];
    const ctx = { avatarUri: avatar.uri };

    assets.set(`hero-${themeName}`, await heroSection(config, theme, ctx));
    for (const social of config.socials) {
      assets.set(`social-${social.id}-${themeName}`, await socialSection(social, config, theme));
    }
    assets.set(`about-${themeName}`, await aboutSection(config, theme));
    assets.set(`stack-${themeName}`, await stackSection(config, theme));
    for (const project of config.projects.items) {
      assets.set(`project-${project.id}-${themeName}`, await projectSection(project, config, theme));
    }
    assets.set(`footer-${themeName}`, await footerSection(config, theme));
    for (const button of config.buttons) {
      assets.set(`button-${button.id}-${themeName}`, await buttonSection(button, config, theme));
    }

    assets.set(`stats-${themeName}`, await statsSection(config, snapshot, theme));
    assets.set(`languages-${themeName}`, await languagesSection(config, snapshot, theme));
    assets.set(`streak-${themeName}`, await streakSection(config, snapshot, theme));
    assets.set(`trophies-${themeName}`, await trophiesSection(config, snapshot, theme));
    assets.set(`contributions-${themeName}`, await contributionsSection(config, snapshot, theme));
  }

  const hashes = {};
  for (const name of allAssetNames(config)) {
    hashes[name] = sha256(assets.get(`${name}-light`) + assets.get(`${name}-dark`));
  }
  const readme = renderReadme(config, hashes);

  let changed = 0;
  const changedFiles = [];
  const write = (rel, content) => {
    if (writeIfChanged(rel, content)) {
      changed += 1;
      changedFiles.push(rel);
    }
  };

  for (const themeName of ['light', 'dark']) {
    for (const name of allAssetNames(config)) {
      const key = `${name}-${themeName}`;
      write(assetFile(name, themeName), assets.get(key));
    }
  }
  write('README.md', readme);
  write('.profile/data.json', `${JSON.stringify(snapshot, null, 2)}\n`);

  const metrics = snapshot.metrics;
  console.log(`Data: ${source} · ${snapshot.calendar.start} → ${snapshot.calendar.end}`);
  console.log(
    `Snapshot: ${metrics.contributions12mo} contributions (${metrics.activeDays} active days), ` +
      `${metrics.ownedPublicRepos} owned public repos, ${metrics.stars} stars, ${metrics.followers} followers, ` +
      `streak ${metrics.currentStreak}/${metrics.longestStreak} days`,
  );
  console.log(
    `Rendered ${assets.size} SVGs across ${staticNames.length} static/layout pairs and ${LIVE_ASSET_NAMES.length} live pairs.`,
  );
  if (avatar.missing) {
    console.warn(`Warning: avatar missing at ${config.avatar}. Hero uses the monogram fallback until the file is added.`);
  }
  console.log(changed ? `Changed ${changed} files:\n  ${changedFiles.join('\n  ')}` : 'No file changes.');
}

main().catch((err) => {
  console.error(err.stack || err.message);
  process.exitCode = 1;
});
