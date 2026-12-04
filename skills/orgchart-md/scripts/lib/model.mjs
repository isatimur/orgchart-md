// Turn a valid document into a tree: people, managers, teams, colours and photos.

import fs from 'node:fs';
import path from 'node:path';
import { nameKey, initials } from './text.mjs';
import { photoPath, PHOTO_MAX_BYTES } from './validate.mjs';

const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml' };

/** A photo file as a data URI, or null when it is missing, too big or outside baseDir. */
function readPhoto(photo, baseDir) {
  if (!photo || !baseDir) return null;
  const full = photoPath(photo, baseDir);
  if (!full || !fs.existsSync(full)) return null;
  const stat = fs.statSync(full);
  if (!stat.isFile() || stat.size > PHOTO_MAX_BYTES) return null;
  return `data:${MIME[path.extname(full).toLowerCase()]};base64,${fs.readFileSync(full).toString('base64')}`;
}

const text = (v) => (typeof v === 'string' ? v.trim() : '');

/**
 * Build the model. The document must already be valid.
 * Returns { nodes, root, teams, order }. nodes[i] is person i; the virtual root (when
 * several people have no manager) has virtual: true and sits last.
 */
export function buildModel(doc, { baseDir } = {}) {
  const byKey = new Map();
  const nodes = doc.people.map((p, i) => {
    const name = text(p.name);
    const dotted = Array.isArray(p.dotted_to) ? p.dotted_to : text(p.dotted_to) ? [p.dotted_to] : [];
    const node = {
      id: i,
      name,
      role: text(p.role),
      team: text(p.team),
      location: text(p.location),
      vacancy: p.vacancy === true,
      photo: readPhoto(text(p.photo), baseDir),
      dottedNames: dotted,
      dotted: [],
      parent: null,
      kids: [],
      initials: name ? initials(name) : '+',
    };
    if (name) byKey.set(nameKey(name), i);
    return node;
  });
  doc.people.forEach((p, i) => {
    const boss = text(p.reports_to);
    if (boss) {
      const pi = byKey.get(nameKey(boss));
      nodes[i].parent = pi;
      nodes[pi].kids.push(i);
    }
    nodes[i].dotted = nodes[i].dottedNames.map((d) => byKey.get(nameKey(d)));
  });
  const roots = nodes.filter((n) => n.parent === null);
  let root;
  if (roots.length === 1) root = roots[0];
  else {
    root = { id: nodes.length, virtual: true, name: '', role: '', team: '', location: '', vacancy: false, dotted: [], parent: null, kids: roots.map((r) => r.id) };
    for (const r of roots) r.parent = root.id;
    nodes.push(root);
  }
  // Sizes and depth.
  const walk = (n, depth) => {
    n.depth = depth;
    n.size = 1;
    for (const k of n.kids) {
      walk(nodes[k], depth + 1);
      n.size += nodes[k].size;
    }
    n.below = n.size - 1;
  };
  walk(root, 0);
  // Kids as node objects, in the order of the list.
  for (const n of nodes) n.kids = n.kids.map((k) => nodes[k]);
  // Top-down order, for the directory.
  const order = [];
  const visit = (n) => {
    if (!n.virtual) order.push(n);
    n.kids.forEach(visit);
  };
  visit(root);
  return { nodes, root, order, people: nodes.filter((n) => !n.virtual) };
}

/** Team list in order: colours given by the document first, then order of appearance. */
export function teamColours(doc, people, palette) {
  const names = [...Object.keys(doc.teams || {})];
  for (const p of people) if (p.team && !names.includes(p.team)) names.push(p.team);
  const map = new Map();
  names.forEach((t, i) => map.set(t, (doc.teams || {})[t] || palette[i % palette.length]));
  return map;
}
