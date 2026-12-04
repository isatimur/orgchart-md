// Prove the print layout: render every example in every theme, on A4 and US Letter,
// as a chart and as a directory. Print each to PDF in Chromium and require that
//   - the PDF has exactly as many pages as the HTML has .page sections (no blank or spilled page),
//   - no name or role is cut off and nothing leaves its page (data-fit="ok"),
//   - the smallest chart scale stays at or above 0.7, so the type stays readable.
// The horizontal layout is checked on A4 in every theme as well.
// Run: npm run print-check [-- outDir]   (needs Playwright, see load-playwright.mjs)
import { readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPlaywright, openCard, countPdfPages } from './load-playwright.mjs';
import { renderDocument } from '../skills/orgchart-md/scripts/lib/render.mjs';
import { validate } from '../skills/orgchart-md/scripts/lib/validate.mjs';
import { loadDoc } from '../skills/orgchart-md/scripts/lib/parse.mjs';
import { THEME_IDS } from '../skills/orgchart-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const exDir = path.join(root, 'examples');
const outDir = process.argv[2] || path.join(root, '.cache', 'print-check');
mkdirSync(outDir, { recursive: true });

const PAPERS = ['a4', 'letter'];
// Below this the chart has shrunk too far to read.
const MIN_SCALE = 0.7;

const examples = readdirSync(exDir).filter((f) => /\.(json|ya?ml|csv)$/.test(f)).sort();
if (!examples.length) throw new Error('no examples to check');

const runs = [];
for (const file of examples) {
  const doc = loadDoc(path.join(exDir, file));
  const { errors } = validate(doc, { baseDir: exDir });
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  for (const theme of THEME_IDS) {
    for (const paper of PAPERS) {
      for (const view of ['chart', 'directory']) runs.push({ file, doc, theme, paper, view, layout: 'vertical' });
    }
    runs.push({ file, doc, theme, paper: 'a4', view: 'chart', layout: 'horizontal' });
  }
}

const { chromium } = loadPlaywright();
const browser = await chromium.launch();
const page = await browser.newPage();
let failures = 0;
for (const r of runs) {
  const name = `${path.basename(r.file, path.extname(r.file))}-${r.theme}-${r.paper}-${r.view}${r.layout === 'horizontal' ? '-horizontal' : ''}`;
  const html = path.join(outDir, `${name}.html`);
  writeFileSync(html, renderDocument(r.doc, { theme: r.theme, paper: r.paper, view: r.view, layout: r.layout, baseDir: exDir }));
  await openCard(page, html);
  await page.emulateMedia({ media: 'print' });
  const info = await page.evaluate(() => ({
    fit: document.documentElement.dataset.fit,
    sections: document.querySelectorAll('.page').length,
    scale: Number(document.documentElement.dataset.minScale || 1),
  }));
  const pdf = await page.pdf({ path: path.join(outDir, `${name}.pdf`), preferCSSPageSize: true, printBackground: true });
  await page.emulateMedia({ media: 'screen' });
  const pages = countPdfPages(pdf);
  const ok = pages === info.sections && info.fit === 'ok' && info.scale >= MIN_SCALE;
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${pages} page${pages === 1 ? '' : 's'} (html ${info.sections}), fit=${info.fit}, scale=${info.scale}`);
}
await browser.close();
console.log(failures ? `${failures} of ${runs.length} layouts failed` : `all ${runs.length} layouts print on the pages they claim, nothing cut off (PDFs in ${path.relative(root, outDir) || outDir})`);
process.exit(failures ? 1 : 0);
