import type { MatchMap } from '../../data/rts/match-map';
import { RIM, type RimSide, type RimSides } from '../../data/rts/rims';
import { KIND } from './terrain';
import type { Ground } from './terrain-types';
import { noise } from './wild-ground';

// The land beyond the map's edge (doc 254), pure: the map's ground with eight more cells on every side. The first cells
// carry on what the map has at its edge; farther out each side ends in its own way along a wandering line. Looks only —
// no rule reads it. Blender renders the ring from the same grid (tests/unit/rts-terrain-export.test.ts).

export interface Rim {
  /** Cells a side with the rim: the map's plus twice RIM. */
  size: number;
  level: Uint8Array;
  /** Index into GROUND_KINDS. */
  kind: Uint8Array;
  /** Cells of deep forest. */
  wood: Uint8Array;
}

/** A cell of the padded grid that lies outside the map: how far out it is, and the side it belongs to. */
interface Out {
  side: RimSide;
  south: boolean;
  /** Cells from the map's edge to this cell's middle. */
  far: number;
}

/** Where a side's end begins and how wide its band is, in cells out from the edge. */
const START = 2.4;
const WANDER = 2.1;
/** Nothing changes nearer than this: the map's own edge carries on. */
const NEAREST = 1.5;
const SECOND = 2.3;
const CANYON = 3;
const RIVER = 4.4;

/** The wandering line, −1 … 1, at a cell of the map's own grid. */
const wander = (x: number, y: number, salt: number): number => 0.65 * noise(x / 5.2, y / 5.2, salt) + 0.35 * noise(x / 2.1, y / 2.1, salt + 4);

/** How far out a side's end begins at a cell. */
const line = (x: number, y: number, salt: number): number => Math.max(NEAREST, START + WANDER * wander(x, y, salt));

/** The padded grid's index of a cell in the map's own coordinates (−RIM … cells + RIM − 1). */
export const rimIndex = (n: number, x: number, y: number): number => (y + RIM) * (n + 2 * RIM) + x + RIM;

export const inMap = (n: number, x: number, y: number): boolean => x >= 0 && y >= 0 && x < n && y < n;

/** Which side an outer cell belongs to: the one it is farther out from. */
export function outAt(n: number, sides: RimSides, x: number, y: number): Out | null {
  if (inMap(n, x, y)) return null;
  const [dx, dy] = [Math.max(-x, x - n + 1, 0), Math.max(-y, y - n + 1, 0)];
  const upright = dy > dx || (dy === dx && noise(x / 3, y / 3, 11) > 0);
  const side = upright ? (y < 0 ? sides.n : sides.s) : x < 0 ? sides.w : sides.e;
  return { side, south: upright && y > 0, far: Math.max(dx, dy) - 0.5 };
}

const clampTo = (n: number, v: number): number => Math.min(n - 1, Math.max(0, v));

/** Water and gorges that run off the map go on to the rim's end; a bridge's or a ford's cells as what they cross. */
function runsOn(map: MatchMap, g: Ground, i: number): number {
  const k = g.kind[i] ?? 0;
  if (k === KIND.canyon || k === KIND.river) return k;
  if (k === KIND.ford) return KIND.river;
  if (k !== KIND.bridge) return KIND.open;
  const [x, y] = [i % map.cells, Math.floor(i / map.cells)];
  const deep = (map.terrain?.canyons ?? []).some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
  return deep ? KIND.canyon : KIND.river;
}

/** What a side digs into the land there: a drop, a canyon or a river (open: nothing). `high`: the land's own level. */
function dug(o: Out, x: number, y: number, high: number): number {
  const from = line(x, y, 21);
  if (o.side === 'drop') return o.far >= from ? KIND.canyon : KIND.open;
  if (o.side === 'canyon') return o.far >= from && o.far < from + CANYON + 0.6 * wander(x, y, 23) ? KIND.canyon : KIND.open;
  if (o.side !== 'river') return KIND.open;
  const bank = from + (high > 0 ? 2 : 0);
  return o.far >= bank && o.far < bank + RIVER ? KIND.river : KIND.open;
}

/** The level a side gives the land there. */
function raised(o: Out, x: number, y: number, high: number): number {
  const from = line(x, y, 31);
  if (o.side === 'river') return o.far >= from ? 0 : high; // the land comes down to the water first
  if (o.side !== 'mountain') return high;
  const second = from + SECOND + 0.7 * wander(x, y, 33);
  return Math.max(high, o.far >= second ? 2 : o.far >= from ? 1 : 0);
}

/** Whether one of the eight cells round `i` passes. */
function beside(size: number, i: number, ok: (j: number) => boolean): boolean {
  const [x, y] = [i % size, Math.floor(i / size)];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const [nx, ny] = [x + dx, y + dy];
      if ((dx || dy) && nx >= 0 && ny >= 0 && nx < size && ny < size && ok(ny * size + nx)) return true;
    }
  }
  return false;
}

/** Every outer cell with its place in the padded grid. */
function eachOuter(n: number, sides: RimSides, fn: (j: number, x: number, y: number, o: Out) => void): void {
  for (let y = -RIM; y < n + RIM; y++) {
    for (let x = -RIM; x < n + RIM; x++) {
      const o = outAt(n, sides, x, y);
      if (o) fn(rimIndex(n, x, y), x, y, o);
    }
  }
}

/** The map's ground with its rim. */
export function rimOf(map: MatchMap, g: Ground, sides: RimSides): Rim {
  const n = map.cells;
  const size = n + 2 * RIM;
  const [level, kind, wood] = [new Uint8Array(size * size), new Uint8Array(size * size), new Uint8Array(size * size)];
  for (let i = 0; i < n * n; i++) {
    const j = rimIndex(n, i % n, Math.floor(i / n));
    [level[j], kind[j]] = [g.level[i] ?? 0, g.kind[i] ?? 0];
  }
  const edge = (x: number, y: number): number => clampTo(n, y) * n + clampTo(n, x);
  eachOuter(n, sides, (j, x, y, o) => {
    kind[j] = runsOn(map, g, edge(x, y)) || dug(o, x, y, g.level[edge(x, y)] ?? 0);
  });
  const wet = (j: number): boolean => kind[j] === KIND.canyon || kind[j] === KIND.river;
  const gorge = kind.map((_, j) => (wet(j) || beside(size, j, wet) ? 1 : 0));
  eachOuter(n, sides, (j, x, y, o) => {
    const high = g.level[edge(x, y)] ?? 0;
    const lift = raised(o, x, y, high);
    level[j] = gorge[j] ? Math.min(lift, high) : lift;
    if (o.side === 'forest' && !wet(j) && o.far >= 0.9 + 0.9 * wander(x, y, 41)) wood[j] = 1;
  });
  eachOuter(n, sides, (j) => {
    const l = level[j] ?? 0;
    if (kind[j] === KIND.open && beside(size, j, (k) => (level[k] ?? 0) < l)) kind[j] = KIND.cliff;
  });
  return { size, level, kind, wood };
}
