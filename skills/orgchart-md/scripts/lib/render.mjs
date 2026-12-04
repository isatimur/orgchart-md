// Render a team document to one self-contained HTML file: chart pages or a directory.
// The layout comes from layout.mjs in millimetres; this file turns it into HTML and SVG.
// A small inline script checks that no name is cut off (data-fit on <html>) and, on screen,
// shrinks the pages to the window.

import { esc, langDir, hasRtl, fmt } from './text.mjs';
import { PAPERS, DEFAULT_PAPER, pageSize, ORIENTATIONS } from './papers.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from '../themes/index.mjs';
import { validate } from './validate.mjs';
import { buildModel, teamColours } from './model.mjs';
import { paginate, GEOM, MIN_SCALE } from './layout.mjs';
import { labelsFor } from './labels.mjs';

const HEAD = 17; // header height, mm at A4
const GAP = 4; // space between header and chart
const FOOT = 9;
const MARGIN = 12;
const ROW = 11; // directory row
const TEAM_ROW = 10; // directory team heading, with the gap above it
const f = (n) => Math.round(n * 100) / 100;

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-text-size-adjust:100%}
body{background:#d8dae0;display:flex;flex-direction:column;align-items:center;gap:8mm;padding:8mm 0}
[data-mode=preview] body{flex-direction:row;flex-wrap:wrap;justify-content:center;align-items:flex-start;gap:10mm;padding:10mm}
.preview{display:flex;flex-direction:column;align-items:center;gap:10px}
.preview figcaption{font:500 14px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;color:#26282c}
.preview figcaption span{color:#5f6368;font-weight:400}
[data-mode=preview] .page{zoom:.5}
.page{position:relative;flex:none;width:var(--pw);height:var(--ph);overflow:hidden;background:var(--bg);color:var(--ink);font-family:var(--fb);break-after:page;page-break-after:always;box-shadow:0 1px 3px rgba(0,0,0,.2),0 14px 34px rgba(0,0,0,.2)}
.page:last-of-type{break-after:auto;page-break-after:auto}
@media screen{.page{zoom:var(--zoom,1)}}
@media print{body{display:block;background:none;padding:0}.page{zoom:1!important;box-shadow:none}}
.p-head{position:absolute;left:var(--m);right:var(--m);top:var(--m);height:calc(var(--u)*${HEAD}mm);display:flex;justify-content:space-between;align-items:flex-end;gap:6mm}
.p-titles{min-width:0}
.p-kicker{font:600 calc(var(--u)*7.4pt)/1.15 var(--fm);letter-spacing:.14em;text-transform:uppercase;margin-bottom:calc(var(--u)*1.6mm)}
.p-title{font:700 calc(var(--u)*20pt)/1.05 var(--fd);overflow-wrap:anywhere}
.p-sub{font-size:calc(var(--u)*8.6pt);line-height:1.2;color:var(--muted);margin-top:calc(var(--u)*1.4mm)}
.p-meta{flex:none;text-align:end;font:500 calc(var(--u)*7.4pt)/1.5 var(--fm);color:var(--muted)}
.p-meta a{color:inherit;text-underline-offset:.4mm}
.p-meta span,.p-meta a{display:block}
.tree{position:absolute}
.edges{position:absolute;left:0;top:0;overflow:visible;fill:none}
.e{stroke:var(--edge);stroke-width:calc(var(--s)*.4);stroke-linecap:round;stroke-linejoin:round;fill:none}
.ed{stroke:var(--dot);stroke-width:calc(var(--s)*.5);stroke-dasharray:calc(var(--s)*1.7) calc(var(--s)*1.3);stroke-linecap:round;fill:none}
.dd{fill:var(--dot)}
.node{position:absolute}
.card{position:relative;height:calc(var(--s)*${GEOM.ch}mm);display:flex;align-items:center;gap:calc(var(--s)*2.2mm);padding:0 calc(var(--s)*2.6mm);background:var(--card);overflow:hidden}
.av{flex:none;width:calc(var(--s)*10.4mm);height:calc(var(--s)*10.4mm);border-radius:50%;display:grid;place-items:center;overflow:hidden;object-fit:cover;background:var(--team);color:var(--on);font:700 calc(var(--s)*8pt)/1 var(--fd);text-transform:uppercase}
.tx{min-width:0;flex:1}
.nm,.rl{display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
.nm{font:700 calc(var(--s)*8.6pt)/1.12 var(--fd);-webkit-line-clamp:2}
.rl{font:400 calc(var(--s)*7pt)/1.2 var(--fb);color:var(--muted);-webkit-line-clamp:2;margin-top:calc(var(--s)*.5mm)}
.mt,.dn{font:500 calc(var(--s)*6.1pt)/1.2 var(--fm);color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:calc(var(--s)*.7mm)}
.dn{white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2}
.more{display:flex;align-items:center;justify-content:center;height:calc(var(--s)*${GEOM.tab}mm);font:600 calc(var(--s)*6.3pt)/1 var(--fb);text-decoration:none;white-space:nowrap;overflow:hidden}
.p-foot{position:absolute;left:var(--m);right:var(--m);bottom:var(--m);height:calc(var(--u)*${FOOT}mm);display:flex;align-items:flex-end;justify-content:space-between;gap:6mm}
.legend{display:flex;flex-wrap:wrap;gap:calc(var(--u)*1.4mm) calc(var(--u)*4.2mm);list-style:none;font:500 calc(var(--u)*7pt)/1.2 var(--fb);color:var(--ink)}
.lg{display:flex;align-items:center;gap:calc(var(--u)*1.6mm)}
.sw{display:block;width:calc(var(--u)*3mm);height:calc(var(--u)*3mm);background:var(--team);border-radius:var(--sw-r)}
.sw-open{background:transparent;border:.3mm dashed var(--ink)}
.sw-dot{width:calc(var(--u)*7mm);height:0;background:none;border-top:.5mm dashed var(--dot);border-radius:0}
.sw-more{background:none;width:auto;height:auto;font-weight:700;color:var(--ink)}
.p-note{flex:none;max-width:45%;font-size:calc(var(--u)*7pt);color:var(--muted);text-align:end}
.dcols{position:absolute;display:flex}
.dcol{flex:1;min-width:0}
.dteam{display:flex;align-items:center;gap:calc(var(--u)*2mm);height:calc(var(--u)*7mm);margin-top:calc(var(--u)*3mm);font:700 calc(var(--u)*9pt)/1 var(--fd);color:var(--ink)}
.dcol>.dteam:first-child{margin-top:0}
.dteam i{display:block;flex:none;width:calc(var(--u)*3.4mm);height:calc(var(--u)*3.4mm);background:var(--team);border-radius:var(--sw-r)}
.dteam span{margin-inline-start:auto;font:500 calc(var(--u)*6.6pt)/1 var(--fm);color:var(--muted)}
.drow{display:flex;align-items:center;gap:calc(var(--u)*2.6mm);height:calc(var(--u)*${ROW}mm)}
.drow .av{width:calc(var(--u)*7.6mm);height:calc(var(--u)*7.6mm);font-size:calc(var(--u)*6.2pt)}
.drow .tx{flex:1}
.drow .nm{font-size:calc(var(--u)*8.6pt);-webkit-line-clamp:1}
.drow .rl{font-size:calc(var(--u)*7.1pt);-webkit-line-clamp:1;margin-top:calc(var(--u)*.3mm)}
.mg{font:500 calc(var(--u)*6.2pt)/1.2 var(--fm);color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dl{flex:none;max-width:32%;font:500 calc(var(--u)*6.8pt)/1.2 var(--fm);color:var(--muted);text-align:end;overflow-wrap:anywhere}`;

const FIT_SCRIPT = `(function(){var d=document.documentElement;function fit(){var bad=0;document.querySelectorAll('.page .nm,.page .rl').forEach(function(e){if(e.scrollHeight>e.clientHeight+4)bad++;});var min=9;document.querySelectorAll('.page').forEach(function(p){var r=p.getBoundingClientRect();var t=p.querySelector('.tree,.dcols');if(t){var q=t.getBoundingClientRect();if(q.left<r.left-1||q.top<r.top-1||q.right>r.right+1||q.bottom>r.bottom+1)bad++;}var s=parseFloat(p.getAttribute('data-scale'));if(s&&s<min)min=s;});d.setAttribute('data-fit',bad?'overflow':'ok');d.setAttribute('data-min-scale',min===9?'1':String(min));if(d.getAttribute('data-mode')!=='preview'){var p=document.querySelector('.page');if(p){var w=parseFloat(p.getAttribute('data-wmm'))*96/25.4;document.body.style.setProperty('--zoom',String(Math.max(.25,Math.min(1,(innerWidth-24)/w))));}}}
fit();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);addEventListener('load',fit);addEventListener('resize',fit);addEventListener('beforeprint',fit);})();`;

export function pickTheme(id) {
  const theme = THEMES[id];
  if (!theme) throw new Error(`unknown theme "${id}"; use one of: ${THEME_IDS.join(', ')}`);
  return theme;
}

function pickPaper(id) {
  if (!PAPERS[id]) throw new Error(`unknown paper "${id}"; use one of: ${Object.keys(PAPERS).join(', ')}`);
  return id;
}

function fontLink(themes, arabic) {
  const families = [...new Set(themes.flatMap((t) => t.fonts || []))];
  if (arabic) families.push('Noto+Sans+Arabic:wght@400;600;700');
  if (!families.length) return '';
  return `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${families.map((x) => `family=${x}`).join('&amp;')}&amp;display=swap">`;
}

/** Settle the options: command-line values beat the document, which beats the defaults. */
function resolve(doc, o = {}) {
  const lang = doc.lang || 'en';
  const orientation = o.orientation || doc.orientation || 'landscape';
  if (!ORIENTATIONS.includes(orientation)) throw new Error(`unknown orientation "${orientation}"; use one of: ${ORIENTATIONS.join(', ')}`);
  return {
    theme: pickTheme(o.theme || doc.theme || DEFAULT_THEME),
    paper: pickPaper(o.paper || doc.paper || DEFAULT_PAPER),
    orientation,
    layout: o.layout || doc.layout || 'vertical',
    wrap: doc.wrap || 6,
    lang,
    rtl: langDir(lang) === 'rtl',
    labels: labelsFor(lang, doc.labels),
    legend: doc.legend !== false,
  };
}

function check(doc, baseDir) {
  const { errors } = validate(doc, { baseDir });
  if (errors.length) throw new Error(`the document is not valid:\n${errors.map((e) => `  - ${e}`).join('\n')}`);
}

/** Wrap sections in a full HTML document. */
function shell({ doc, themes, size, sections, webfonts, mode, title }) {
  const lang = doc.lang || 'en';
  const arabic = hasRtl(JSON.stringify(doc));
  return `<!doctype html>
<html lang="${esc(lang)}" dir="${langDir(lang)}" data-fit="pending" data-mode="${mode}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${webfonts ? fontLink(themes, arabic) : ''}
<style>
@page{size:${f(size.w)}mm ${f(size.h)}mm;margin:0}
${BASE_CSS}
${themes.map((t) => t.css).join('\n')}
</style>
</head>
<body>
${sections}
<script>${FIT_SCRIPT}</script>
</body>
</html>
`;
}

function pageVars(o, size) {
  const u = PAPERS[o.paper].u;
  return { u, m: f(MARGIN * u), style: `--pw:${f(size.w)}mm;--ph:${f(size.h)}mm;--m:${f(MARGIN * u)}mm;--u:${u}` };
}

function header({ kicker, title, sub, num, back, o }) {
  const L = o.labels;
  return `<header class="p-head"><div class="p-titles"><p class="p-kicker" dir="auto">${esc(kicker)}</p><h1 class="p-title" dir="auto">${esc(title)}</h1>${sub ? `<p class="p-sub" dir="auto">${esc(sub)}</p>` : ''}</div>
<div class="p-meta">${num ? `<span>${esc(`${L.page} ${num.n} ${L.of} ${num.of}`)}</span>` : ''}${back ? `<a href="#${esc(back.id)}">${esc(fmt(L.continued_from, { p: back.p }))}</a>` : ''}</div></header>`;
}

const dispName = (n, L) => n.name || n.role || L.open_role;

function avatar(n) {
  if (n.vacancy) return '<span class="av av-open" aria-hidden="true">+</span>';
  if (n.photo) return `<img class="av" src="${esc(n.photo)}" alt="">`;
  return `<span class="av" aria-hidden="true">${esc(n.initials)}</span>`;
}

/** The sections for the chart view: one per page. */
function chartSections(doc, model, o, { idPrefix = '', onlyFirst = false } = {}) {
  const L = o.labels;
  const size = pageSize(o.paper, o.orientation);
  const { u, m, style } = pageVars(o, size);
  const top = (MARGIN + HEAD + GAP) * u;
  const area = { x: MARGIN * u, y: top, w: size.w - 2 * MARGIN * u, h: size.h - top - (MARGIN + FOOT + 3) * u };
  const colours = teamColours(doc, model.people, o.theme.palette);
  const colourOf = (n) => (n.team ? colours.get(n.team) : o.theme.neutral);
  const pages = paginate(model, { area: { w: area.w / u, h: area.h / u }, wrap: o.wrap, layout: o.layout, rtl: o.rtl });
  const shown = onlyFirst ? pages.slice(0, 1) : pages;
  const out = shown.map((pg) => {
    const S = pg.scale * u;
    const lay = pg.layout;
    const W = lay.w * S;
    const H = lay.h * S;
    const rect = new Map(lay.nodes.map((nd) => [nd.id, { x: nd.x * S, y: nd.y * S, w: nd.w * S, h: GEOM.ch * S }]));
    const onPage = new Set(lay.nodes.map((nd) => nd.id));
    // A dotted line is drawn only when it crosses no other card; otherwise the card carries a note.
    const crosses = (skip, sx, sy, c1, c2, ex, ey) => {
      for (let i = 1; i < 12; i++) {
        const t = i / 12;
        const k = 1 - t;
        const px = k * k * k * sx + 3 * k * k * t * c1 + 3 * k * t * t * c2 + t * t * t * ex;
        const py = k * k * k * sy + 3 * k * k * t * sy + 3 * k * t * t * ey + t * t * t * ey;
        for (const nd of lay.nodes) {
          if (skip.includes(nd.id)) continue;
          const r = { x: nd.x * S, y: nd.y * S, w: nd.w * S, h: nd.h * S };
          if (px > r.x - S && px < r.x + r.w + S && py > r.y - S && py < r.y + r.h + S) return true;
        }
      }
      return false;
    };
    // Solid lines, then dotted lines to managers who are on this page.
    const solid = lay.edges.map(([a, b, c, d]) => `M${f(a * S)} ${f(b * S)}L${f(c * S)} ${f(d * S)}`).join('');
    let dotted = '';
    const dottedOff = new Map();
    for (const nd of lay.nodes) {
      const p = model.nodes[nd.id];
      if (nd.stub) continue;
      for (const t of p.dotted) {
        if (!onPage.has(t)) {
          if (!dottedOff.has(nd.id)) dottedOff.set(nd.id, model.nodes[t].name);
          continue;
        }
        const a = rect.get(nd.id);
        const b = rect.get(t);
        const overlap = Math.abs(a.x + a.w / 2 - (b.x + b.w / 2)) < a.w * 0.9;
        const dir = overlap ? (o.rtl ? -1 : 1) : b.x + b.w / 2 > a.x + a.w / 2 ? 1 : -1;
        const sx = dir > 0 ? a.x + a.w : a.x;
        const sy = a.y + a.h / 2;
        const ex = overlap ? (dir > 0 ? b.x + b.w : b.x) : dir > 0 ? b.x : b.x + b.w;
        const ey = b.y + b.h / 2;
        const reach = overlap ? 9 * S : Math.max(6 * S, Math.abs(ex - sx) / 2);
        const c1 = sx + dir * reach;
        const c2 = overlap ? ex + dir * reach : ex - dir * reach;
        if (crosses([nd.id, t], sx, sy, c1, c2, ex, ey)) {
          if (!dottedOff.has(nd.id)) dottedOff.set(nd.id, model.nodes[t].name);
          continue;
        }
        dotted += `<path class="ed" d="M${f(sx)} ${f(sy)}C${f(c1)} ${f(sy)} ${f(c2)} ${f(ey)} ${f(ex)} ${f(ey)}"/><circle class="dd" cx="${f(ex)}" cy="${f(ey)}" r="${f(0.9 * S)}"/>`;
      }
    }
    const nodes = lay.nodes
      .map((nd) => {
        const p = model.nodes[nd.id];
        const cls = ['node', p.vacancy ? 'open' : '', nd.stub ? 'stub' : ''].filter(Boolean).join(' ');
        const nm = p.name || p.role;
        const rl = p.name ? p.role : L.open_role;
        const meta = [p.team, p.location].filter(Boolean).join(' · ');
        const off = dottedOff.get(nd.id);
        const line = off ? `<div class="dn" dir="auto">${esc(fmt(L.dotted_to, { name: off }))}</div>` : meta ? `<div class="mt" dir="auto">${esc(meta)}</div>` : '';
        const more = nd.stub ? `<a class="more" href="#${esc(idPrefix)}page-${pg.stubPage.get(nd.id)}">${esc(fmt(L.more, { n: p.below, p: pg.stubPage.get(nd.id) }))}</a>` : '';
        return `<div class="${cls}" style="left:${f(nd.x * S)}mm;top:${f(nd.y * S)}mm;width:${f(nd.w * S)}mm;height:${f(nd.h * S)}mm;--team:${esc(colourOf(p))}"><div class="card">${avatar(p)}<div class="tx"><div class="nm" dir="auto">${esc(nm)}</div>${rl ? `<div class="rl" dir="auto">${esc(rl)}</div>` : ''}${line}</div></div>${more}</div>`;
      })
      .join('\n');
    // Legend: only what this page shows.
    const here = lay.nodes.map((nd) => model.nodes[nd.id]);
    const teams = [...colours.keys()].filter((t) => here.some((p) => p.team === t));
    const items = teams.map((t) => `<li class="lg" style="--team:${esc(colours.get(t))}"><i class="sw"></i>${esc(t)}</li>`);
    if (teams.length && here.some((p) => !p.team && !p.virtual)) items.push(`<li class="lg" style="--team:${esc(o.theme.neutral)}"><i class="sw"></i>${esc(L.no_team)}</li>`);
    if (here.some((p) => p.vacancy)) items.push(`<li class="lg"><i class="sw sw-open"></i>${esc(L.legend_open)}</li>`);
    if (dotted || dottedOff.size) items.push(`<li class="lg"><i class="sw sw-dot"></i>${esc(L.legend_dotted)}</li>`);
    if (lay.nodes.some((nd) => nd.stub)) items.push(`<li class="lg"><i class="sw sw-more">${o.rtl ? '←' : '→'}</i>${esc(L.legend_more)}</li>`);
    const head = pg.number === 1
      ? { kicker: L.org_chart, title: doc.title, sub: doc.subtitle || '' }
      : { kicker: doc.title, title: dispName(pg.root, L), sub: [pg.root.name ? pg.root.role : L.open_role, pg.root.team].filter(Boolean).join(' · ') };
    const x = area.x + (area.w - W) / 2;
    return `<section class="page theme-${o.theme.id}" id="${esc(idPrefix)}page-${pg.number}" data-scale="${f(pg.scale)}" data-wmm="${f(size.w)}" style="${style};--s:${f(S)}">
${header({ ...head, num: pages.length > 1 ? { n: pg.number, of: pages.length } : null, back: pg.parentPage ? { id: `${idPrefix}page-${pg.parentPage}`, p: pg.parentPage } : null, o })}
<div class="tree" style="left:${f(x)}mm;top:${f(area.y)}mm;width:${f(W)}mm;height:${f(H)}mm"><svg class="edges" width="${f(W)}mm" height="${f(H)}mm" viewBox="0 0 ${f(W)} ${f(H)}" aria-hidden="true"><path class="e" d="${solid}"/>${dotted}</svg>
${nodes}</div>
<footer class="p-foot">${o.legend ? `<ul class="legend">${items.join('')}</ul>` : '<span></span>'}${doc.footer ? `<p class="p-note" dir="auto">${esc(doc.footer)}</p>` : ''}</footer>
</section>`;
  });
  return { html: out.join('\n'), pages: pages.length, minScale: Math.min(...pages.map((p) => p.scale)), size };
}

/** The sections for the directory view: people grouped by team, filled column by column. */
function directorySections(doc, model, o, { idPrefix = '' } = {}) {
  const L = o.labels;
  const orientation = o.directoryOrientation;
  const size = pageSize(o.paper, orientation);
  const { u, style } = pageVars(o, size);
  const top = (MARGIN + HEAD + GAP) * u;
  const area = { x: MARGIN * u, y: top, w: size.w - 2 * MARGIN * u, h: size.h - top - (MARGIN + FOOT + 3) * u };
  const colCount = size.w > size.h ? 3 : 2;
  const gap = 8 * u;
  const colH = area.h / u;
  const colours = teamColours(doc, model.people, o.theme.palette);
  const names = [...colours.keys()];
  const groups = names.map((t) => ({ team: t, colour: colours.get(t), people: model.order.filter((p) => p.team === t) })).filter((g) => g.people.length);
  const loose = model.order.filter((p) => !p.team);
  if (loose.length) groups.push({ team: names.length ? L.no_team : '', colour: o.theme.neutral, people: loose });
  // Fill columns. A heading never sits alone at the foot of a column.
  // When everything fits one page, spread it evenly over the columns instead of filling the first.
  const total = groups.reduce((sum, g) => sum + (g.team ? TEAM_ROW : 0) + ROW * g.people.length, 0);
  const fill = (capacity) => {
    const cols = [[]];
    let used = 0;
    const next = () => {
      cols.push([]);
      used = 0;
    };
    for (const g of groups) {
      let rest = g.people.slice();
      while (rest.length) {
        const first = cols[cols.length - 1].length === 0;
        const head = g.team ? (first ? TEAM_ROW - 3 : TEAM_ROW) : 0;
        if (!first && used + head + ROW * Math.min(2, rest.length) > capacity) {
          next();
          continue;
        }
        const room = Math.floor((capacity - used - head) / ROW);
        const take = rest.slice(0, Math.max(1, room));
        rest = rest.slice(take.length);
        cols[cols.length - 1].push({ g, people: take });
        used += head + ROW * take.length;
        if (rest.length) next();
      }
    }
    return cols;
  };
  let columns = fill(total <= colH * colCount ? Math.min(colH, total / colCount + ROW * 2 + TEAM_ROW) : colH);
  if (columns.length > colCount && total <= colH * colCount) columns = fill(colH);
  const perPage = [];
  for (let i = 0; i < columns.length; i += colCount) perPage.push(columns.slice(i, i + colCount));
  const colW = (area.w - gap * (colCount - 1)) / colCount;
  const nodeName = (id) => (id === null || id === undefined ? '' : dispName(model.nodes[id], L));
  const html = perPage
    .map((cols, i) => {
      const colHtml = cols
        .map((col) => {
          const inner = col
            .map(({ g, people }) => {
              const h = g.team ? `<h2 class="dteam" style="--team:${esc(g.colour)}"><i></i>${esc(g.team)}<span>${esc(fmt(L.count, { n: g.people.length }))}</span></h2>` : '';
              const rows = people
                .map((p) => {
                  const boss = p.parent !== null && !model.nodes[p.parent].virtual ? esc(fmt(L.reports_to, { name: nodeName(p.parent) })) : '';
                  const nm = p.name || p.role;
                  const rl = p.name ? p.role : L.open_role;
                  return `<div class="drow" style="--team:${esc(g.colour)}">${avatar(p)}<div class="tx"><div class="nm" dir="auto">${esc(nm)}</div>${rl ? `<div class="rl" dir="auto">${esc(rl)}</div>` : ''}${boss ? `<div class="mg" dir="auto">${boss}</div>` : ''}</div>${p.location ? `<div class="dl" dir="auto">${esc(p.location)}</div>` : ''}</div>`;
                })
                .join('');
              return h + rows;
            })
            .join('');
          return `<div class="dcol">${inner}</div>`;
        })
        .join('');
      return `<section class="page dir theme-${o.theme.id}" id="${esc(idPrefix)}page-${i + 1}" data-scale="1" data-wmm="${f(size.w)}" style="${style};--s:${u}">
${header({ kicker: doc.title, title: L.directory, sub: doc.subtitle || '', num: perPage.length > 1 ? { n: i + 1, of: perPage.length } : null, back: null, o })}
<div class="dcols" style="left:${f(area.x)}mm;top:${f(area.y)}mm;width:${f(area.w)}mm;height:${f(area.h)}mm;gap:${f(gap)}mm">${colHtml}</div>
<footer class="p-foot"><span></span>${doc.footer ? `<p class="p-note" dir="auto">${esc(doc.footer)}</p>` : ''}</footer>
</section>`;
    })
    .join('\n');
  void colW;
  return { html, pages: perPage.length, minScale: 1, size };
}

/**
 * Render a document. view is "chart" (default) or "directory".
 * Options override the document: theme, paper, orientation, layout.
 * baseDir is the folder that photo paths are relative to.
 */
export function renderDocument(doc, { view = 'chart', theme, paper, orientation, layout, webfonts = true, baseDir } = {}) {
  check(doc, baseDir);
  if (view !== 'chart' && view !== 'directory') throw new Error(`unknown view "${view}"; use chart or directory`);
  const o = resolve(doc, { theme, paper, orientation, layout });
  o.directoryOrientation = orientation || doc.orientation || 'portrait';
  const model = buildModel(doc, { baseDir });
  const built = view === 'chart' ? chartSections(doc, model, o) : directorySections(doc, model, o);
  return shell({ doc, themes: [o.theme], size: built.size, sections: built.html, webfonts, mode: view, title: view === 'chart' ? doc.title : `${doc.title} · ${o.labels.directory}` });
}

/** Facts about a rendering, for tests and the print check: pages, smallest scale. */
export function describeDocument(doc, opts = {}) {
  check(doc, opts.baseDir);
  const o = resolve(doc, opts);
  o.directoryOrientation = opts.orientation || doc.orientation || 'portrait';
  const model = buildModel(doc, { baseDir: opts.baseDir });
  const built = (opts.view || 'chart') === 'chart' ? chartSections(doc, model, o) : directorySections(doc, model, o);
  return { pages: built.pages, minScale: built.minScale, minAllowed: MIN_SCALE, people: model.people.length };
}

/** Render the first page in several themes side by side, for the user to pick one. */
export function renderPreview(doc, { themes = THEME_IDS, paper, orientation, layout, webfonts = true, baseDir } = {}) {
  check(doc, baseDir);
  const list = themes.map(pickTheme);
  const model = buildModel(doc, { baseDir });
  let size;
  const figures = list
    .map((t) => {
      const o = resolve(doc, { theme: t.id, paper, orientation, layout });
      const built = chartSections(doc, model, o, { idPrefix: `${t.id}-`, onlyFirst: true });
      size = built.size;
      return `<figure class="preview">${built.html}<figcaption>${esc(t.id)} <span>· ${esc(t.label)}</span></figcaption></figure>`;
    })
    .join('\n');
  return shell({ doc, themes: list, size, sections: figures, webfonts, mode: 'preview', title: doc.title });
}
