import type { CellRect, MatchMap, PatchSpot } from './match-map';
import { terrain } from './terrain-kit';

// World 1's own maps (doc 174), drawn for their mission's lesson and not mirrored: the landing zone (the tutorial), the
// pass (the defence), the vents (fuel) and the glass desert (first contact with the Stewards). Starts are the main
// building's top-left cell (3 × 3); the commander's workers stand west of the HQ, the enemy's east of its main. Wave 13
// (doc 187) gives each its height terrain.

type Spot = readonly [number, number];

const spots = (xs: readonly Spot[], amount: number): PatchSpot[] => xs.map(([cx, cy]) => ({ cx, cy, amount }));
const vents = (xs: readonly Spot[]): { cx: number; cy: number }[] => xs.map(([cx, cy]) => ({ cx, cy }));
const heaps = (xs: readonly Spot[], amount: number): { x: number; y: number; amount: number }[] =>
  xs.map(([x, y]) => ({ x, y, amount }));

/** Mission 1: small and open, the scavenger camp a short march away; a low mesa in the middle with a ramp from the
 * west and one from the east holds the middle field. */
export const LANDING_MAP: MatchMap = {
  id: 'landing',
  family: 'warpack',
  cells: 48,
  rocks: [[14, 30, 16, 31], [20, 37, 21, 39], [28, 14, 30, 15], [30, 24, 31, 26], [12, 18, 13, 20], [36, 30, 38, 31], [6, 26, 8, 26]],
  terrain: terrain({ plateaus: [{ rect: [19, 17, 28, 28], level: 1 }], ramps: [[19, 22, 19, 24], [28, 19, 28, 21]] }),
  patches: [
    ...spots([[3, 33], [2, 35], [2, 37], [2, 39], [3, 41], [5, 42], [7, 43], [9, 44]], 1500),
    ...spots([[22, 22], [23, 24], [25, 25], [24, 20]], 800),
    ...spots([[43, 4], [44, 6], [44, 8], [44, 10], [43, 12], [41, 13]], 1200),
  ],
  vents: vents([[13, 42], [33, 3]]),
  heaps: heaps([[33.5, 15.5], [26.5, 31.5]], 300),
  starts: { 0: { cx: 7, cy: 37 }, 1: { cx: 37, cy: 8 } },
  workers: 5,
  minerals: 300,
};

/** Mission 2: a canyon right across the map; every wave comes through the west gap (x 9–12) or over the bridge in the
 * middle (x 30–32), which the commander's pioneers can blow (doc 185). Both bases sit on plateaus, each with a ramp
 * toward the pass; the commander's has a second one east to the outer field. */
export const PASS_CANYON: readonly CellRect[] = [[0, 32, 8, 34], [13, 32, 63, 34]];

export const PASS_MAP: MatchMap = {
  id: 'pass',
  family: 'warpack',
  cells: 64,
  rocks: [[18, 31, 22, 31], [40, 35, 46, 35], [6, 42, 7, 44], [46, 44, 47, 45], [7, 17, 9, 18], [42, 18, 43, 20]],
  terrain: terrain({
    plateaus: [{ rect: [12, 44, 40, 63], level: 1 }, { rect: [12, 0, 40, 18], level: 1 }],
    ramps: [[29, 44, 31, 44], [40, 53, 40, 55], [29, 18, 31, 18]],
    canyons: PASS_CANYON,
    bridges: [{ rect: [30, 32, 32, 34], along: 'ns' }],
  }),
  patches: [
    ...spots([[25, 49], [24, 51], [24, 53], [24, 55], [25, 57], [27, 58], [29, 59], [31, 59]], 1500),
    ...spots([[42, 52], [43, 54], [44, 56], [42, 57]], 1000),
    ...spots([[36, 3], [37, 5], [37, 7], [37, 9], [36, 11], [34, 12]], 1500),
  ],
  vents: vents([[36, 56], [26, 4]]),
  heaps: heaps([[31.5, 24.5], [10.5, 40.5]], 300),
  starts: { 0: { cx: 30, cy: 53 }, 1: { cx: 30, cy: 6 } },
  workers: 5,
  minerals: 200,
};

/** Mission 3: two vents at home, two out in the field. A canyon runs north–south on each side of the middle, open in
 * its middle third and bridged near each end; both bases sit on plateaus, and the middle field on a mesa with a ramp
 * from each side. */
export const VENTS_MAP: MatchMap = {
  id: 'vents',
  family: 'warpack',
  cells: 64,
  rocks: [[28, 4, 34, 5], [28, 58, 34, 59]],
  terrain: terrain({
    plateaus: [{ rect: [0, 16, 15, 46], level: 1 }, { rect: [48, 16, 63, 46], level: 1 }, { rect: [26, 26, 37, 37], level: 1 }],
    ramps: [[15, 40, 15, 42], [48, 21, 48, 23], [26, 31, 26, 32], [37, 31, 37, 32]],
    canyons: [[19, 0, 21, 26], [19, 36, 21, 63], [42, 0, 44, 26], [42, 36, 44, 63]],
    bridges: [
      { rect: [19, 10, 21, 12], along: 'ew' }, { rect: [19, 50, 21, 52], along: 'ew' },
      { rect: [42, 10, 44, 12], along: 'ew' }, { rect: [42, 50, 44, 52], along: 'ew' },
    ],
  }),
  patches: [
    ...spots([[2, 25], [1, 27], [1, 29], [1, 31], [1, 33], [2, 35], [4, 36], [6, 37]], 1500),
    ...spots([[28, 30], [29, 32], [31, 33], [33, 32], [34, 30]], 1000),
    ...spots([[60, 26], [61, 28], [61, 30], [61, 32], [61, 34], [60, 36], [58, 37]], 1500),
  ],
  vents: vents([[11, 25], [11, 36], [30, 20], [31, 42], [50, 25]]),
  heaps: heaps([[30.5, 12.5], [33.5, 50.5], [45.5, 29.5]], 400),
  starts: { 0: { cx: 6, cy: 30 }, 1: { cx: 54, cy: 31 } },
  workers: 5,
  minerals: 200,
};

/** Mission 5: the salt crust, rocks on the diagonal, a contested field with a vent in the middle on a wide plateau
 * with a ramp on each side. Both bases sit on plateaus; two stepped mesas in the empty corners rise two levels. */
export const FLATS_MAP: MatchMap = {
  id: 'flats',
  family: 'steward',
  cells: 64,
  rocks: [
    [17, 28, 19, 29], [22, 18, 23, 20], [36, 44, 38, 45], [42, 36, 43, 38], [26, 44, 28, 45], [44, 20, 45, 22],
    [10, 34, 11, 36], [52, 26, 53, 28],
  ],
  terrain: terrain({
    plateaus: [
      { rect: [0, 0, 20, 25], level: 1 }, { rect: [43, 39, 63, 63], level: 1 }, { rect: [24, 22, 39, 41], level: 1 },
      { rect: [48, 3, 60, 15], level: 1 }, { rect: [52, 6, 57, 12], level: 2 },
      { rect: [3, 48, 15, 60], level: 1 }, { rect: [6, 51, 11, 57], level: 2 },
    ],
    ramps: [
      [20, 12, 20, 14], [43, 49, 43, 51], [30, 22, 32, 22], [31, 41, 33, 41], [24, 30, 24, 32], [39, 31, 39, 33],
      [48, 8, 48, 10], [54, 12, 55, 12], [15, 53, 15, 55], [8, 51, 9, 51],
    ],
  }),
  patches: [
    ...spots([[3, 4], [2, 6], [2, 8], [2, 10], [2, 12], [3, 14], [5, 15], [7, 16]], 1500),
    ...spots([[30, 28], [31, 30], [33, 31], [35, 30], [34, 28]], 1000),
    ...spots([[59, 47], [60, 49], [60, 51], [60, 53], [60, 55], [59, 57], [57, 58]], 1500),
  ],
  vents: vents([[13, 4], [4, 19], [28, 33], [49, 58], [58, 42]]),
  heaps: heaps([[22.5, 26.5], [41.5, 37.5]], 400),
  starts: { 0: { cx: 7, cy: 8 }, 1: { cx: 53, cy: 51 } },
  workers: 5,
  minerals: 200,
};
