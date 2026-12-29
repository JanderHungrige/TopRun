import type { CellRect, MatchMap, PatchSpot } from './match-map';
import { terrain } from './terrain-kit';

// World 2's maps (doc 225), I: under the canopy (the jungle's first lesson), the firebreak (a hold in a clearing ringed
// by green) and brown water (a delta of three river arms). Not mirrored; starts are the main building's top-left cell
// (3 × 3), the commander's workers west of the HQ. No green on or next to a main building, a patch, a vent or a heap.

export type Spot = readonly [number, number];

export const spots = (xs: readonly Spot[], amount: number): PatchSpot[] => xs.map(([cx, cy]) => ({ cx, cy, amount }));
export const vents = (xs: readonly Spot[]): { cx: number; cy: number }[] => xs.map(([cx, cy]) => ({ cx, cy }));
export const heaps = (xs: readonly Spot[], amount: number): { x: number; y: number; amount: number }[] =>
  xs.map(([x, y]) => ({ x, y, amount }));

/** A rectangle of green with clearings cut out of it (each clearing inclusive like the rest). */
export function greenWith(rect: CellRect, ...clearings: readonly CellRect[]): CellRect[] {
  let parts: CellRect[] = [rect];
  for (const [cx0, cy0, cx1, cy1] of clearings) {
    parts = parts.flatMap(([x0, y0, x1, y1]): CellRect[] => {
      if (cx1 < x0 || cx0 > x1 || cy1 < y0 || cy0 > y1) return [[x0, y0, x1, y1]];
      const out: CellRect[] = [];
      if (cy0 > y0) out.push([x0, y0, x1, cy0 - 1]);
      if (cy1 < y1) out.push([x0, cy1 + 1, x1, y1]);
      const [ty0, ty1] = [Math.max(y0, cy0), Math.min(y1, cy1)];
      if (cx0 > x0) out.push([x0, ty0, cx0 - 1, ty1]);
      if (cx1 < x1) out.push([cx1 + 1, ty0, x1, ty1]);
      return out;
    });
  }
  return parts;
}

/** Mission 1 (48 × 48): a stream across the map with two fords; the commander's lane north from the base to the west
 * ford, a belt of green with a small clearing holding the half-way field, and the hive's clearing behind a green
 * trail from the east ford. */
export const CANOPY_MAP: MatchMap = {
  id: 'canopy',
  world: 'jungle',
  family: 'swarm',
  cells: 48,
  rocks: [[3, 14, 4, 15], [20, 4, 21, 5], [40, 31, 41, 32], [34, 41, 35, 42], [24, 41, 25, 42], [44, 18, 45, 19], [6, 2, 7, 3]],
  terrain: terrain({
    rivers: [[0, 23, 47, 24]],
    fords: [[10, 23, 12, 24], [30, 23, 32, 24]],
    thickets: [
      [0, 27, 8, 31],
      ...greenWith([15, 26, 28, 36], [18, 28, 25, 33], [15, 30, 17, 31]),
      [0, 8, 14, 21], [16, 13, 30, 21], [33, 17, 47, 21], [26, 2, 31, 9],
      [30, 34, 39, 40],
    ],
  }),
  patches: [
    ...spots([[3, 33], [2, 35], [2, 37], [2, 39], [3, 41], [5, 42], [7, 43], [9, 44]], 1500),
    ...spots([[20, 29], [21, 31], [23, 32], [24, 30]], 800),
    ...spots([[43, 4], [44, 6], [44, 8], [44, 10], [43, 12], [41, 13]], 1200),
  ],
  vents: vents([[13, 42], [34, 3]]),
  starts: { 0: { cx: 7, cy: 37 }, 1: { cx: 37, cy: 8 } },
  workers: 5,
  minerals: 300,
};

/** Mission 2 (64 × 64): the base in a wide clearing in the south, a ring of green four to six cells out on its west,
 * north and east that every wave has to come through, a stream in the north with three fords, the hive far north. */
export const FIREBREAK_RING: readonly CellRect[] = [[10, 28, 15, 63], [49, 28, 54, 63], [16, 28, 48, 33]];

export const FIREBREAK_MAP: MatchMap = {
  id: 'firebreak',
  world: 'jungle',
  family: 'swarm',
  cells: 64,
  rocks: [[22, 22, 23, 23], [40, 22, 41, 23], [5, 30, 6, 31], [57, 37, 58, 38], [26, 15, 27, 16]],
  terrain: terrain({
    rivers: [[0, 18, 63, 19]],
    fords: [[7, 18, 9, 19], [30, 18, 33, 19], [53, 18, 55, 19]],
    thickets: [...FIREBREAK_RING, [0, 0, 20, 13], [44, 0, 63, 13], [58, 44, 63, 58]],
  }),
  patches: [
    ...spots([[25, 50], [24, 52], [24, 54], [24, 56], [25, 58], [27, 59], [29, 60], [31, 60]], 1500),
    ...spots([[3, 44], [2, 46], [3, 48], [5, 49]], 1000),
    ...spots([[36, 3], [37, 5], [37, 7], [37, 9], [36, 11], [34, 12]], 1500),
  ],
  vents: vents([[36, 56], [4, 54], [26, 4]]),
  starts: { 0: { cx: 30, cy: 52 }, 1: { cx: 30, cy: 6 } },
  workers: 5,
  minerals: 200,
};

/** Mission 3 (64 × 64): three river arms from north to south — the outer two with two fords each, the middle one wider
 * with a bridge and two fords; an island between each pair with a clearing holding a field and a vent; forest on both
 * banks north and south of the bases. */
export const DELTA_RIVERS: readonly CellRect[] = [[17, 0, 18, 63], [30, 0, 32, 63], [45, 0, 46, 63]];

export const DELTA_MAP: MatchMap = {
  id: 'delta',
  world: 'jungle',
  family: 'swarm',
  cells: 64,
  rocks: [[3, 8, 4, 9], [26, 6, 27, 7], [36, 50, 37, 51], [56, 8, 57, 9], [10, 52, 11, 53], [52, 54, 53, 55]],
  terrain: terrain({
    rivers: DELTA_RIVERS,
    fords: [[17, 14, 18, 16], [17, 46, 18, 48], [30, 8, 32, 9], [30, 54, 32, 55], [45, 14, 46, 16], [45, 46, 46, 48]],
    bridges: [{ rect: [30, 30, 32, 32], along: 'ew' }],
    thickets: [
      [0, 0, 16, 18], [0, 44, 16, 63],
      [19, 0, 29, 17], [19, 36, 29, 63],
      [33, 0, 44, 26], [33, 38, 44, 63],
      [47, 0, 63, 16], [47, 46, 63, 63],
    ],
  }),
  patches: [
    ...spots([[2, 25], [1, 27], [1, 29], [1, 31], [1, 33], [2, 35], [4, 36], [6, 37]], 1500),
    ...spots([[22, 29], [23, 31], [25, 32], [26, 30]], 1000),
    ...spots([[36, 30], [37, 33], [40, 33], [41, 30]], 1000),
    ...spots([[60, 26], [61, 28], [61, 30], [61, 32], [61, 34], [60, 36], [58, 37]], 1500),
  ],
  vents: vents([[11, 25], [11, 36], [24, 21], [38, 28], [50, 22], [50, 39]]),
  starts: { 0: { cx: 6, cy: 30 }, 1: { cx: 54, cy: 31 } },
  workers: 5,
  minerals: 200,
};
