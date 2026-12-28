import type { Family } from './families';
import type { Side } from './match-kinds';

// The wave-2 skirmish map (doc 123): 64 × 64 cells of desert, the commander south-west, the hive north-east, the same
// for both sides turned about the middle. A ridge across the middle leaves three gaps and the two edges open; each
// side has eight patches at home and a smaller field half-way up its edge; wave 4 adds three fuel vents a side (doc 133),
// two at home and one by the field; wave 8 adds five scrap heaps (doc 157).

/** The maps (docs 165, 174): the wave-2 desert map, the salt pan, and the campaign's landing zone, pass, vents and glass
 * desert. */
export type MapId = 'dunes' | 'saltpan' | 'landing' | 'pass' | 'vents' | 'flats';

/** Inclusive cell rectangle: x0, y0, x1, y1. */
export type CellRect = readonly [number, number, number, number];

/** Height and water (doc 184): raised plateaus and their ramps, canyons, rivers with fords, and bridges (doc 185).
 * Every rectangle is inclusive like the rocks. */
export interface Terrain {
  plateaus: readonly { rect: CellRect; level: 1 | 2 }[];
  ramps: readonly CellRect[];
  canyons: readonly CellRect[];
  rivers: readonly CellRect[];
  fords: readonly CellRect[];
  /** `along`: the way across ('ns': north–south). */
  bridges: readonly { rect: CellRect; along: 'ns' | 'ew' }[];
}

export interface PatchSpot {
  cx: number;
  cy: number;
  amount: number;
}

export interface MatchMap {
  id: MapId;
  /** The family that holds it (doc 165); a match made without one has the Swarm. */
  family?: Family;
  cells: number;
  rocks: readonly CellRect[];
  terrain?: Terrain;
  patches: readonly PatchSpot[];
  /** Fuel vents (top-left cell; 2 × 2). */
  vents: readonly { cx: number; cy: number }[];
  /** Scrap heaps (doc 157): old wrecks at the start, by their middle. */
  heaps?: readonly { x: number; y: number; amount: number }[];
  /** Each side's main building (top-left cell). */
  starts: Readonly<Record<Side, { cx: number; cy: number }>>;
  workers: number;
  minerals: number;
}

const N = 64;
const turn = ([x, y]: readonly [number, number]): [number, number] => [N - 1 - x, N - 1 - y];
const turnRect = ([x0, y0, x1, y1]: CellRect): CellRect => [N - 1 - x1, N - 1 - y1, N - 1 - x0, N - 1 - y0];

const HOME: readonly (readonly [number, number])[] = [[4, 46], [3, 48], [3, 50], [3, 52], [3, 54], [4, 56], [6, 57], [8, 58]];
const FIELD: readonly (readonly [number, number])[] = [[3, 36], [2, 38], [2, 40], [2, 42], [3, 44], [5, 45]];
const VENTS: readonly (readonly [number, number])[] = [[13, 56], [8, 46], [6, 38]];
const RIDGE: readonly CellRect[] = [[6, 30, 15, 33], [20, 30, 29, 33]];
const ROCKS: readonly CellRect[] = [[20, 45, 21, 47], [40, 48, 42, 49], [14, 40, 15, 40], [27, 52, 28, 53]];

const patches = (spots: readonly (readonly [number, number])[], amount: number): PatchSpot[] =>
  spots.flatMap((s) => {
    const [tx, ty] = turn(s);
    return [{ cx: s[0], cy: s[1], amount }, { cx: tx, cy: ty, amount }];
  });

export const SKIRMISH_MAP: MatchMap = {
  id: 'dunes',
  cells: N,
  rocks: [...RIDGE, ...ROCKS].flatMap((r) => [r, turnRect(r)]),
  patches: [...patches(HOME, 1500), ...patches(FIELD, 1000)],
  // a vent's top-left turned is the bottom-right of its turned square
  vents: VENTS.flatMap(([x, y]) => [{ cx: x, cy: y }, { cx: N - 2 - x, cy: N - 2 - y }]),
  // two heaps by the north-east start, three on the way between the bases (doc 157)
  heaps: [[47.5, 9.5], [51.5, 20.5], [45.5, 26.5], [27.5, 27.5], [36.5, 36.5]].map(([x = 0, y = 0]) => ({ x, y, amount: 400 })),
  starts: { 0: { cx: 8, cy: 51 }, 1: { cx: 53, cy: 10 } },
  workers: 5,
  minerals: 200,
};
