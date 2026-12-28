import type { CellRect, MatchMap, PatchSpot } from './match-map';

// World 1's own maps (doc 174), drawn for their mission's lesson and not mirrored: the landing zone (the tutorial), the
// pass (the defence), the vents (fuel) and the glass desert (first contact with the Stewards). Starts are the main
// building's top-left cell (3 × 3); the commander's workers stand west of the HQ, the enemy's east of its main.

type Spot = readonly [number, number];

const spots = (xs: readonly Spot[], amount: number): PatchSpot[] => xs.map(([cx, cy]) => ({ cx, cy, amount }));
const vents = (xs: readonly Spot[]): { cx: number; cy: number }[] => xs.map(([cx, cy]) => ({ cx, cy }));
const heaps = (xs: readonly Spot[], amount: number): { x: number; y: number; amount: number }[] =>
  xs.map(([x, y]) => ({ x, y, amount }));

/** Mission 1: small and open, the scavenger camp a short march away. */
export const LANDING_MAP: MatchMap = {
  id: 'landing',
  family: 'warpack',
  cells: 48,
  rocks: [[14, 30, 16, 31], [20, 37, 21, 39], [28, 14, 30, 15], [30, 24, 31, 26], [12, 18, 13, 20], [36, 30, 38, 31], [6, 26, 8, 26]],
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

/** Mission 2: a ridge right across the map; every wave comes through the west gap (x 9–12) or the middle one (29–34). */
export const PASS_RIDGE: readonly CellRect[] = [[0, 32, 8, 34], [13, 32, 28, 34], [35, 32, 63, 34]];

export const PASS_MAP: MatchMap = {
  id: 'pass',
  family: 'warpack',
  cells: 64,
  rocks: [...PASS_RIDGE, [18, 31, 22, 31], [40, 35, 46, 35], [14, 44, 15, 46], [46, 44, 47, 45], [20, 14, 22, 15], [42, 18, 43, 20]],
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

/** Mission 3: two vents at home, two out in the field, broken rock lines between the bases. */
export const VENTS_MAP: MatchMap = {
  id: 'vents',
  family: 'warpack',
  cells: 64,
  rocks: [
    [20, 8, 21, 16], [20, 22, 21, 26], [20, 36, 21, 40], [20, 46, 21, 54], [40, 10, 41, 18], [40, 24, 41, 27],
    [40, 35, 41, 38], [40, 44, 41, 52], [28, 4, 34, 5], [28, 58, 34, 59],
  ],
  patches: [
    ...spots([[2, 25], [1, 27], [1, 29], [1, 31], [1, 33], [2, 35], [4, 36], [6, 37]], 1500),
    ...spots([[28, 30], [29, 32], [31, 33], [33, 32], [34, 30]], 1000),
    ...spots([[60, 26], [61, 28], [61, 30], [61, 32], [61, 34], [60, 36], [58, 37]], 1500),
  ],
  vents: vents([[11, 25], [11, 36], [30, 20], [31, 42], [50, 25]]),
  heaps: heaps([[30.5, 12.5], [33.5, 50.5], [47.5, 30.5]], 400),
  starts: { 0: { cx: 6, cy: 30 }, 1: { cx: 54, cy: 31 } },
  workers: 5,
  minerals: 200,
};

/** Mission 5: the salt crust, rock banks on the diagonal, a contested field with a vent in the middle. */
export const FLATS_MAP: MatchMap = {
  id: 'flats',
  family: 'steward',
  cells: 64,
  rocks: [
    [16, 22, 18, 23], [22, 18, 23, 20], [36, 40, 38, 41], [42, 36, 43, 38], [26, 44, 28, 45], [44, 20, 45, 22],
    [10, 34, 11, 36], [52, 26, 53, 28],
  ],
  patches: [
    ...spots([[3, 4], [2, 6], [2, 8], [2, 10], [2, 12], [3, 14], [5, 15], [7, 16]], 1500),
    ...spots([[30, 28], [31, 30], [33, 31], [35, 30], [34, 28]], 1000),
    ...spots([[59, 47], [60, 49], [60, 51], [60, 53], [60, 55], [59, 57], [57, 58]], 1500),
  ],
  vents: vents([[13, 4], [4, 19], [28, 33], [49, 58], [58, 42]]),
  heaps: heaps([[24.5, 25.5], [39.5, 37.5]], 400),
  starts: { 0: { cx: 7, cy: 8 }, 1: { cx: 53, cy: 51 } },
  workers: 5,
  minerals: 200,
};
