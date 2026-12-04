// Tree layout and pagination. Pure geometry in nominal millimetres: no HTML here.
//
// Vertical layout: managers sit above their branches. People with no team of their
// own (leaves) hang in a column under the manager, and wide teams wrap into several columns.
// Horizontal layout: the tree grows from left to right, one row per person.
// A page that is too big is split: the largest sub-trees move to pages of their own
// and leave a stub card behind ("continued on page N").

export const GEOM = { cw: 50, ch: 19, hgap: 6, vgap: 10, sgap: 3, indent: 8, hang: 4.5, tab: 5.5, hcol: 12, vrow: 3.5 };
export const MIN_SCALE = 0.78;
export const MAX_SCALE = 1.2;

const isStub = (n, ctx) => ctx.collapsed.has(n.id) && n.kids.length > 0;
const hasKids = (n, ctx) => n.kids.length > 0 && !ctx.collapsed.has(n.id);
const nodeH = (n, ctx) => (isStub(n, ctx) ? GEOM.ch + GEOM.tab : GEOM.ch);
const box = (n, ctx, x, y) => ({ id: n.id, x, y, w: GEOM.cw, h: nodeH(n, ctx), stub: isStub(n, ctx) });

function shift(parts, dx, dy) {
  return {
    nodes: parts.nodes.map((n) => ({ ...n, x: n.x + dx, y: n.y + dy })),
    edges: parts.edges.map(([a, b, c, d]) => [a + dx, b + dy, c + dx, d + dy]),
  };
}

function vertical(n, ctx) {
  const G = GEOM;
  const h0 = n.virtual ? 0 : nodeH(n, ctx);
  const self = n.virtual ? [] : [box(n, ctx, 0, 0)];
  const kids = isStub(n, ctx) ? [] : n.kids;
  if (!kids.length) return { w: G.cw, h: h0, anchor: G.cw / 2, nodes: self, edges: [] };
  const branches = kids.filter((k) => hasKids(k, ctx));
  const leaves = kids.filter((k) => !hasKids(k, ctx));
  const spine = G.indent / 2;

  // One short column hangs straight under its manager.
  if (!n.virtual && !branches.length && leaves.length <= ctx.wrap) {
    const nodes = [...self];
    const edges = [];
    let y = h0 + G.hang;
    let lastMid = y;
    for (const k of leaves) {
      nodes.push(box(k, ctx, G.indent, y));
      lastMid = y + G.ch / 2;
      edges.push([spine, lastMid, G.indent, lastMid]);
      y += nodeH(k, ctx) + G.sgap;
    }
    edges.push([spine, h0, spine, lastMid]);
    return { w: G.cw + G.indent, h: y - G.sgap, anchor: G.cw / 2, nodes, edges };
  }

  const slots = branches.map((k) => vertical(k, ctx));
  if (leaves.length) {
    const cols = Math.ceil(leaves.length / ctx.wrap);
    const per = Math.ceil(leaves.length / cols);
    for (let c = 0; c < cols; c++) {
      const nodes = [];
      const edges = [];
      let y = 0;
      let lastMid = 0;
      for (const k of leaves.slice(c * per, (c + 1) * per)) {
        nodes.push(box(k, ctx, G.indent, y));
        lastMid = y + G.ch / 2;
        edges.push([spine, lastMid, G.indent, lastMid]);
        y += nodeH(k, ctx) + G.sgap;
      }
      edges.push([spine, 0, spine, lastMid]);
      slots.push({ w: G.cw + G.indent, h: y - G.sgap, anchor: spine, nodes, edges });
    }
  }

  let x = 0;
  const placed = slots.map((s) => {
    const p = { s, x };
    x += s.w + G.hgap;
    return p;
  });
  const totalW = x - G.hgap;
  const a1 = placed[0].x + placed[0].s.anchor;
  const a2 = placed[placed.length - 1].x + placed[placed.length - 1].s.anchor;
  const mid = (a1 + a2) / 2;
  const dx = n.virtual ? 0 : Math.max(0, G.cw / 2 - mid);
  const w = n.virtual ? totalW : Math.max(totalW + dx, mid + dx + G.cw / 2);
  const rowY = h0 + (n.virtual ? 0 : G.vgap);
  const busY = h0 + G.vgap / 2;
  const nodes = [...self.map((s) => ({ ...s, x: mid + dx - G.cw / 2 }))];
  const edges = [];
  if (!n.virtual) {
    edges.push([mid + dx, h0, mid + dx, busY]);
    if (slots.length > 1) edges.push([a1 + dx, busY, a2 + dx, busY]);
    for (const p of placed) edges.push([p.x + p.s.anchor + dx, busY, p.x + p.s.anchor + dx, rowY]);
  }
  let rowH = 0;
  for (const p of placed) {
    const moved = shift(p.s, p.x + dx, rowY);
    nodes.push(...moved.nodes);
    edges.push(...moved.edges);
    rowH = Math.max(rowH, p.s.h);
  }
  return { w, h: rowY + rowH, anchor: mid + dx, nodes, edges };
}

function horizontal(n, ctx) {
  const G = GEOM;
  const h0 = n.virtual ? 0 : nodeH(n, ctx);
  const self = n.virtual ? [] : [box(n, ctx, 0, 0)];
  const kids = isStub(n, ctx) ? [] : n.kids;
  if (!kids.length) return { w: G.cw, h: h0, anchor: G.ch / 2, nodes: self, edges: [] };
  const slots = kids.map((k) => horizontal(k, ctx));
  let y = 0;
  const placed = slots.map((s) => {
    const p = { s, y };
    y += s.h + G.vrow;
    return p;
  });
  const totalH = y - G.vrow;
  const a1 = placed[0].y + placed[0].s.anchor;
  const a2 = placed[placed.length - 1].y + placed[placed.length - 1].s.anchor;
  const mid = (a1 + a2) / 2;
  const dy = n.virtual ? 0 : Math.max(0, G.ch / 2 - mid);
  const childX = n.virtual ? 0 : G.cw + G.hcol;
  const busX = G.cw + G.hcol / 2;
  const nodes = self.map((s) => ({ ...s, y: mid + dy - G.ch / 2 }));
  const edges = [];
  if (!n.virtual) {
    edges.push([G.cw, mid + dy, busX, mid + dy]);
    if (slots.length > 1) edges.push([busX, a1 + dy, busX, a2 + dy]);
    for (const p of placed) edges.push([busX, p.y + p.s.anchor + dy, childX, p.y + p.s.anchor + dy]);
  }
  let w = n.virtual ? 0 : G.cw;
  for (const p of placed) {
    const moved = shift(p.s, childX, p.y + dy);
    nodes.push(...moved.nodes);
    edges.push(...moved.edges);
    w = Math.max(w, childX + p.s.w);
  }
  return { w, h: Math.max(totalH + dy, mid + dy + G.ch / 2 + (self[0]?.stub ? G.tab : 0)), anchor: mid + dy, nodes, edges };
}

/** Mirror a layout left to right, for right-to-left documents. */
function mirror(lay) {
  return {
    ...lay,
    anchor: lay.w - lay.anchor,
    nodes: lay.nodes.map((n) => ({ ...n, x: lay.w - n.x - n.w })),
    edges: lay.edges.map(([a, b, c, d]) => [lay.w - a, b, lay.w - c, d]),
  };
}

/** Lay out the sub-tree under root. ctx: { collapsed:Set, wrap, layout, rtl }. */
export function layoutTree(root, ctx) {
  const lay = ctx.layout === 'horizontal' ? horizontal(root, ctx) : vertical(root, ctx);
  return ctx.rtl ? mirror(lay) : lay;
}

/** The scale that fits a layout into an area (nominal mm). */
export function fitScale(lay, area) {
  return Math.min(area.w / lay.w, area.h / lay.h, MAX_SCALE);
}

/**
 * Split the tree into pages. Page 1 holds the root. While a page is too big, the largest
 * sub-tree on it moves to a page of its own and leaves a stub. Returns
 * [{ number, root, parentPage, collapsed:Set, layout, scale, stubPage:Map(id -> page number) }].
 */
export function paginate(model, { area, wrap, layout, rtl, minScale = MIN_SCALE }) {
  const pages = [];
  const queue = [{ root: model.root, parentPage: null }];
  for (let at = 0; at < queue.length; at++) {
    const { root, parentPage } = queue[at];
    const collapsed = new Set();
    const ctx = { collapsed, wrap, layout, rtl };
    let lay = layoutTree(root, ctx);
    while (fitScale(lay, area) < minScale) {
      // If one sub-tree is enough to make the page fit, move out the smallest such one.
      // Otherwise move out the largest sub-tree that fits a page by itself, or the largest of all.
      let best = null;
      let bestRank = -1;
      for (const nd of lay.nodes) {
        const n = model.nodes[nd.id];
        if (n === root || nd.stub || n.below < 2) continue;
        const enough = fitScale(layoutTree(root, { collapsed: new Set([...collapsed, n.id]), wrap, layout, rtl }), area) >= minScale;
        const alone = fitScale(layoutTree(n, { collapsed: new Set(), wrap, layout, rtl }), area) >= minScale;
        const rank = enough ? 2 : alone ? 1 : 0;
        const smaller = enough && best && rank === bestRank;
        const better =
          !best || rank > bestRank ||
          (rank === bestRank && (smaller ? n.below < best.below : n.below > best.below)) ||
          (rank === bestRank && n.below === best.below && n.depth < best.depth);
        if (better) {
          best = n;
          bestRank = rank;
        }
      }
      if (!best) break;
      collapsed.add(best.id);
      lay = layoutTree(root, ctx);
    }
    const stubPage = new Map();
    for (const nd of lay.nodes) {
      if (nd.stub) {
        queue.push({ root: model.nodes[nd.id], parentPage: at + 1 });
        stubPage.set(nd.id, queue.length);
      }
    }
    pages.push({ number: at + 1, root, parentPage, collapsed, layout: lay, scale: fitScale(lay, area), stubPage });
  }
  return pages;
}
