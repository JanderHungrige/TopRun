import type { Brood } from './cold';
import type { Family } from './families';
import type { Side } from './match-kinds';
import { turnedTerrain } from './terrain-kit';

// The wave-2 skirmish map (doc 123): 64 × 64 cells of desert, the commander south-west, the hive north-east, the same
// for both sides turned about the middle. Each side has eight patches at home and a smaller field half-way up its edge;
// wave 4 adds three fuel vents a side (doc 133), two at home and one by the field; wave 8 adds five scrap heaps (doc 157).
// Wave 13 (doc 187) raises each home onto a plateau whose one ramp leads north to the field, turns the old ridge into a
// canyon on each side with a bridge across it, and sets a mesa in the middle, climbed by a ramp from each side; the two
// edges stay open.

/** The maps (docs 165, 174, 187, 225): the wave-2 desert map, the salt pan, the campaign's landing zone, pass, vents and
 * glass desert, the mesas, the jungle's six, the steppe's six (doc 263) and the winter's seven (doc 270). */
export type MapId =
  | 'dunes' | 'saltpan' | 'landing' | 'pass' | 'vents' | 'flats' | 'mesas'
  | 'canopy' | 'firebreak' | 'delta' | 'hollow' | 'stilts' | 'heart'
  | 'longgrass' | 'cutoff' | 'granary' | 'deadline' | 'cause' | 'horizon'
  | 'snowfall' | 'firelight' | 'boiler' | 'thinice' | 'hatchery' | 'sunwell' | 'laststove';

/** The world a map lies in: what it is drawn with (doc 224). */
export type World = 'desert' | 'jungle' | 'steppe' | 'winter';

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
  /** The jungle's green (doc 223): open cells under thick undergrowth. */
  thickets?: readonly CellRect[];
  /** Frozen lakes (doc 268): walked on, and broken by what is heavy. */
  lakes?: readonly CellRect[];
  /** A railway's bed along the top of a bank (doc 266): looks only. */
  rail?: readonly CellRect[];
  /** The seed of the map's wandering outlines (doc 240); without one they stay the rectangles. */
  wild?: number;
}

export interface PatchSpot {
  cx: number;
  cy: number;
  amount: number;
}

export interface MatchMap {
  id: MapId;
  /** The desert when absent. */
  world?: World;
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
  /** Where a second enemy family's main building stands, on maps that take two (doc 261). */
  ally?: { cx: number; cy: number };
  workers: number;
  minerals: number;
  /** The winter's air at the start, in degrees (doc 267). */
  degrees?: number;
  /** The Swarm's frozen nests (doc 269), by their top-left cell. */
  sleepers?: readonly { cx: number; cy: number; brood: Brood }[];
}

const N = 64;
const turn = ([x, y]: readonly [number, number]): [number, number] => [N - 1 - x, N - 1 - y];
const turnRect = ([x0, y0, x1, y1]: CellRect): CellRect => [N - 1 - x1, N - 1 - y1, N - 1 - x0, N - 1 - y0];

const HOME: readonly (readonly [number, number])[] = [[4, 46], [3, 48], [3, 50], [3, 52], [3, 54], [4, 56], [6, 57], [8, 58]];
const FIELD: readonly (readonly [number, number])[] = [[3, 33], [2, 35], [2, 37], [2, 39], [3, 41], [5, 42]];
const VENTS: readonly (readonly [number, number])[] = [[13, 56], [8, 46], [6, 37]];
const ROCKS: readonly CellRect[] = [[26, 45, 27, 47], [40, 48, 42, 49], [14, 39, 15, 39], [28, 52, 29, 53]];
/** One side's half of the terrain (doc 187): the home plateau and its ramp, the canyon and its bridge, and the middle
 * mesa with this side's ramp up. */
const DUNES_TERRAIN = turnedTerrain(N, {
  plateaus: [{ rect: [0, 43, 24, 63], level: 1 }, { rect: [28, 27, 35, 36], level: 1 }],
  ramps: [[10, 43, 12, 43], [29, 36, 31, 36]],
  canyons: [[6, 30, 27, 33]],
  bridges: [{ rect: [16, 30, 18, 33], along: 'ns' }],
});

const patches = (spots: readonly (readonly [number, number])[], amount: number): PatchSpot[] =>
  spots.flatMap((s) => {
    const [tx, ty] = turn(s);
    return [{ cx: s[0], cy: s[1], amount }, { cx: tx, cy: ty, amount }];
  });

export const SKIRMISH_MAP: MatchMap = {
  id: 'dunes',
  cells: N,
  rocks: ROCKS.flatMap((r) => [r, turnRect(r)]),
  terrain: DUNES_TERRAIN,
  patches: [...patches(HOME, 1500), ...patches(FIELD, 1000)],
  // a vent's top-left turned is the bottom-right of its turned square
  vents: VENTS.flatMap(([x, y]) => [{ cx: x, cy: y }, { cx: N - 2 - x, cy: N - 2 - y }]),
  // two heaps by the north-east start, three on the way between the bases (doc 157)
  heaps: [[47.5, 9.5], [49.5, 22.5], [45.5, 26.5], [27.5, 27.5], [36.5, 36.5]].map(([x = 0, y = 0]) => ({ x, y, amount: 400 })),
  starts: { 0: { cx: 8, cy: 51 }, 1: { cx: 53, cy: 10 } },
  workers: 5,
  minerals: 200,
};
