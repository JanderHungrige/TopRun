// Grid pathing for many units (doc 122): one flow field per goal, shared by every unit sent there. Cells are 1 × 1;
// a world point (x, y) lies in cell (floor x, floor y).

export interface Grid {
  w: number;
  h: number;
  /** 1 = blocked. */
  blocked: Uint8Array;
}

export interface FlowField {
  w: number;
  h: number;
  /** The goal cell (the nearest open one when the asked-for cell is blocked). */
  gx: number;
  gy: number;
  /** Cost to the goal in tenths of a cell (−1 = unreachable or blocked). */
  dist: Int32Array;
  /** The step toward the goal from each cell. */
  dx: Int8Array;
  dy: Int8Array;
}

const STEPS: readonly (readonly [number, number, number])[] = [
  [1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14],
];

export const makeGrid = (w: number, h: number): Grid => ({ w, h, blocked: new Uint8Array(w * h) });

export function isOpen(g: Grid, cx: number, cy: number): boolean {
  return cx >= 0 && cy >= 0 && cx < g.w && cy < g.h && g.blocked[cy * g.w + cx] === 0;
}

/** Blocks every cell a world rectangle touches. */
export function blockRect(g: Grid, x0: number, y0: number, x1: number, y1: number): void {
  for (let cy = Math.max(0, Math.floor(y0)); cy < Math.min(g.h, Math.ceil(y1)); cy++) {
    for (let cx = Math.max(0, Math.floor(x0)); cx < Math.min(g.w, Math.ceil(x1)); cx++) g.blocked[cy * g.w + cx] = 1;
  }
}

/** A move between two neighbours: no corner cutting past a blocked cell. */
function canStep(g: Grid, cx: number, cy: number, sx: number, sy: number): boolean {
  if (!isOpen(g, cx + sx, cy + sy)) return false;
  return sx === 0 || sy === 0 || (isOpen(g, cx + sx, cy) && isOpen(g, cx, cy + sy));
}

/** The open cell nearest to (cx, cy), by straight distance. */
export function nearestOpen(g: Grid, cx: number, cy: number): [number, number] {
  let best: [number, number] = [cx, cy];
  let bestD = Infinity;
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      const d = (x - cx) ** 2 + (y - cy) ** 2;
      if (isOpen(g, x, y) && d < bestD) [best, bestD] = [[x, y], d];
    }
  }
  return best;
}

/** Costs from every cell to the goal (Dial's bucket queue: costs are small whole numbers). */
function costs(g: Grid, gx: number, gy: number): Int32Array {
  const dist = new Int32Array(g.w * g.h).fill(-1);
  const buckets: number[][] = [[gy * g.w + gx]];
  dist[gy * g.w + gx] = 0;
  for (let d = 0; d < buckets.length; d++) {
    for (const i of buckets[d] ?? []) {
      if (dist[i] !== d) continue;
      const cx = i % g.w;
      const cy = (i - cx) / g.w;
      for (const [sx, sy, c] of STEPS) {
        if (!canStep(g, cx, cy, sx, sy)) continue;
        const j = (cy + sy) * g.w + cx + sx;
        const nd = d + c;
        const old = dist[j] ?? -1;
        if (old !== -1 && old <= nd) continue;
        dist[j] = nd;
        (buckets[nd] ??= []).push(j);
      }
    }
  }
  return dist;
}

export function flowField(g: Grid, x: number, y: number): FlowField {
  const [gx, gy] = nearestOpen(g, Math.floor(x), Math.floor(y));
  const dist = costs(g, gx, gy);
  const dx = new Int8Array(g.w * g.h);
  const dy = new Int8Array(g.w * g.h);
  for (let cy = 0; cy < g.h; cy++) {
    for (let cx = 0; cx < g.w; cx++) {
      const here = dist[cy * g.w + cx] ?? -1;
      if (here <= 0) continue;
      let best = here;
      for (const [sx, sy] of STEPS) {
        const nd = canStep(g, cx, cy, sx, sy) ? (dist[(cy + sy) * g.w + cx + sx] ?? -1) : -1;
        if (nd !== -1 && nd < best) [best, dx[cy * g.w + cx], dy[cy * g.w + cx]] = [nd, sx, sy];
      }
    }
  }
  return { w: g.w, h: g.h, gx, gy, dist, dx, dy };
}

/** The unit direction the field gives at a world point; (0, 0) in the goal cell or where the goal can't be reached. */
export function flowDir(f: FlowField, x: number, y: number): { x: number; y: number } {
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  if (cx < 0 || cy < 0 || cx >= f.w || cy >= f.h) return { x: 0, y: 0 };
  const i = cy * f.w + cx;
  const sx = f.dx[i] ?? 0;
  const sy = f.dy[i] ?? 0;
  const n = Math.hypot(sx, sy);
  return n === 0 ? { x: 0, y: 0 } : { x: sx / n, y: sy / n };
}
