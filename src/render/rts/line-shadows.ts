import { BUILDINGS } from '../../data/rts/match-kinds';
import type { Building } from '../../game/rts/match';
import { worldToScreen, type Camera } from '../../game/rts/view';
import { armsOf, gateAxis, isLine, straight, STEP, type Dir, type LineKind } from './line-pieces';
import { neighbours, type LineGrid } from './draw-building';

// The shadows of fences, walls, gates and sandbags (doc 145): their pieces are rendered without one, because baked
// shadows doubled up at every joint. Each piece's footprint is swept east-north-east by its height (the sun of
// tools/blender/rts/kit/scene.py: azimuth 250°, 45° high), and all of a kind's sweeps fill one path once, so where they
// overlap they do not darken each other. They are drawn into the match's shadow layer (doc 151), which gives them the
// world's shadow colour; fences cast a faint shadow through their mesh.

type Pt = readonly [number, number];

/** Height and half width of a piece, in cells; null for what casts none (a trench is below the ground). */
const SHAPE: Readonly<Record<LineKind, readonly [number, number] | null>> = {
  wall: [0.8, 0.17], gate: [0.8, 0.12], sandbags: [0.24, 0.12], fence: [0.65, 0.03], trench: null,
};
const SUN: Pt = [Math.sin((70 * Math.PI) / 180), -Math.cos((70 * Math.PI) / 180)];

/** The convex hull of points (monotone chain), counter-clockwise on the map (y south). */
export function hull(pts: readonly Pt[]): Pt[] {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o: Pt, a: Pt, b: Pt): number => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: Pt[]): Pt[] => {
    const out: Pt[] = [];
    for (const q of list) {
      while (out.length >= 2 && cross(out[out.length - 2] as Pt, out[out.length - 1] as Pt, q) <= 0) out.pop();
      out.push(q);
    }
    return out.slice(0, -1);
  };
  return [...half(p), ...half([...p].reverse())];
}

/** A box on the map swept by the sun's shadow of a thing `h` tall. */
export function sweep(x0: number, y0: number, x1: number, y1: number, h: number): Pt[] {
  const box: Pt[] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  return hull([...box, ...box.map(([x, y]): Pt => [x + SUN[0] * h, y + SUN[1] * h])]);
}

function boxes(b: Building, kind: LineKind, arms: readonly Dir[], w: number): (readonly [number, number, number, number])[] {
  const { x, y } = b;
  if (kind === 'gate') return gateAxis(arms) === 'ew' ? [[x - 0.5, y - w, x + 0.5, y + w]] : [[x - w, y - 0.5, x + w, y + 0.5]];
  const out: (readonly [number, number, number, number])[] = straight(arms) ? [] : [[x - w, y - w, x + w, y + w]];
  for (const d of arms) {
    const [dx, dy] = STEP[d];
    const ex = x + dx * 0.5;
    const ey = y + dy * 0.5;
    out.push([Math.min(x, ex) - (dx ? 0 : w), Math.min(y, ey) - (dy ? 0 : w), Math.max(x, ex) + (dx ? 0 : w),
      Math.max(y, ey) + (dy ? 0 : w)]);
  }
  return out;
}

function trace(ctx: CanvasRenderingContext2D, cam: Camera, pts: readonly Pt[]): void {
  pts.forEach(([x, y], i) => {
    const p = worldToScreen(cam, x, y);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();
}

export function drawLineShadows(ctx: CanvasRenderingContext2D, cam: Camera, lines: readonly Building[], grid: LineGrid,
  cells: number): void {
  for (const fence of [false, true]) {
    ctx.beginPath();
    for (const b of lines) {
      if (!isLine(b.kind) || (b.kind === 'fence') !== fence || !b.done) continue;
      const shape = SHAPE[b.kind];
      if (!shape || BUILDINGS[b.kind].size !== 1) continue;
      const arms = armsOf(b.kind, neighbours(grid, cells, b.cx, b.cy));
      for (const [x0, y0, x1, y1] of boxes(b, b.kind, arms, shape[1])) trace(ctx, cam, sweep(x0, y0, x1, y1, shape[0]));
    }
    ctx.fillStyle = fence ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.8)';
    ctx.fill('nonzero');
  }
}
