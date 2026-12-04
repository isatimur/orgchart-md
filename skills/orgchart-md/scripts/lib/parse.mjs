// Read a team file: JSON, YAML (a small, plain subset) or CSV.
// Zero dependencies. Every format ends as the same document object.

import fs from 'node:fs';
import path from 'node:path';

export class ParseError extends Error {}

// ---------- CSV ----------

const CSV_ALIASES = {
  manager: 'reports_to', reports: 'reports_to', reportsto: 'reports_to', boss: 'reports_to', line_manager: 'reports_to',
  title: 'role', job_title: 'role', position: 'role',
  department: 'team', group: 'team',
  office: 'location', city: 'location',
  photo_path: 'photo', image: 'photo', picture: 'photo',
  dotted: 'dotted_to', dotted_line: 'dotted_to',
  open: 'vacancy', vacant: 'vacancy',
};
const TRUE = new Set(['true', 'yes', 'y', '1', 'open', 'vacant', 'x']);
const FALSE = new Set(['false', 'no', 'n', '0', '']);

/** Split CSV text into rows of cells. Handles quotes, doubled quotes and line breaks in cells. */
export function csvRows(text, delimiter) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && cell === '') quoted = true;
    else if (c === delimiter) {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      cell = '';
      rows.push(row);
      row = [];
    } else cell += c;
  }
  if (quoted) throw new ParseError('the CSV has an opening quote that never closes');
  if (cell !== '' || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

function scalarMeta(key, value) {
  if (key === 'wrap') return Number(value);
  if (key === 'legend') return TRUE.has(value.toLowerCase());
  return value;
}

/** CSV with an optional header block of "# key: value" lines, then a header row, then one person per row. */
export function parseCsv(text) {
  const src = text.replace(/\r\n?/g, '\n');
  const meta = {};
  const body = [];
  let inMeta = true;
  for (const line of src.split('\n')) {
    const m = inMeta && line.match(/^#\s*([A-Za-z_]+)\s*:\s*(.*)$/);
    if (m) meta[m[1].toLowerCase()] = scalarMeta(m[1].toLowerCase(), m[2].trim());
    else {
      if (line.trim() !== '') inMeta = false;
      body.push(line);
    }
  }
  const joined = body.join('\n');
  const first = joined.split('\n').find((l) => l.trim()) || '';
  const delimiter = [',', ';', '\t'].map((d) => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = csvRows(joined, delimiter);
  if (!rows.length) throw new ParseError('the CSV has no header row. Start with: name,role,reports_to,team,location');
  const header = rows[0].map((h) => {
    const k = h.trim().toLowerCase().replace(/[\s-]+/g, '_');
    return CSV_ALIASES[k] || k;
  });
  const people = rows.slice(1).map((cells) => {
    const p = {};
    header.forEach((key, i) => {
      const v = (cells[i] ?? '').trim();
      if (!key || v === '') return;
      if (key === 'vacancy') p.vacancy = TRUE.has(v.toLowerCase()) ? true : FALSE.has(v.toLowerCase()) ? false : v;
      else if (key === 'dotted_to') p.dotted_to = v.includes('|') ? v.split('|').map((s) => s.trim()).filter(Boolean) : v;
      else p[key] = v;
    });
    return p;
  });
  return { ...meta, people };
}

// ---------- YAML (plain subset) ----------

function stripComment(line) {
  let q = null;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === '\\' && q === '"') i++;
      else if (c === q) q = null;
    } else if (c === '"' || c === "'") {
      if (i === 0 || /[\s:\[,{-]/.test(line[i - 1])) q = c;
    } else if (c === '#' && (i === 0 || /\s/.test(line[i - 1]))) return line.slice(0, i);
  }
  return line;
}

function splitFlow(text, n) {
  const out = [];
  let cur = '';
  let q = null;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      cur += c;
      if (c === '\\' && q === '"') cur += text[++i] ?? '';
      else if (c === q) q = null;
    } else if (c === '"' || c === "'") {
      q = c;
      cur += c;
    } else if (c === ',') {
      out.push(cur);
      cur = '';
    } else cur += c;
  }
  if (cur.trim() !== '' || out.length) out.push(cur);
  return out.map((s) => yamlScalar(s.trim(), n));
}

function yamlScalar(raw, n) {
  const s = raw.trim();
  if (s === '') return '';
  if (s[0] === '"') {
    try {
      return JSON.parse(s);
    } catch {
      throw new ParseError(`line ${n}: the quoted text ${s} is not closed or has a bad escape`);
    }
  }
  if (s[0] === "'") {
    if (s.length < 2 || s[s.length - 1] !== "'") throw new ParseError(`line ${n}: the quoted text ${s} is not closed`);
    return s.slice(1, -1).replace(/''/g, "'");
  }
  if (s[0] === '[') {
    if (s[s.length - 1] !== ']') throw new ParseError(`line ${n}: the list ${s} is not closed with "]"`);
    return splitFlow(s.slice(1, -1), n);
  }
  if (s[0] === '{' || s[0] === '|' || s[0] === '>' || s[0] === '&' || s[0] === '*' || s[0] === '!') {
    throw new ParseError(`line ${n}: "${s[0]}" is not supported. Use plain keys, lists and text, or switch to JSON.`);
  }
  if (s === 'true') return true;
  if (s === 'false') return false;
  if (s === 'null' || s === '~') return null;
  if (/^-?\d+(\.\d+)?$/.test(s)) return Number(s);
  return s;
}

const KEY = /^("(?:[^"\\]|\\.)*"|'[^']*'|[^\s:#'"\[\]{}][^:#]*?)\s*:(?:\s+(.*))?$/;

/** Parse the YAML subset used for team files: maps, lists, quoted or plain text, numbers, booleans, [a, b]. */
export function parseYaml(text) {
  const lines = [];
  text.replace(/\r\n?/g, '\n').split('\n').forEach((raw, i) => {
    const body = stripComment(raw);
    if (!body.trim() || /^---\s*$/.test(body)) return;
    if (/^\s*\t/.test(body)) throw new ParseError(`line ${i + 1}: indent with spaces, not tabs`);
    lines.push({ n: i + 1, indent: body.match(/^ */)[0].length, text: body.trim() });
  });
  let pos = 0;
  const isItem = (l) => l.text === '-' || l.text.startsWith('- ');

  function block(indent) {
    return isItem(lines[pos]) ? list(lines[pos].indent) : map(lines[pos].indent);
  }

  function map(indent) {
    const obj = {};
    while (pos < lines.length && lines[pos].indent === indent && !isItem(lines[pos])) {
      const line = lines[pos];
      const m = line.text.match(KEY);
      if (!m) throw new ParseError(`line ${line.n}: expected "key: value", found "${line.text}"`);
      let key = m[1];
      if (key[0] === '"' || key[0] === "'") key = yamlScalar(key, line.n);
      if (Object.hasOwn(obj, key)) throw new ParseError(`line ${line.n}: the key "${key}" appears twice`);
      pos++;
      const rest = (m[2] ?? '').trim();
      if (rest !== '') obj[key] = yamlScalar(rest, line.n);
      else if (pos < lines.length && (lines[pos].indent > indent || (lines[pos].indent === indent && isItem(lines[pos])))) obj[key] = block(lines[pos].indent);
      else obj[key] = '';
    }
    if (pos < lines.length && lines[pos].indent > indent) {
      throw new ParseError(`line ${lines[pos].n}: unexpected indent. Check the spaces before "${lines[pos].text}"`);
    }
    return obj;
  }

  function list(indent) {
    const arr = [];
    while (pos < lines.length && lines[pos].indent === indent && isItem(lines[pos])) {
      const line = lines[pos];
      const content = line.text === '-' ? '' : line.text.slice(2).trim();
      if (content === '') {
        pos++;
        arr.push(pos < lines.length && lines[pos].indent > indent ? block(lines[pos].indent) : null);
      } else if (KEY.test(content) && !/^["'\[]/.test(content)) {
        // "- key: value": the item is a map whose first key sits on the dash line.
        lines[pos] = { n: line.n, indent: indent + 2, text: content };
        arr.push(map(indent + 2));
      } else {
        pos++;
        arr.push(yamlScalar(content, line.n));
      }
    }
    return arr;
  }

  if (!lines.length) return {};
  const out = block(lines[0].indent);
  if (pos < lines.length) throw new ParseError(`line ${lines[pos].n}: could not read "${lines[pos].text}". Check the indentation.`);
  return out;
}

// ---------- files ----------

/** Read a team file by its extension. Returns the document object. */
export function loadDoc(file) {
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (e) {
    throw new ParseError(`cannot read ${file}: ${e.code === 'ENOENT' ? 'no such file' : e.message}`);
  }
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const ext = path.extname(file).toLowerCase();
  try {
    if (ext === '.csv' || ext === '.tsv') return parseCsv(text);
    if (ext === '.yaml' || ext === '.yml') return parseYaml(text);
    return JSON.parse(text);
  } catch (e) {
    const kind = ext === '.csv' || ext === '.tsv' ? 'CSV' : ext === '.yaml' || ext === '.yml' ? 'YAML' : 'JSON';
    throw new ParseError(`${file} is not valid ${kind}: ${e.message}`);
  }
}

/** The output name next to the input: team.yaml -> team.html. */
export function nextTo(file, suffix) {
  return path.join(path.dirname(file), path.basename(file).replace(/\.(json|ya?ml|csv|tsv)$/i, '') + suffix);
}
