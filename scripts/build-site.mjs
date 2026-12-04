// Build the website assets from the real engine. Never hand-draw a sample.
//   site/examples/<example>.html             each example as a chart, in its own theme
//   site/examples/<example>-directory.html   and as a directory
//   site/shots/<theme>.jpg                    page 1 of the example that uses each theme
//   site/shots/pages-1.jpg, pages-2.jpg       the school chart: an overview page and a continued page
//   site/shots/directory.jpg                  the school directory
//   site/sitemap.xml                          the home page plus every example page
// Run: npm run site            (shots need Playwright; skip them with --no-shots)
import { readdirSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderDocument } from '../skills/orgchart-md/scripts/lib/render.mjs';
import { validate } from '../skills/orgchart-md/scripts/lib/validate.mjs';
import { loadDoc } from '../skills/orgchart-md/scripts/lib/parse.mjs';
import { THEME_IDS } from '../skills/orgchart-md/scripts/themes/index.mjs';

const SITE_URL = 'https://isatimur.github.io/orgchart-md/';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'site');
const exDir = path.join(site, 'examples');
const shotDir = path.join(site, 'shots');
const src = path.join(root, 'examples');
rmSync(exDir, { recursive: true, force: true });
for (const d of [exDir, shotDir]) mkdirSync(d, { recursive: true });

const files = readdirSync(src).filter((f) => /\.(json|ya?ml|csv)$/.test(f)).sort();
const pages = [];
const byTheme = new Map();
for (const file of files) {
  const name = path.basename(file, path.extname(file));
  const doc = loadDoc(path.join(src, file));
  const { errors } = validate(doc, { baseDir: src });
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  for (const view of ['chart', 'directory']) {
    const out = path.join(exDir, view === 'chart' ? `${name}.html` : `${name}-directory.html`);
    writeFileSync(out, renderDocument(doc, { view, baseDir: src }));
    pages.push({ out, name, view, theme: doc.theme });
  }
  if (doc.theme && !byTheme.has(doc.theme)) byTheme.set(doc.theme, name);
}
console.log(`rendered ${pages.length} pages into site/examples/`);

const today = new Date().toISOString().slice(0, 10);
const urls = [`  <url><loc>${SITE_URL}</loc><lastmod>${today}</lastmod></url>`].concat(pages.map((p) => `  <url><loc>${SITE_URL}examples/${path.basename(p.out)}</loc></url>`));
writeFileSync(path.join(site, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
console.log(`wrote site/sitemap.xml: ${urls.length} URLs`);

if (!process.argv.includes('--no-shots')) {
  const { loadPlaywright, openCard } = await import('./load-playwright.mjs');
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1250, height: 900 }, deviceScaleFactor: 1.5 });
  const shoot = async (file, index, target) => {
    await openCard(page, path.join(exDir, file));
    const fit = await page.evaluate(() => document.documentElement.dataset.fit);
    if (fit !== 'ok') throw new Error(`${file}: a name is cut off or a page overflows`);
    const sections = await page.$$('.page');
    await sections[index].screenshot({ path: path.join(shotDir, target), type: 'jpeg', quality: 84 });
    console.log(`shot site/shots/${target}`);
  };
  for (const theme of THEME_IDS) {
    const name = byTheme.get(theme);
    if (!name) throw new Error(`no example uses the ${theme} theme`);
    await shoot(`${name}.html`, 0, `${theme}.jpg`);
  }
  await shoot('northfield-school.html', 0, 'pages-1.jpg');
  await shoot('northfield-school.html', 1, 'pages-2.jpg');
  await shoot('northfield-school-directory.html', 0, 'directory.jpg');
  await browser.close();
}
