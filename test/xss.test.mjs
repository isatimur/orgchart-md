// Every piece of user text must reach the page escaped. Two layers:
//   1. known attack strings in every field, theme, paper and view;
//   2. a seeded property test with random hostile text (replay with the seed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderDocument, renderPreview } from '../skills/orgchart-md/scripts/lib/render.mjs';
import { THEME_IDS } from '../skills/orgchart-md/scripts/themes/index.mjs';
import { PAPER_IDS } from '../skills/orgchart-md/scripts/lib/papers.mjs';
import { esc } from '../skills/orgchart-md/scripts/lib/text.mjs';

const ATTACKS = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
  "'><iframe src=javascript:alert(1)>",
  '</title><script>alert(1)</script>',
  '</style><script>alert(1)</script>',
  '<b onmouseover=alert(1)>bold</b>',
  '&lt;script&gt; &amp; stays text',
];

/** The only <script> is the fit script; the only <svg> is the edge drawing; no tag carries an on* handler. */
function assertSafe(html, label) {
  assert.equal((html.match(/<script\b/gi) || []).length, 1, `${label}: one script only`);
  assert.equal((html.match(/<svg\b/gi) || []).length, (html.match(/<svg class="edges"/g) || []).length, `${label}: injected svg`);
  for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
    // Look at attribute names only: drop quoted values, which hold escaped text.
    assert.doesNotMatch(tag.replace(/"[^"]*"/g, '""'), /\son[a-z]+\s*=/i, `${label}: event handler attribute in ${tag.slice(0, 80)}`);
  }
  assert.doesNotMatch(html, /<(img|iframe|b|a href="javascript)\b/i, `${label}: injected tag`);
  assert.doesNotMatch(html, /<[^>]*javascript:/i, `${label}: javascript: URL in a tag`);
}

/** A three-person team where one field carries the attack. */
function docWith(field, attack) {
  const doc = {
    title: 'T',
    people: [
      { name: 'Top', role: 'Boss', team: 'A', location: 'Here' },
      { name: 'Mid', role: 'Lead', team: 'A', location: 'There', reports_to: 'Top', dotted_to: 'Top' },
      { name: 'Low', role: 'Dev', team: 'B', location: 'Far', reports_to: 'Mid' },
    ],
  };
  if (['title', 'subtitle', 'footer'].includes(field)) doc[field] = attack;
  else if (field === 'label') doc.labels = { org_chart: attack, open_role: attack, directory: attack, count: attack, reports_to: attack, legend_dotted: attack, no_team: attack, page: attack, more: attack, dotted_to: attack };
  else if (field === 'team-key') doc.teams = { [attack]: '#112233' };
  else if (field === 'name') {
    doc.people[1].name = attack;
    doc.people[2].reports_to = attack;
  } else if (field === 'reports_to-name') {
    doc.people[0].name = attack;
    doc.people[1].reports_to = attack;
    doc.people[1].dotted_to = attack;
  } else if (field === 'open-role') doc.people.push({ role: attack, vacancy: true, reports_to: 'Top', team: attack, location: attack });
  else doc.people[1][field] = attack;
  return doc;
}

const FIELDS = ['title', 'subtitle', 'footer', 'label', 'team-key', 'name', 'reports_to-name', 'role', 'team', 'location', 'open-role'];

test('attack strings in every field, theme, paper and view are escaped', () => {
  for (const attack of ATTACKS) {
    for (const field of FIELDS) {
      const doc = docWith(field, attack);
      for (const theme of THEME_IDS) {
        for (const paper of PAPER_IDS) {
          for (const view of ['chart', 'directory']) assertSafe(renderDocument(doc, { theme, paper, view }), `${field}/${theme}/${paper}/${view}: ${attack}`);
        }
      }
    }
  }
});

test('the lang attribute cannot break out of its quotes', () => {
  assert.throws(() => renderDocument({ title: 'T', lang: 'en" onload="alert(1)', people: [{ name: 'A' }] }), /"lang" is/);
  // The validator stops it first. The renderer escapes it as well, so a caller that skips validation stays safe.
  assert.equal(esc('en" onload="alert(1)'), 'en&quot; onload=&quot;alert(1)');
});

test('colours come from the theme or a checked hex value, never from free text', () => {
  const html = renderDocument({ title: 'T', teams: { A: '#abcdef' }, people: [{ name: 'A', team: 'A' }] });
  assert.match(html, /--team:#abcdef/);
  assert.throws(() => renderDocument({ title: 'T', teams: { A: 'red;}</style><script>alert(1)</script>' }, people: [{ name: 'A' }] }), /not valid/);
});

test('preview escapes too', () => {
  assertSafe(renderPreview(docWith('name', ATTACKS[1])), 'preview');
  assertSafe(renderPreview(docWith('title', ATTACKS[0])), 'preview title');
});

// mulberry32: small, fast, deterministic.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PIECES = ['<', '>', '"', "'", '&', '/', '=', 'script', 'onerror', ' ', '\n', '- ', 'مرحبا', 'שלום', '種', '🌱', 'é', 'x', String.fromCharCode(0x202e), String.fromCharCode(0), '{n}', '{name}', '#', ':'];

test('property: random hostile text never injects markup', () => {
  const SEED = 20261204;
  const CASES = 250;
  const r = rng(SEED);
  const text = (max) => Array.from({ length: 1 + Math.floor(r() * max) }, () => PIECES[Math.floor(r() * PIECES.length)]).join('');
  for (let i = 0; i < CASES; i++) {
    const count = 2 + Math.floor(r() * 5);
    const people = Array.from({ length: count }, (_, k) => ({
      name: `${text(6)}#${k}`,
      role: text(8),
      team: r() < 0.7 ? text(3) : undefined,
      location: r() < 0.5 ? text(3) : undefined,
    }));
    for (let k = 1; k < count; k++) people[k].reports_to = people[Math.floor(r() * k)].name;
    const doc = { title: `T${text(8)}`, subtitle: text(6), footer: text(6), people };
    const theme = THEME_IDS[i % THEME_IDS.length];
    const view = i % 2 ? 'directory' : 'chart';
    try {
      assertSafe(renderDocument(doc, { theme, view }), `case ${i}`);
    } catch (e) {
      e.message += `\n(seed ${SEED}, case ${i}, doc ${JSON.stringify(doc)})`;
      throw e;
    }
  }
});
