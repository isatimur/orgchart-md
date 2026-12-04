// CLI tests: run the real entry point as a user would and check exit codes and files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../skills/orgchart-md/scripts/orgchart-md.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = path.join(root, 'cli', 'orgchart-md.mjs');
const ENGINE = path.join(root, 'skills', 'orgchart-md', 'scripts', 'orgchart-md.mjs');
const example = path.join(root, 'examples', 'tidepool-labs.yaml');
const school = path.join(root, 'examples', 'northfield-school.csv');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'orgchart-md-cli-'));
const run = (args, bin = CLI) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', cwd: tmp });
const write = (name, value) => {
  const p = path.join(tmp, name);
  fs.writeFileSync(p, typeof value === 'string' ? value : JSON.stringify(value));
  return p;
};

test('help and version', () => {
  const r = run(['help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Usage:/);
  assert.equal(run([]).status, 0);
  assert.equal(run(['--version']).stdout.trim(), VERSION);
});

test('the wrapper and the engine inside the skill give the same result', () => {
  assert.equal(run(['themes'], ENGINE).stdout, run(['themes']).stdout);
  const list = JSON.parse(run(['themes', '--json']).stdout);
  assert.equal(list.length, 5);
  assert.ok(list.every((t) => t.id && t.label && t.mood));
});

test('validate: ok exits 0 for YAML, CSV and JSON', () => {
  for (const f of fs.readdirSync(path.join(root, 'examples'))) {
    const r = run(['validate', path.join(root, 'examples', f)]);
    assert.equal(r.status, 0, `${f}: ${r.stderr}`);
    assert.match(r.stdout, /is valid \(\d+ people\)/);
  }
});

test('validate: a bad file exits 1 and lists every problem, with a fix', () => {
  const bad = run(['validate', write('bad.json', { title: 'T', theme: 'neon', people: [{ name: 'A', reports_to: 'Bee' }, { name: 'B' }, { name: 'b' }] })]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /3 problems/);
  assert.match(bad.stderr, /duplicate name/);
  assert.match(bad.stderr, /"A" reports to "Bee"/);
  const cycle = run(['validate', write('cycle.yaml', 'title: T\npeople:\n  - name: A\n    reports_to: B\n  - name: B\n    reports_to: A\n')]);
  assert.equal(cycle.status, 1);
  assert.match(cycle.stderr, /reporting loop/);
  const broken = run(['validate', write('broken.json', '{ "title": ')]);
  assert.equal(broken.status, 1);
  assert.match(broken.stderr, /not valid JSON/);
  const badYaml = run(['validate', write('bad.yaml', 'title: "x\n')]);
  assert.equal(badYaml.status, 1);
  assert.match(badYaml.stderr, /not valid YAML/);
  assert.match(run(['validate', 'missing.json']).stderr, /no such file/);
  const bom = run(['validate', write('bom.json', String.fromCharCode(0xfeff) + '{"title":"T","people":[{"name":"A"}]}')]);
  assert.equal(bom.status, 0, bom.stderr);
});

test('validate prints warnings and still exits 0', () => {
  const r = run(['validate', write('warn.json', { title: 'T', people: [{ name: 'A' }, { name: 'B' }] })]);
  assert.equal(r.status, 0);
  assert.match(r.stderr, /warning: 2 people have no manager/);
});

test('render writes the HTML file; theme, paper, orientation and layout flags apply', () => {
  const out = path.join(tmp, 'out', 'chart.html');
  const r = run(['render', example, '--theme', 'dashboard', '--paper', 'letter', '--orientation', 'portrait', '--layout', 'horizontal', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /theme dashboard, paper US Letter, 1 page/);
  const html = fs.readFileSync(out, 'utf8');
  assert.match(html, /class="page theme-dashboard"/);
  assert.match(html, /@page\{size:215.9mm 279.4mm/);
});

test('render defaults the output next to the input file; the directory view has its own name', () => {
  const input = write('team.json', { title: 'T', people: [{ name: 'A', role: 'Boss' }] });
  assert.equal(run(['render', input]).status, 0);
  assert.ok(fs.existsSync(path.join(tmp, 'team.html')));
  assert.equal(run(['render', input, '--view', 'directory']).status, 0);
  assert.ok(fs.existsSync(path.join(tmp, 'team-directory.html')));
  assert.ok(fs.existsSync(input), 'keeps the input');
  const csv = run(['render', school, '--out', path.join(tmp, 'school.html')]);
  assert.match(csv.stdout, /2 pages/);
});

test('preview renders the chosen themes', () => {
  const out = path.join(tmp, 'prev.html');
  const r = run(['preview', example, '--themes', 'corporate,startup,charity', '--out', out]);
  assert.equal(r.status, 0, r.stderr);
  assert.equal((fs.readFileSync(out, 'utf8').match(/<figure/g) || []).length, 3);
});

test('usage errors exit 2', () => {
  assert.equal(run(['bogus']).status, 2);
  assert.equal(run(['render']).status, 2);
  assert.equal(run(['render', example, '--theme', 'neon']).status, 2);
  assert.equal(run(['render', example, '--paper']).status, 2);
  assert.equal(run(['render', example, '--view', 'poster']).status, 2);
  assert.equal(run(['render', example, '--layout', 'radial']).status, 2);
  assert.equal(run(['pdf']).status, 2);
  assert.equal(run(['preview', example, '--themes', 'corporate,neon']).status, 2);
});

test('pdf of a missing file exits 1 with a clear message', () => {
  const r = run(['pdf', 'nope.html']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no such file/);
});
