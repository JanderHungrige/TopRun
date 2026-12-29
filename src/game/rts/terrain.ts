import type { CellRect, MatchMap } from '../../data/rts/match-map';
import { GROUND_KINDS, type Ground, type GroundKind } from './terrain-types';

// Height terrain (doc 184): a map's plateaus, ramps, canyons, rivers, fords and bridges as per-cell grids. A plateau's
// edge cells (a lower neighbour of the eight) are its cliff; ramps run through it; the high ground is seen only from
// its own level or above (fliers and flares see every level).

/** A ground unit's pace in a ford. */
export const FORD_PACE = 0.5;
/** Seconds a unit or building firing down from the high ground is shown to the side it fires at. */
export const REVEAL = 2;
/** The level a flier sees from: above everything. */
export const AIR_VIEW = 9;

export const KIND: Readonly<Record<GroundKind, number>> = Object.fromEntries(GROUND_KINDS.map((k, i) => [k, i])) as Record<GroundKind, number>;

function fill(n: number, rect: CellRect, put: (i: number) => void): void {
  const [x0, y0, x1, y1] = rect;
  for (let y = Math.max(0, y0); y <= Math.min(n - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(n - 1, x1); x++) put(y * n + x);
}

/** Whether a cell of level `l` has a lower neighbour of the eight (the map's border does not count). */
function lowerNear(level: Uint8Array, n: number, x: number, y: number): boolean {
  const l = level[y * n + x] ?? 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const [nx, ny] = [x + dx, y + dy];
      if (nx >= 0 && ny >= 0 && nx < n && ny < n && (level[ny * n + nx] ?? 0) < l) return true;
    }
  }
  return false;
}

function levels(map: MatchMap): Uint8Array {
  const n = map.cells;
  const level = new Uint8Array(n * n);
  for (const p of map.terrain?.plateaus ?? []) fill(n, p.rect, (i) => (level[i] = Math.max(level[i] ?? 0, p.level)));
  return level;
}

function kinds(map: MatchMap, level: Uint8Array): Uint8Array {
  const n = map.cells;
  const kind = new Uint8Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (lowerNear(level, n, x, y)) kind[y * n + x] = KIND.cliff;
  const t = map.terrain;
  if (!t) return kind;
  const put = (rects: readonly CellRect[], k: GroundKind): void => rects.forEach((r) => fill(n, r, (i) => (kind[i] = KIND[k])));
  put(t.ramps, 'ramp');
  put(t.canyons, 'canyon');
  put(t.rivers, 'river');
  put(t.fords, 'ford');
  put(t.bridges.map((b) => b.rect), 'bridge');
  return kind;
}

/** The level each cell counts as for sight: a top its level, its cliff and ramps one below, water and canyons 0. */
function sights(level: Uint8Array, kind: Uint8Array): Uint8Array {
  const sight = new Uint8Array(level.length);
  for (let i = 0; i < level.length; i++) {
    const k = kind[i] ?? 0;
    const l = level[i] ?? 0;
    sight[i] = k === KIND.open ? l : k === KIND.cliff || k === KIND.ramp ? Math.max(0, l - 1) : 0;
  }
  return sight;
}

/** The green (doc 223): thicket rectangles over open ground only, not under the trees (the map's rocks). */
function brushOf(map: MatchMap, kind: Uint8Array): Uint8Array {
  const n = map.cells;
  const brush = new Uint8Array(kind.length);
  for (const r of map.terrain?.thickets ?? []) fill(n, r, (i) => (brush[i] = kind[i] === KIND.open ? 1 : 0));
  for (const r of map.rocks) fill(n, r, (i) => (brush[i] = 0));
  return brush;
}

/** The ground of a map at the start: every bridge standing, the green unburnt. */
export function terrainOf(map: MatchMap): Ground {
  const level = levels(map);
  const kind = kinds(map, level);
  const bridges = (map.terrain?.bridges ?? []).map((b) => ({ rect: b.rect, along: b.along, up: true, fuse: 0, work: 0, paid: false }));
  return { level, sight: sights(level, kind), kind, bridges, reveals: [], brush: brushOf(map, kind), fires: [] };
}

/** Whether a kind of ground is blocked for ground units (a bridge cell: while its bridge is down). */
export const blockedKind = (k: number): boolean => k === KIND.cliff || k === KIND.canyon || k === KIND.river;

/** Blocks the cliffs, canyons and rivers in a grid, and the cells of fallen bridges. */
export function blockGround(g: Ground, blocked: Uint8Array, n: number): void {
  for (let i = 0; i < g.kind.length; i++) if (blockedKind(g.kind[i] ?? 0)) blocked[i] = 1;
  for (const b of g.bridges) fill(n, b.rect, (i) => (blocked[i] = b.up ? 0 : 1));
}

const cell = (n: number, x: number, y: number): number => {
  const [cx, cy] = [Math.floor(x), Math.floor(y)];
  return cx >= 0 && cy >= 0 && cx < n && cy < n ? cy * n + cx : -1;
};

export function kindAt(g: Ground, n: number, x: number, y: number): GroundKind {
  const i = cell(n, x, y);
  return GROUND_KINDS[i < 0 ? 0 : (g.kind[i] ?? 0)] ?? 'open';
}

/** The level the cell under a world point counts as for sight. */
export function sightAt(g: Ground, n: number, x: number, y: number): number {
  const i = cell(n, x, y);
  return i < 0 ? 0 : (g.sight[i] ?? 0);
}

/** Whether every cell of a footprint is open ground (no cliff, ramp, water, ford, bridge, green or fire) on one level. */
export function buildable(g: Ground, n: number, cx: number, cy: number, size: number): boolean {
  const l = g.level[cy * n + cx];
  for (let y = cy; y < cy + size; y++) {
    for (let x = cx; x < cx + size; x++) {
      if (x < 0 || y < 0 || x >= n || y >= n) return false;
      const i = y * n + x;
      if (g.kind[i] !== KIND.open || g.level[i] !== l || g.brush[i] === 1 || g.brush[i] === 2) return false;
    }
  }
  return true;
}
