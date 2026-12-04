// Paper sizes in millimetres, portrait. "u" scales the page chrome (type, margins) on big paper.

export const PAPERS = {
  a4: { w: 210, h: 297, label: 'A4', u: 1 },
  letter: { w: 215.9, h: 279.4, label: 'US Letter', u: 1 },
  a3: { w: 297, h: 420, label: 'A3', u: 1.414 },
};
export const PAPER_IDS = Object.keys(PAPERS);
export const DEFAULT_PAPER = 'a4';
export const ORIENTATIONS = ['landscape', 'portrait'];

/** Page size in mm for a paper and an orientation. */
export function pageSize(paperId, orientation) {
  const p = PAPERS[paperId];
  return orientation === 'portrait' ? { w: p.w, h: p.h } : { w: p.h, h: p.w };
}
