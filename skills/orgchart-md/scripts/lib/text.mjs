// Text helpers: HTML escaping, text direction, initials and templates.
// Every piece of user text goes through esc() before it reaches the page.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape a value for HTML text and attribute positions. */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
}

const RTL_CHAR = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Adlam}]/u;
const LETTER = /\p{L}/u;

/** Direction of the first strong letter: 'rtl', 'ltr', or 'auto' when there is none. */
export function textDir(text) {
  for (const ch of String(text ?? '')) {
    if (RTL_CHAR.test(ch)) return 'rtl';
    if (LETTER.test(ch)) return 'ltr';
  }
  return 'auto';
}

const RTL_LANGS = new Set(['ar', 'he', 'fa', 'ur', 'ps', 'sd', 'ug', 'yi', 'dv', 'ckb']);

/** Page direction for a BCP 47 language tag. */
export function langDir(lang) {
  return RTL_LANGS.has(String(lang ?? '').toLowerCase().split('-')[0]) ? 'rtl' : 'ltr';
}

/** True when the text holds any right-to-left letter. */
export function hasRtl(text) {
  return RTL_CHAR.test(String(text ?? ''));
}

/** Length in characters (code points), the way JSON Schema maxLength counts. */
export function charCount(text) {
  return [...String(text ?? '')].length;
}

/** Key for matching names: trimmed, Unicode-normalised, case-folded, single spaces. */
export function nameKey(name) {
  return String(name ?? '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase();
}

/** One or two letters for an avatar. Arabic and Hebrew names give one letter, so letters never join. */
export function initials(name) {
  const words = String(name ?? '')
    .normalize('NFKC')
    .split(/[\s\-·]+/)
    .map((w) => [...w].filter((c) => LETTER.test(c) || /\p{N}/u.test(c)))
    .filter((w) => w.length);
  if (!words.length) return '?';
  if (hasRtl(name)) return words[0][0];
  const up = (c) => c.toLocaleUpperCase();
  if (words.length === 1) return words[0].slice(0, 2).map(up).join('');
  return up(words[0][0]) + up(words[words.length - 1][0]);
}

/** Fill {name} style slots in a label. Values are escaped by the caller. */
export function fmt(template, vars = {}) {
  return String(template).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

/** Edit distance, for "did you mean" hints. */
export function distance(a, b) {
  const x = [...a];
  const y = [...b];
  let prev = Array.from({ length: y.length + 1 }, (_, i) => i);
  for (let i = 1; i <= x.length; i++) {
    const cur = [i];
    for (let j = 1; j <= y.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[y.length];
}
