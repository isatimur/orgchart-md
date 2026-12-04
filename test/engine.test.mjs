// Engine tests: validation, parsing, layout, pagination, rendering, direction, schema agreement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate, LIMITS, REQUIRED, DOC_FIELDS, PERSON_FIELDS, PERSON_LIMITS, LAYOUTS } from '../skills/orgchart-md/scripts/lib/validate.mjs';
import { renderDocument, describeDocument, renderPreview } from '../skills/orgchart-md/scripts/lib/render.mjs';
import { parseCsv, parseYaml, loadDoc } from '../skills/orgchart-md/scripts/lib/parse.mjs';
import { buildModel } from '../skills/orgchart-md/scripts/lib/model.mjs';
import { paginate, layoutTree, GEOM } from '../skills/orgchart-md/scripts/lib/layout.mjs';
import { textDir, langDir, esc, initials, nameKey, fmt } from '../skills/orgchart-md/scripts/lib/text.mjs';
import { LABEL_KEYS } from '../skills/orgchart-md/scripts/lib/labels.mjs';
import { PAPERS, PAPER_IDS, ORIENTATIONS } from '../skills/orgchart-md/scripts/lib/papers.mjs';
import { THEMES, THEME_IDS } from '../skills/orgchart-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const exDir = path.join(root, 'examples');
const examples = fs.readdirSync(exDir).filter((f) => /\.(json|ya?ml|csv)$/.test(f));
const load = (f) => loadDoc(path.join(exDir, f));
const org = (extra = {}) => ({
  title: 'Acme Test',
  people: [
    { name: 'Ada Lovelace', role: 'Director' },
    { name: 'Ben Carter', role: 'Manager', reports_to: 'Ada Lovelace', team: 'Ops' },
    { name: 'Cy Dunn', role: 'Analyst', reports_to: 'Ben Carter', team: 'Ops' },
  ],
  ...extra,
});
const errorsOf = (doc) => validate(doc).errors.join('\n');

test('there are five examples in three formats, and every example is valid', () => {
  assert.ok(examples.length >= 5);
  assert.deepEqual([...new Set(examples.map((f) => path.extname(f)))].sort(), ['.csv', '.json', '.yaml']);
  for (const f of examples) assert.deepEqual(validate(load(f), { baseDir: exDir }).errors, [], f);
});

test('validate: required fields, unknown fields, limits, enums', () => {
  assert.deepEqual(validate(org()), { errors: [], warnings: [] });
  assert.match(errorsOf({ people: org().people }), /"title" is required/);
  assert.match(errorsOf({ title: 'x' }), /"people" is required/);
  assert.match(errorsOf({ title: 'x', people: [] }), /"people" is required/);
  assert.match(errorsOf(org({ colour: 'red' })), /unknown field "colour"/);
  assert.match(errorsOf(org({ title: 'x'.repeat(81) })), /81 characters; the limit is 80/);
  assert.match(errorsOf(org({ theme: 'neon' })), /"theme" is "neon"/);
  assert.match(errorsOf(org({ paper: 'a5' })), /"paper" is "a5"/);
  assert.match(errorsOf(org({ orientation: 'tilted' })), /"orientation"/);
  assert.match(errorsOf(org({ layout: 'radial' })), /"layout"/);
  assert.match(errorsOf(org({ wrap: 1 })), /"wrap"/);
  assert.match(errorsOf(org({ lang: 'english!' })), /"lang"/);
  assert.match(errorsOf(org({ legend: 'yes' })), /"legend"/);
  assert.match(errorsOf(org({ teams: { Ops: 'red' } })), /colour for "Ops"/);
  assert.match(errorsOf(org({ labels: { nope: 'x' } })), /unknown label "nope"/);
  assert.match(errorsOf([]), /one object/);
  assert.match(errorsOf(null), /one object/);
});

test('validate: people fields', () => {
  const bad = (p) => errorsOf({ title: 'T', people: [{ name: 'A', role: 'r' }, p] });
  assert.match(bad({ name: 'B', mood: 'x' }), /unknown field "mood"/);
  assert.match(bad({ role: 'x' }), /"name" is required/);
  assert.match(bad({ vacancy: true }), /needs a "role"/);
  assert.equal(validate({ title: 'T', people: [{ name: 'A' }, { role: 'Engineer', vacancy: true, reports_to: 'A' }] }).errors.length, 0);
  assert.match(bad({ name: 'B', vacancy: 'yes' }), /"vacancy" must be true or false/);
  assert.match(bad({ name: 'B', team: 5 }), /"team" must be text/);
  assert.match(bad({ name: 'B', dotted_to: 5 }), /"dotted_to" must be a name or a list/);
  assert.match(bad({ name: 'B', photo: 'x.exe' }), /photo "x.exe" must be/);
  assert.match(bad({ name: 'x'.repeat(61) }), /61 characters; the limit is 60/);
  assert.match(errorsOf({ title: 'T', people: ['Ada'] }), /person 1: each person must be an object/);
});

test('validate: duplicate names, missing managers with a hint, self reports, dotted lines', () => {
  const dup = errorsOf({ title: 'T', people: [{ name: 'Ada Lovelace' }, { name: ' ada  lovelace ', reports_to: 'Ada Lovelace' }] });
  assert.match(dup, /duplicate name "ada  lovelace"/i);
  const missing = errorsOf(org({ people: [{ name: 'Ada Lovelace' }, { name: 'Ben', reports_to: 'Ada Lovelase' }] }));
  assert.match(missing, /"Ben" reports to "Ada Lovelase", who is not in the list\. Did you mean "Ada Lovelace"\?/);
  const far = errorsOf(org({ people: [{ name: 'Ada Lovelace' }, { name: 'Ben', reports_to: 'Zed' }] }));
  assert.match(far, /who is not in the list\. Add that person/);
  assert.doesNotMatch(far, /Did you mean/);
  assert.match(errorsOf(org({ people: [{ name: 'Ada', reports_to: 'Ada' }, { name: 'B', reports_to: 'Ada' }] })), /reports to themselves/);
  const people = org().people;
  assert.match(errorsOf(org({ people: [...people.slice(0, 2), { ...people[2], dotted_to: 'Nobody' }] })), /dotted line to "Nobody", who is not in the list/);
  assert.match(errorsOf(org({ people: [...people.slice(0, 2), { ...people[2], dotted_to: 'Cy Dunn' }] })), /dotted line to themselves/);
  const repeat = validate(org({ people: [...people.slice(0, 2), { ...people[2], dotted_to: 'Ben Carter' }] }));
  assert.match(repeat.warnings.join(), /repeats the solid line/);
});

test('validate: reporting loops and a missing top person', () => {
  const loop = errorsOf({ title: 'T', people: [{ name: 'A', reports_to: 'C' }, { name: 'B', reports_to: 'A' }, { name: 'C', reports_to: 'B' }, { name: 'D' }] });
  assert.match(loop, /reporting loop: "A" reports to "C" reports to "B" reports to "A"|reporting loop/);
  assert.equal((loop.match(/reporting loop/g) || []).length, 1, 'one report per loop');
  const two = validate({ title: 'T', people: [{ name: 'A' }, { name: 'B' }, { name: 'C', reports_to: 'A' }] });
  assert.deepEqual(two.errors, []);
  assert.match(two.warnings.join(), /2 people have no manager/);
});

test('validate: long names and roles warn; photos are checked on disk', () => {
  const w = validate(org({ people: [{ name: 'N'.repeat(40), role: 'R'.repeat(50) }] })).warnings.join('\n');
  assert.match(w, /name has 40 characters/);
  assert.match(w, /role has 50 characters/);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'orgchart-photo-'));
  const doc = (photo) => ({ title: 'T', people: [{ name: 'A', photo }] });
  assert.match(validate(doc('missing.png'), { baseDir: dir }).warnings.join(), /was not found/);
  assert.match(validate(doc('../secret.png'), { baseDir: dir }).errors.join(), /same folder as the team file/);
  assert.match(validate(doc('/etc/passwd.png'), { baseDir: dir }).errors.join(), /same folder as the team file/);
});

test('CSV: meta lines, quotes, aliases, delimiters, open roles', () => {
  const doc = parseCsv('# title: Test, Inc\n# wrap: 4\nName;Title;Manager;Open\nAda;"Chief, Ops";;\n;Engineer;Ada;yes\n');
  assert.equal(doc.title, 'Test, Inc');
  assert.equal(doc.wrap, 4);
  assert.deepEqual(doc.people, [{ name: 'Ada', role: 'Chief, Ops' }, { role: 'Engineer', reports_to: 'Ada', vacancy: true }]);
  const q = parseCsv('name,role\n"Ann ""AJ"" Jones","Line one\nline two"\n');
  assert.equal(q.people[0].name, 'Ann "AJ" Jones');
  assert.equal(q.people[0].role, 'Line one\nline two');
  assert.deepEqual(parseCsv('name,dotted_to\nA,B|C\n').people[0].dotted_to, ['B', 'C']);
  assert.throws(() => parseCsv('name\n"open'), /never closes/);
  assert.throws(() => parseCsv(''), /no header row/);
});

test('YAML: maps, lists, quotes, comments, flow lists, errors', () => {
  const doc = parseYaml(`# comment
title: "Team: One" # trailing
wrap: 4
legend: false
teams:
  Ops: "#2f6f4e"
people:
  - name: Ada
    role: 'It''s a role'
    dotted_to: [Ben, "C, D"]
  - name: Ben
    vacancy: true
`);
  assert.equal(doc.title, 'Team: One');
  assert.equal(doc.wrap, 4);
  assert.equal(doc.legend, false);
  assert.deepEqual(doc.teams, { Ops: '#2f6f4e' });
  assert.deepEqual(doc.people[0], { name: 'Ada', role: "It's a role", dotted_to: ['Ben', 'C, D'] });
  assert.equal(doc.people[1].vacancy, true);
  assert.deepEqual(parseYaml('people:\n- name: A\n- name: B\n').people, [{ name: 'A' }, { name: 'B' }]);
  assert.deepEqual(parseYaml('# is a name\nname: "#1 Fan"\n'), { name: '#1 Fan' });
  assert.throws(() => parseYaml('a: 1\na: 2'), /appears twice/);
  assert.throws(() => parseYaml('a:\n\tb: 1'), /spaces, not tabs/);
  assert.throws(() => parseYaml('a: |\n  text'), /not supported/);
  assert.throws(() => parseYaml('a: "open'), /not closed|bad escape/);
  assert.throws(() => parseYaml('just text'), /expected "key: value"/);
});

test('the same team in YAML, CSV and JSON gives the same document', () => {
  const json = { title: 'T', people: [{ name: 'Ada', role: 'Boss' }, { name: 'Ben', role: 'Dev', reports_to: 'Ada', vacancy: true }] };
  const yaml = parseYaml('title: T\npeople:\n  - name: Ada\n    role: Boss\n  - name: Ben\n    role: Dev\n    reports_to: Ada\n    vacancy: true\n');
  const csv = parseCsv('# title: T\nname,role,reports_to,vacancy\nAda,Boss,,\nBen,Dev,Ada,true\n');
  assert.deepEqual(yaml, json);
  assert.deepEqual(csv, json);
});

test('the skill copy of the schema matches schema/, and both match the engine', () => {
  const a = fs.readFileSync(path.join(root, 'schema/orgchart-md.schema.json'), 'utf8');
  const b = fs.readFileSync(path.join(root, 'skills/orgchart-md/schema.json'), 'utf8');
  assert.equal(b, a, 'copy schema/orgchart-md.schema.json to skills/orgchart-md/schema.json');
  const s = JSON.parse(a);
  assert.deepEqual(s.properties.theme.enum, THEME_IDS);
  assert.deepEqual(s.properties.paper.enum, PAPER_IDS);
  assert.deepEqual(s.properties.orientation.enum, ORIENTATIONS);
  assert.deepEqual(s.properties.layout.enum, LAYOUTS);
  assert.deepEqual(s.required, REQUIRED);
  assert.deepEqual(Object.keys(s.properties).sort(), [...DOC_FIELDS].sort());
  assert.deepEqual(Object.keys(s.properties.people.items.properties).sort(), [...PERSON_FIELDS].sort());
  assert.deepEqual(s.properties.labels.propertyNames.enum, LABEL_KEYS);
  for (const [k, max] of Object.entries(LIMITS)) assert.equal(s.properties[k].maxLength, max, k);
  for (const [k, max] of Object.entries(PERSON_LIMITS)) assert.equal(s.properties.people.items.properties[k].maxLength, max, k);
});

test('text helpers: initials, name keys, templates, direction', () => {
  assert.equal(initials('Ada Lovelace'), 'AL');
  assert.equal(initials('Jean-Luc Picard'), 'JP');
  assert.equal(initials('madonna'), 'MA');
  assert.equal(initials('Dr Imogen Hartley'), 'DH');
  assert.equal(initials('خالد المنصوري'), 'خ');
  assert.equal(initials('Zoë Ångström'), 'ZÅ');
  assert.equal(initials('   '), '?');
  assert.equal(nameKey('  Ada   LOVELACE '), 'ada lovelace');
  assert.equal(fmt('{n} more · page {p}', { n: 3, p: 2 }), '3 more · page 2');
  assert.equal(fmt('{x}', {}), '{x}');
  assert.equal(textDir('مرحبا'), 'rtl');
  assert.equal(textDir('שלום'), 'rtl');
  assert.equal(textDir('123 hello'), 'ltr');
  assert.equal(textDir('123'), 'auto');
  assert.equal(langDir('ar'), 'rtl');
  assert.equal(langDir('fa-IR'), 'rtl');
  assert.equal(langDir('pt-BR'), 'ltr');
  assert.equal(esc('<a href="x">&\''), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;');
});

const area = { w: 273, h: 153 };
const ctx = { wrap: 6, layout: 'vertical', rtl: false };

test('layout: a small team fits on one page; a big one splits, and every person shows once', () => {
  const small = buildModel(load('tidepool-labs.yaml'));
  const one = paginate(small, { area, ...ctx });
  assert.equal(one.length, 1);
  assert.ok(one[0].scale >= 0.78);
  const big = buildModel(load('northfield-school.csv'));
  const pages = paginate(big, { area, ...ctx });
  assert.ok(pages.length >= 2, 'the school needs more than one page');
  const seen = new Map();
  for (const pg of pages) {
    for (const nd of pg.layout.nodes) {
      assert.ok(nd.x >= -0.01 && nd.y >= -0.01 && nd.x + nd.w <= pg.layout.w + 0.01 && nd.y + nd.h <= pg.layout.h + 0.01, `page ${pg.number}: card inside the layout`);
      if (!nd.stub) seen.set(nd.id, (seen.get(nd.id) || 0) + 1);
    }
    for (const [id, target] of pg.stubPage) {
      assert.equal(pages[target - 1].root.id, id, 'a stub points at the page that starts with that person');
      assert.equal(pages[target - 1].parentPage, pg.number);
    }
  }
  assert.equal(seen.size, big.people.length);
  assert.ok([...seen.values()].every((n) => n === 1), 'one full card per person');
  assert.equal(pages[0].parentPage, null);
});

test('layout: cards never overlap, in either direction', () => {
  for (const f of examples) {
    const model = buildModel(load(f), { baseDir: exDir });
    for (const layout of ['vertical', 'horizontal']) {
      for (const pg of paginate(model, { area: { w: 273, h: 153 }, wrap: 6, layout, rtl: false })) {
        const ns = pg.layout.nodes;
        for (let i = 0; i < ns.length; i++) {
          for (let j = i + 1; j < ns.length; j++) {
            const a = ns[i];
            const b = ns[j];
            const apart = a.x + a.w <= b.x + 0.01 || b.x + b.w <= a.x + 0.01 || a.y + a.h <= b.y + 0.01 || b.y + b.h <= a.y + 0.01;
            assert.ok(apart, `${f} ${layout} page ${pg.number}: ${a.id} overlaps ${b.id}`);
          }
        }
      }
    }
  }
});

test('layout: wide teams wrap into columns and right-to-left mirrors the tree', () => {
  const people = [{ name: 'Boss' }, ...Array.from({ length: 14 }, (_, i) => ({ name: `P${i}`, reports_to: 'Boss' }))];
  const model = buildModel({ title: 'T', people });
  const lay = layoutTree(model.root, { collapsed: new Set(), wrap: 6, layout: 'vertical', rtl: false });
  const xs = new Set(lay.nodes.filter((n) => n.id !== model.root.id).map((n) => n.x));
  assert.equal(xs.size, 3, '14 reports wrap into 3 columns of at most 5');
  const rtl = layoutTree(model.root, { collapsed: new Set(), wrap: 6, layout: 'vertical', rtl: true });
  const a = lay.nodes.find((n) => n.id === 1);
  const b = rtl.nodes.find((n) => n.id === 1);
  assert.ok(Math.abs(a.x + b.x + a.w - lay.w) < 0.01, 'mirrored across the middle');
  assert.equal(GEOM.cw, 50);
});

test('layout: several top people sit side by side under no card', () => {
  const model = buildModel({ title: 'T', people: [{ name: 'A' }, { name: 'B' }, { name: 'C', reports_to: 'A' }] });
  assert.ok(model.root.virtual);
  const html = renderDocument({ title: 'T', people: [{ name: 'A' }, { name: 'B' }, { name: 'C', reports_to: 'A' }] });
  assert.equal((html.match(/class="node/g) || []).length, 3);
});

test('render: pages, paper, orientation, theme classes, fit script', () => {
  for (const theme of THEME_IDS) {
    for (const paper of PAPER_IDS) {
      for (const orientation of ORIENTATIONS) {
        const html = renderDocument(org(), { theme, paper, orientation });
        const p = PAPERS[paper];
        const [w, h] = orientation === 'landscape' ? [p.h, p.w] : [p.w, p.h];
        assert.match(html, new RegExp(`@page\\{size:${w}mm ${h}mm;margin:0\\}`));
        assert.equal((html.match(/<section class="page /g) || []).length, 1);
        assert.match(html, new RegExp(`class="page theme-${theme}"`));
        assert.match(html, /data-fit="pending"/);
        assert.match(html, /<title>Acme Test<\/title>/);
      }
    }
  }
  assert.throws(() => renderDocument(org(), { theme: 'neon' }), /unknown theme/);
  assert.throws(() => renderDocument(org(), { paper: 'a5' }), /unknown paper/);
  assert.throws(() => renderDocument(org(), { view: 'poster' }), /unknown view/);
  assert.throws(() => renderDocument({ title: 'T', people: [] }), /not valid/);
  assert.doesNotMatch(renderDocument(org(), { webfonts: false }), /fonts\.googleapis/);
  assert.match(renderDocument(org()), /fonts\.googleapis/);
});

test('render: options beat the document; the horizontal layout and the legend work', () => {
  assert.match(renderDocument(org({ theme: 'startup' })), /theme-startup/);
  assert.match(renderDocument(org({ theme: 'startup' }), { theme: 'charity' }), /theme-charity/);
  const h = renderDocument(org(), { layout: 'horizontal' });
  assert.equal((h.match(/class="node/g) || []).length, 3);
  const legend = renderDocument(org());
  assert.match(legend, /<li class="lg"[^>]*><i class="sw"><\/i>Ops<\/li>/);
  assert.doesNotMatch(renderDocument(org({ legend: false })), /class="legend"/);
  assert.match(renderDocument(org({ footer: 'Made up' })), /<p class="p-note" dir="auto">Made up<\/p>/);
});

test('render: open roles, dotted lines, stubs and links between pages', () => {
  const doc = load('tidepool-labs.yaml');
  const html = renderDocument(doc);
  assert.match(html, /class="node open"/);
  assert.match(html, /class="ed"/);
  assert.match(html, /av av-open/);
  const school = renderDocument(load('northfield-school.csv'), { baseDir: exDir });
  assert.match(school, /<a class="more" href="#page-2">\d+ more · page 2 →<\/a>/);
  assert.match(school, /id="page-2"/);
  assert.match(school, /<a href="#page-1">Continued from page 1<\/a>/);
  assert.match(school, /Page 1 of 2/);
});

test('render: a dotted line to someone on another page becomes a note on the card', () => {
  const html = renderDocument(load('northfield-school.csv'), { baseDir: exDir });
  assert.match(html, /<div class="dn" dir="auto">Dotted line to Eleanor Whitcombe<\/div>/);
});

test('render: directory view lists every person under their team', () => {
  for (const f of examples) {
    const doc = load(f);
    const html = renderDocument(doc, { view: 'directory', baseDir: exDir });
    const rows = (html.match(/class="drow"/g) || []).length;
    assert.equal(rows, doc.people.length, f);
    assert.match(html, /class="page dir theme-/);
  }
  const html = renderDocument(org(), { view: 'directory' });
  assert.match(html, /<h2 class="dteam"[^>]*><i><\/i>Ops<span>People: 2<\/span><\/h2>/);
  assert.match(html, /Reports to Ada Lovelace/);
  assert.match(html, /@page\{size:210mm 297mm/);
});

test('render: photos are embedded from the team folder; bad paths show initials', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'orgchart-photos-'));
  fs.writeFileSync(path.join(dir, 'ada.svg'), '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4"/>');
  const doc = (photo) => ({ title: 'T', people: [{ name: 'Ada Lovelace', photo }] });
  const ok = renderDocument(doc('ada.svg'), { baseDir: dir });
  assert.match(ok, /<img class="av" src="data:image\/svg\+xml;base64,[A-Za-z0-9+/=]+" alt="">/);
  const missing = renderDocument(doc('nope.png'), { baseDir: dir });
  assert.doesNotMatch(missing, /<img/);
  assert.match(missing, />AL</);
});

test('render: labels can be overridden for any language', () => {
  const doc = org({ lang: 'de', labels: { org_chart: 'Organigramm', no_team: 'Ohne Team' } });
  assert.match(renderDocument(doc), /<p class="p-kicker" dir="auto">Organigramm<\/p>/);
  assert.match(renderDocument(doc, { view: 'directory' }), /Ohne Team/);
});

test('preview: the first page in each theme, with unique ids', () => {
  const html = renderPreview(load('northfield-school.csv'), { baseDir: exDir });
  assert.equal((html.match(/<figure class="preview">/g) || []).length, THEME_IDS.length);
  for (const id of THEME_IDS) assert.match(html, new RegExp(`${id} <span>· ${esc(THEMES[id].label)}`));
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, 'ids are unique');
  assert.equal((renderPreview(org(), { themes: ['dashboard'] }).match(/<figure/g) || []).length, 1);
});

test('right-to-left and non-Latin text', () => {
  const ar = load('najm-logistics.json');
  const html = renderDocument(ar);
  assert.match(html, /<html lang="ar" dir="rtl"/);
  assert.match(html, /<div class="nm" dir="auto">خالد المنصوري<\/div>/);
  assert.match(html, /الهيكل التنظيمي/, 'built-in Arabic labels');
  assert.match(html, /Noto\+Sans\+Arabic/);
  // The top person sits at the right of the first row's centre; the first report in the list sits right of the last.
  const model = buildModel(ar);
  const [pg] = paginate(model, { area, ...ctx, rtl: true });
  const x = (name) => pg.layout.nodes.find((n) => model.nodes[n.id].name === name).x;
  assert.ok(x('ليلى الحداد') > x('عمر النجار'), 'managers run right to left in the order of the list');
  const jp = renderDocument({ title: '会社', people: [{ name: '山田 太郎', role: '社長' }, { name: 'Иван Петров', role: 'Директор', reports_to: '山田 太郎' }, { name: 'José Ñandú', reports_to: '山田 太郎' }] });
  assert.match(jp, /山田 太郎/);
  assert.match(jp, /Иван Петров/);
  assert.match(jp, /<html lang="en" dir="ltr"/);
});

test('describeDocument reports pages and the smallest scale', () => {
  const d = describeDocument(load('northfield-school.csv'), { baseDir: exDir });
  assert.ok(d.pages >= 2);
  assert.ok(d.minScale >= 0.7);
  assert.equal(d.people, 40);
});

test('every theme has an id, label, mood, fonts, a palette and scoped CSS', () => {
  assert.equal(THEME_IDS.length, 5);
  for (const [id, t] of Object.entries(THEMES)) {
    assert.equal(t.id, id);
    for (const k of ['label', 'mood', 'css', 'neutral']) assert.equal(typeof t[k], 'string', `${id}.${k}`);
    assert.ok(Array.isArray(t.fonts) && t.fonts.length >= 2, `${id}: two font families`);
    assert.ok(Array.isArray(t.palette) && t.palette.length === 8 && t.palette.every((c) => /^#[0-9a-f]{6}$/i.test(c)), `${id}: eight hex colours`);
    for (const rule of t.css.split('}').map((r) => r.trim()).filter(Boolean)) {
      assert.match(rule, new RegExp(`^\\.theme-${id}`), `${id}: scope every rule to .theme-${id}: ${rule.slice(0, 60)}`);
    }
  }
  const families = THEME_IDS.map((id) => THEMES[id].fonts[0].split(':')[0]);
  assert.equal(new Set(families).size, 5, 'each theme has its own main typeface');
});
