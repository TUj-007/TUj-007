import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { readmeAssetOrder } from './manifest.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PREVIEW = path.join(ROOT, '.preview');
const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'profile.json'), 'utf8'));

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) throw new Error('No Chrome/Edge executable found. Set CHROME_PATH.');
  return found;
}

async function settleAnimations(page) {
  await page.evaluate(() =>
    Promise.all(Array.from(document.images, (img) => (img.decode ? img.decode().catch(() => {}) : null))),
  );
  // Scroll through the whole page so below-the-fold SVG images are painted and their
  // one-shot entrance animations start and finish before we capture.
  await page.evaluate(async () => {
    const step = 450;
    for (let y = 0; y <= document.documentElement.scrollHeight + step; y += step) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 55));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(1800);
}

function pageHtml(themeName, onlyNames = null, fixedScheme = true) {
  const theme = config.theme[themeName];
  const names = onlyNames || readmeAssetOrder(config);
  const stamp = Date.now();
  const figures = names
    .map(
      (name) => `<figure data-name="${name}">
<picture>
<source media="(prefers-color-scheme: ${themeName === 'dark' ? 'dark' : 'light'})" srcset="../assets/${name}-${themeName}.svg?v=${stamp}">
<img src="../assets/${name}-${themeName}.svg?v=${stamp}" alt="${name}">
</picture>
<figcaption>${name} · ${themeName}${fixedScheme ? ' · motion' : ''}</figcaption>
</figure>`,
    )
    .join('\n');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Profile preview — ${themeName}</title>
<style>
:root{color-scheme:${themeName}}
*{box-sizing:border-box}
html,body{margin:0;background:${themeName === 'dark' ? '#050B16' : '#EEF3FA'};}
body{padding:28px 14px 44px;display:flex;flex-direction:column;align-items:center;gap:26px;}
figure{margin:0;width:100%;max-width:840px;}
figure img{display:block;width:100%;height:auto;}
figcaption{margin-top:7px;font:600 11px/1.3 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.08em;text-transform:uppercase;color:${theme.muted};}
@media (max-width:600px){body{padding:14px 8px 28px;gap:20px}figcaption{font-size:9px}}
</style></head><body>
${figures}
</body></html>`;
}

async function main() {
  fs.mkdirSync(path.join(PREVIEW, 'sections'), { recursive: true });
  const htmlPaths = {};
  for (const themeName of ['light', 'dark']) {
    htmlPaths[themeName] = path.join(PREVIEW, `${themeName}.html`);
    fs.writeFileSync(htmlPaths[themeName], pageHtml(themeName));
  }

  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  try {
    for (const themeName of ['light', 'dark']) {
      const context = await browser.newContext({
        viewport: { width: 900, height: 1000 },
        deviceScaleFactor: 1,
        reducedMotion: 'reduce',
      });
      const page = await context.newPage();
      await page.goto(pathToFileURL(htmlPaths[themeName]).href, { waitUntil: 'load' });
      await settleAnimations(page);
      await page.screenshot({
        path: path.join(PREVIEW, `${themeName}-desktop.png`),
        fullPage: true,
        animations: 'disabled',
      });
      const figures = await page.locator('figure').all();
      for (const figure of figures) {
        const name = await figure.getAttribute('data-name');
        await figure.locator('img').evaluate((img) => img.decode && img.decode());
        await figure.screenshot({
          path: path.join(PREVIEW, 'sections', `${themeName}-${name}.png`),
          animations: 'disabled',
        });
      }
      await page.setViewportSize({ width: 414, height: 900 });
      await page.waitForTimeout(300);
      await page.screenshot({
        path: path.join(PREVIEW, `${themeName}-mobile.png`),
        fullPage: true,
        animations: 'disabled',
      });
      await context.close();
    }

    // Motion pass: confirm the arcade overlay/animations render when motion is allowed.
    fs.mkdirSync(path.join(PREVIEW, 'motion'), { recursive: true });
    for (const themeName of ['dark', 'light']) {
      const motionHtmlPath = path.join(PREVIEW, `motion-${themeName}.html`);
      fs.writeFileSync(motionHtmlPath, pageHtml(themeName, ['hero', 'contributions'], true));
      const motionContext = await browser.newContext({
        viewport: { width: 900, height: 1000 },
        deviceScaleFactor: 1,
        reducedMotion: 'no-preference',
      });
      const motionPage = await motionContext.newPage();
      await motionPage.goto(pathToFileURL(motionHtmlPath).href, { waitUntil: 'load' });
      await motionPage.waitForTimeout(1300);
      await motionPage
        .locator('figure[data-name="hero"]')
        .screenshot({ path: path.join(PREVIEW, 'motion', `${themeName}-hero.png`) });
      await motionPage
        .locator('figure[data-name="contributions"]')
        .screenshot({ path: path.join(PREVIEW, 'motion', `${themeName}-contributions-a.png`) });
      await motionPage.waitForTimeout(5200);
      await motionPage
        .locator('figure[data-name="contributions"]')
        .screenshot({ path: path.join(PREVIEW, 'motion', `${themeName}-contributions-b.png`) });
      await motionContext.close();
    }
  } finally {
    await browser.close();
  }
  console.log(`Preview written to ${PREVIEW}`);
  console.log('  light-desktop.png, dark-desktop.png, light-mobile.png, dark-mobile.png');
  console.log('  sections/*.png — one image per section and theme (reduced motion)');
  console.log('  motion/*.png — hero and arcade graph with animations running');
}

main().catch((err) => {
  console.error(err.stack || err.message);
  process.exitCode = 1;
});
