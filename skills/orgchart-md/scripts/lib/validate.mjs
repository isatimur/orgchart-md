// Validate a team document. Zero dependencies: this mirrors schema/orgchart-md.schema.json,
// and test/engine.test.mjs keeps the two in step.

import fs from 'node:fs';
import path from 'node:path';
import { THEME_IDS } from '../themes/index.mjs';
import { PAPER_IDS, ORIENTATIONS } from './papers.mjs';
import { LABEL_KEYS } from './labels.mjs';
import { charCount, nameKey, distance } from './text.mjs';

export const LIMITS = { title: 80, subtitle: 120, footer: 120 };
export const PERSON_LIMITS = { name: 60, role: 80, team: 40, location: 40, photo: 200 };
export const MAX_PEOPLE = 500;
export const LAYOUTS = ['vertical', 'horizontal'];
export const REQUIRED = ['title', 'people'];
export const DOC_FIELDS = ['$schema', 'title', 'subtitle', 'footer', 'theme', 'paper', 'orientation', 'layout', 'wrap', 'lang', 'legend', 'teams', 'labels', 'people'];
export const PERSON_FIELDS = ['name', 'role', 'reports_to', 'team', 'location', 'photo', 'vacancy', 'dotted_to'];
const LANG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
const COLOUR = /^#[0-9a-fA-F]{6}$/;
const PHOTO_TYPES = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'];
export const PHOTO_MAX_BYTES = 1_500_000;
export const CLAMP = { name: 34, role: 44 };

const who = (p, i) => (typeof p?.name === 'string' && p.name.trim() ? `"${p.name.trim()}"` : `person ${i + 1}`);

/** Resolve a photo path inside baseDir. Returns null when it points outside. */
export function photoPath(photo, baseDir) {
  const full = path.resolve(baseDir, photo);
  const rel = path.relative(path.resolve(baseDir), full);
  return rel.startsWith('..') || path.isAbsolute(rel) ? null : full;
}

/**
 * Check a document. Returns { errors, warnings }; errors block rendering.
 * With baseDir, photo files are checked on disk too.
 */
export function validate(doc, { baseDir } = {}) {
  const errors = [];
  const warnings = [];
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
    return { errors: ['the file must hold one object with a title and a list of people'], warnings };
  }
  for (const key of Object.keys(doc)) {
    if (!DOC_FIELDS.includes(key)) errors.push(`unknown field "${key}" (allowed: ${DOC_FIELDS.slice(1).join(', ')})`);
  }
  if (typeof doc.title !== 'string' || doc.title.trim() === '') errors.push('"title" is required and must be non-empty text');
  for (const key of ['$schema', 'subtitle', 'footer', 'theme', 'paper', 'orientation', 'layout', 'lang']) {
    if (doc[key] !== undefined && typeof doc[key] !== 'string') errors.push(`"${key}" must be text`);
  }
  for (const [key, max] of Object.entries(LIMITS)) {
    if (typeof doc[key] === 'string' && charCount(doc[key]) > max) errors.push(`"${key}" has ${charCount(doc[key])} characters; the limit is ${max}`);
  }
  const enums = [['theme', THEME_IDS], ['paper', PAPER_IDS], ['orientation', ORIENTATIONS], ['layout', LAYOUTS]];
  for (const [key, ids] of enums) {
    if (typeof doc[key] === 'string' && !ids.includes(doc[key])) errors.push(`"${key}" is "${doc[key]}"; use one of: ${ids.join(', ')}`);
  }
  if (typeof doc.lang === 'string' && !LANG.test(doc.lang)) errors.push(`"lang" is "${doc.lang}"; use a language tag such as "en", "pt-BR" or "ar"`);
  if (doc.wrap !== undefined && !(Number.isInteger(doc.wrap) && doc.wrap >= 2 && doc.wrap <= 12)) errors.push('"wrap" must be a whole number from 2 to 12 (people per column)');
  if (doc.legend !== undefined && typeof doc.legend !== 'boolean') errors.push('"legend" must be true or false');
  if (doc.teams !== undefined) {
    if (!doc.teams || typeof doc.teams !== 'object' || Array.isArray(doc.teams)) errors.push('"teams" must map a team name to a colour, such as Design: "#2f6f4e"');
    else {
      for (const [team, colour] of Object.entries(doc.teams)) {
        if (typeof colour !== 'string' || !COLOUR.test(colour)) errors.push(`"teams" colour for "${team}" must look like #2f6f4e`);
      }
    }
  }
  if (doc.labels !== undefined) {
    if (!doc.labels || typeof doc.labels !== 'object' || Array.isArray(doc.labels)) errors.push('"labels" must map a label name to text');
    else {
      for (const [k, v] of Object.entries(doc.labels)) {
        if (!LABEL_KEYS.includes(k)) errors.push(`unknown label "${k}" (allowed: ${LABEL_KEYS.join(', ')})`);
        else if (typeof v !== 'string') errors.push(`label "${k}" must be text`);
      }
    }
  }

  if (!Array.isArray(doc.people) || doc.people.length === 0) {
    errors.push('"people" is required and must be a list with at least one person');
    return { errors, warnings };
  }
  if (doc.people.length > MAX_PEOPLE) errors.push(`"people" has ${doc.people.length} entries; the limit is ${MAX_PEOPLE}`);

  // Per-person field checks.
  const names = new Map();
  doc.people.forEach((p, i) => {
    if (!p || typeof p !== 'object' || Array.isArray(p)) {
      errors.push(`person ${i + 1}: each person must be an object with a name and a role`);
      return;
    }
    const label = who(p, i);
    for (const key of Object.keys(p)) {
      if (!PERSON_FIELDS.includes(key)) errors.push(`${label}: unknown field "${key}" (allowed: ${PERSON_FIELDS.join(', ')})`);
    }
    for (const key of ['name', 'role', 'reports_to', 'team', 'location', 'photo']) {
      if (p[key] !== undefined && p[key] !== null && typeof p[key] !== 'string') errors.push(`${label}: "${key}" must be text`);
    }
    if (p.vacancy !== undefined && p.vacancy !== null && typeof p.vacancy !== 'boolean') errors.push(`${label}: "vacancy" must be true or false`);
    const d = p.dotted_to;
    if (d !== undefined && d !== null && typeof d !== 'string' && !(Array.isArray(d) && d.every((x) => typeof x === 'string'))) {
      errors.push(`${label}: "dotted_to" must be a name or a list of names`);
    }
    const named = typeof p.name === 'string' && p.name.trim() !== '';
    if (!named && p.vacancy !== true) errors.push(`${label}: "name" is required (only an open role may leave the name out)`);
    if (p.vacancy === true && !named && !(typeof p.role === 'string' && p.role.trim())) errors.push(`${label}: an open role needs a "role"`);
    for (const [key, max] of Object.entries(PERSON_LIMITS)) {
      if (typeof p[key] === 'string' && charCount(p[key]) > max) errors.push(`${label}: "${key}" has ${charCount(p[key])} characters; the limit is ${max}`);
    }
    if (named) {
      const k = nameKey(p.name);
      if (names.has(k)) errors.push(`duplicate name "${p.name.trim()}" (people ${names.get(k) + 1} and ${i + 1}); names must be unique, so add a middle initial or a suffix`);
      else names.set(k, i);
      if (charCount(p.name) > CLAMP.name) warnings.push(`${label}: the name has ${charCount(p.name)} characters; it may be cut on the chart (aim for ${CLAMP.name} or fewer)`);
    }
    if (typeof p.role === 'string' && charCount(p.role) > CLAMP.role) warnings.push(`${label}: the role has ${charCount(p.role)} characters; it may be cut on the chart (aim for ${CLAMP.role} or fewer)`);
    if (typeof p.photo === 'string' && p.photo.trim()) {
      const ext = path.extname(p.photo).toLowerCase();
      if (!PHOTO_TYPES.includes(ext)) errors.push(`${label}: photo "${p.photo}" must be ${PHOTO_TYPES.join(', ')}`);
      else if (baseDir) {
        const full = photoPath(p.photo, baseDir);
        if (!full) errors.push(`${label}: photo "${p.photo}" must sit in the same folder as the team file, or below it`);
        else if (!fs.existsSync(full)) warnings.push(`${label}: photo "${p.photo}" was not found; the chart shows initials instead`);
        else if (fs.statSync(full).size > PHOTO_MAX_BYTES) warnings.push(`${label}: photo "${p.photo}" is over ${PHOTO_MAX_BYTES / 1e6} MB; shrink it or the chart shows initials instead`);
      }
    }
  });

  // Relationships.
  const known = [...names.keys()];
  const nameOf = (k) => doc.people[names.get(k)].name.trim();
  const suggest = (raw) => {
    const k = nameKey(raw);
    const best = known.map((x) => [x, distance(k, x)]).sort((a, b) => a[1] - b[1])[0];
    return best && best[1] <= Math.max(1, Math.floor(k.length / 4)) ? ` Did you mean "${nameOf(best[0])}"?` : '';
  };
  const parent = new Map();
  doc.people.forEach((p, i) => {
    if (!p || typeof p !== 'object') return;
    const label = who(p, i);
    if (typeof p.reports_to === 'string' && p.reports_to.trim()) {
      const k = nameKey(p.reports_to);
      if (!names.has(k)) errors.push(`${label} reports to "${p.reports_to.trim()}", who is not in the list.${suggest(p.reports_to)} Add that person or fix the name.`);
      else if (names.get(k) === i) errors.push(`${label} reports to themselves; remove "reports_to" for the top person`);
      else parent.set(i, names.get(k));
    }
    const dotted = Array.isArray(p.dotted_to) ? p.dotted_to : typeof p.dotted_to === 'string' && p.dotted_to.trim() ? [p.dotted_to] : [];
    for (const d of dotted) {
      const k = nameKey(d);
      if (!names.has(k)) errors.push(`${label} has a dotted line to "${d.trim()}", who is not in the list.${suggest(d)}`);
      else if (names.get(k) === i) errors.push(`${label} has a dotted line to themselves`);
      else if (parent.get(i) === names.get(k)) warnings.push(`${label}: the dotted line to "${d.trim()}" repeats the solid line; remove one`);
    }
  });

  // Cycles: follow the manager chain from every person.
  const reported = new Set();
  for (let i = 0; i < doc.people.length; i++) {
    const seen = [];
    let at = i;
    while (at !== undefined && !seen.includes(at)) {
      seen.push(at);
      at = parent.get(at);
    }
    if (at !== undefined) {
      const loop = seen.slice(seen.indexOf(at));
      const key = [...loop].sort().join(',');
      if (!reported.has(key)) {
        reported.add(key);
        const ring = loop.map((x) => `"${doc.people[x].name.trim()}"`);
        errors.push(`reporting loop: ${ring.join(' reports to ')} reports to ${ring[0]}. Break the loop by removing one "reports_to".`);
      }
    }
  }
  if (!errors.length) {
    const roots = doc.people.filter((p, i) => !parent.has(i));
    if (roots.length === 0) errors.push('nobody is at the top: every person has a manager');
    else if (roots.length > 1) {
      const shown = roots.slice(0, 4).map((p) => (p.name ? `"${p.name.trim()}"` : 'an open role'));
      warnings.push(`${roots.length} people have no manager (${shown.join(', ')}${roots.length > 4 ? ', ...' : ''}); the chart shows them side by side at the top`);
    }
  }
  return { errors, warnings };
}
