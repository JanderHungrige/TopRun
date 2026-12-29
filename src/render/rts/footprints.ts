import { createRng } from '../../core/rng';
import type { WorldLook } from '../../data/rts/art';
import { CELL_PX, DEPTH, worldToScreen, type Camera } from '../../game/rts/view';
import { rgb } from './shadow-layer';

// Footprints (doc 151): every building stands on trodden ground — darker, a little redder sand reaching FOOT_REACH
// beyond its footprint, with a ragged soft edge and a faint pale dust rim — and the map's rock areas on a softer,
// larger one. A decal is painted once per size from a seeded noise, lying on the ground like it (foreshortened), and
// drawn after the ground and its marks, before the shadow layer.

export const FOOT_REACH = 0.35;
/** A rock area's decal reaches further and is fainter. */
export const ROCK_REACH = 0.6;
const PX = CELL_PX; // decal px a cell, east–west (drawn at zoom 1 size × zoom)
const BLOBS_PER_CELL = 14;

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

type Edge = (t: number, w: number, h: number) => [number, number, number, number];
/** A point `t` of the way along each side (north, east, south, west) and the side's outward normal. */
const EDGES: readonly Edge[] = [
  (t, w) => [t * w, 0, 0, -1],
  (t, w, h) => [w, t * h, 1, 0],
  (t, w, h) => [t * w, h, 0, 1],
  (t, _w, h) => [0, t * h, -1, 0],
];

function paint(g: CanvasRenderingContext2D, w: number, h: number, reach: number, look: WorldLook, faint: number): void {
  const rnd = createRng(Math.round(w * 131 + h * 17 + reach * 1000));
  const W = (w + 2 * reach) * PX;
  const H = (h + 2 * reach) * PX;
  g.save();
  g.scale(1, DEPTH);
  g.fillStyle = rgb(look.foot, 0.16 * faint);
  g.fillRect(reach * PX * 0.7, reach * PX * 0.7, W - reach * PX * 1.4, H - reach * PX * 1.4);
  const n = Math.round((w + h) * 2 * BLOBS_PER_CELL);
  for (let i = 0; i < n; i++) {
    const t = rnd.next();
    const [ex, ey, nx, ny] = EDGES[rnd.int(0, 3)]?.(t, w, h) ?? [0, 0, 0, 0];
    const out = rnd.range(-0.25, reach * 0.8);
    const x = (reach + ex + nx * out) * PX;
    const y = (reach + ey + ny * out) * PX;
    dab(g, x, y, rnd.range(0.12, 0.3) * PX, look.foot, rnd.range(0.1, 0.22) * faint);
    if (rnd.chance(0.35)) dab(g, x + nx * reach * 0.6 * PX, y + ny * reach * 0.6 * PX, rnd.range(0.08, 0.18) * PX, look.rim, 0.12 * faint);
  }
  g.restore();
}

/** The decal for a w × h footprint (cached), or null where canvases are missing. */
export function footDecal(w: number, h: number, reach: number, look: WorldLook, faint = 1): HTMLCanvasElement | null {
  const key = `${w}x${h}@${reach}/${faint}/${look.foot.join()}`; // each world has its own
  const have = decals.get(key);
  if (have) return have;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  const size = footCells(w, h, reach);
  c.width = Math.ceil(size.w * PX);
  c.height = Math.ceil(size.h * PX * DEPTH);
  const g = c.getContext('2d');
  if (!g) return null;
  paint(g, w, h, reach, look, faint);
  decals.set(key, c);
  return c;
}

/** Draws the decal for a footprint whose top-left cell is (cx, cy). */
export function drawFoot(
  ctx: CanvasRenderingContext2D, cam: Camera, cx: number, cy: number, w: number, h: number, reach: number, look: WorldLook,
  faint = 1,
): void {
  const d = footDecal(w, h, reach, look, faint);
  if (!d) return;
  const p = worldToScreen(cam, cx - reach, cy - reach);
  ctx.drawImage(d, p.x, p.y, d.width * cam.zoom, d.height * cam.zoom);
}
