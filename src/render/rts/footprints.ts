import { createRng } from '../../core/rng';
import type { WorldLook } from '../../data/rts/art';
import { cellHash } from '../../game/rts/cell-hash';
import { CELL_PX, DEPTH, worldToScreen, type Camera } from '../../game/rts/view';
import { rgb } from './shadow-layer';

// Footprints (docs 151, 237): every building stands on trodden ground — darker, a little redder earth reaching about
// FOOT_REACH beyond its footprint, rounded and uneven like anything people have walked on, with a faint pale dust rim —
// and the map's rock areas on a softer, larger one. A few decals a size are painted once from a seeded noise, lying on the
// ground like it (foreshortened); a cell picks one. They are drawn after the ground and its marks, before the shadows.

export const FOOT_REACH = 0.35;
/** A rock area's decal reaches further and is fainter. */
export const ROCK_REACH = 0.6;
const PX = CELL_PX; // decal px a cell, east–west (drawn at zoom 1 size × zoom)
const BLOBS_PER_CELL = 16;
/** Decals painted for each size. */
export const FOOT_LOOKS = 4;

/** A decal's size in cells for a footprint of w × h cells reaching `reach` beyond it. */
export const footCells = (w: number, h: number, reach: number): { w: number; h: number } => ({
  w: w + 2 * reach,
  h: h + 2 * reach,
});

const decals = new Map<string, HTMLCanvasElement>();

/** Soft round dabs: alpha `a` in the middle, gone at radius r. */
function dab(g: CanvasRenderingContext2D, x: number, y: number, r: number, col: readonly [number, number, number], a: number): void {
  const grad = g.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, rgb(col, a));
  grad.addColorStop(1, rgb(col, 0));
  g.fillStyle = grad;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

/** How far the trodden ground reaches at angle `a` from the middle of a w × h footprint, in cells: a rounded rectangle
 * whose edge wanders with the look, never more than `reach` beyond the footprint. */
export function footEdge(a: number, w: number, h: number, reach: number, look: number): number {
  const [c, s] = [Math.abs(Math.cos(a)) / (w / 2 + reach), Math.abs(Math.sin(a)) / (h / 2 + reach)];
  const round = 1 / Math.pow(c ** 3 + s ** 3, 1 / 3);
  const wander = 0.07 * Math.sin(3 * a + look * 2.1) + 0.05 * Math.sin(5 * a + look * 4.7) + 0.03 * Math.sin(11 * a + look);
  return round * (0.8 + wander);
}

function paint(g: CanvasRenderingContext2D, w: number, h: number, reach: number, look: WorldLook, faint: number, nr: number): void {
  const rnd = createRng(Math.round(w * 131 + h * 17 + reach * 1000 + nr * 7919));
  const at = (a: number, k: number): [number, number, number] => {
    const d = footEdge(a, w, h, reach, nr) * k;
    return [(w / 2 + reach + Math.cos(a) * d) * PX, (h / 2 + reach + Math.sin(a) * d) * PX, d];
  };
  g.save();
  g.scale(1, DEPTH);
  const n = Math.round((w * h + w + h) * BLOBS_PER_CELL);
  for (let i = 0; i < n; i++) {
    const k = Math.sqrt(rnd.next()) * 0.92;
    const [x, y] = at(rnd.range(0, Math.PI * 2), k);
    dab(g, x, y, rnd.range(0.16, 0.42) * (1.25 - 0.75 * k) * PX, look.foot, rnd.range(0.05, 0.13) * faint);
  }
  for (let i = 0; i < n / 5; i++) {
    const [x, y] = at(rnd.range(0, Math.PI * 2), rnd.range(0.86, 0.98));
    dab(g, x, y, rnd.range(0.05, 0.14) * PX, look.rim, 0.1 * faint);
  }
  g.restore();
}

/** Decal number `nr` for a w × h footprint (cached), or null where canvases are missing. */
export function footDecal(w: number, h: number, reach: number, look: WorldLook, faint = 1, nr = 0): HTMLCanvasElement | null {
  const key = `${w}x${h}@${reach}/${faint}/${look.foot.join()}/${nr}`; // each world has its own
  const have = decals.get(key);
  if (have) return have;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  const size = footCells(w, h, reach);
  c.width = Math.ceil(size.w * PX);
  c.height = Math.ceil(size.h * PX * DEPTH);
  const g = c.getContext('2d');
  if (!g) return null;
  paint(g, w, h, reach, look, faint, nr);
  decals.set(key, c);
  return c;
}

/** Draws the decal for a footprint whose top-left cell is (cx, cy). */
export function drawFoot(
  ctx: CanvasRenderingContext2D, cam: Camera, cx: number, cy: number, w: number, h: number, reach: number, look: WorldLook,
  faint = 1,
): void {
  const d = footDecal(w, h, reach, look, faint, cellHash(cx, cy, FOOT_LOOKS));
  if (!d) return;
  const p = worldToScreen(cam, cx - reach, cy - reach);
  ctx.drawImage(d, p.x, p.y, d.width * cam.zoom, d.height * cam.zoom);
}
