import type { Brood } from './cold';
import { heaps, spots, vents, type Spot } from './jungle-maps';
import type { MatchMap } from './match-map';
import { homeEast, homeWest, ventsEast, ventsWest } from './steppe-maps';
import { terrain } from './terrain-kit';

// World 4's maps (doc 270), II: thin ice (a lake from edge to edge), let them sleep (sixteen frozen nests) and the sun under
// the ice (the Stewards' green valley in the middle of the snow).

/** The lake of `thinice` in three parts; the gaps between them are the two causeways. */
export const LAKE = [[0, 30, 7, 49], [13, 30, 66, 49], [72, 30, 79, 49]] as const;

/** Mission 4 (80 × 80): south against north, the lake between them, two islands in it with a ramp on each side; the two
 * causeways carry tanks, the ice carries everybody else. */
export const THINICE_MAP: MatchMap = {
  id: 'thinice',
  world: 'winter',
  family: 'steward',
  cells: 80,
  degrees: -20,
  rocks: [
    [29, 38, 31, 39], [50, 39, 51, 41], [22, 56, 23, 57], [56, 22, 57, 23], [20, 20, 22, 21], [58, 58, 60, 59], [30, 24, 35, 24], [44, 55, 49, 55], [6, 24, 7, 25],
  ],
  terrain: terrain({
    plateaus: [{ rect: [26, 35, 35, 44], level: 1 }, { rect: [45, 36, 54, 45], level: 1 }],
    ramps: [[29, 35, 31, 35], [30, 44, 32, 44], [48, 36, 50, 36], [47, 45, 49, 45]],
    lakes: LAKE,
    thickets: [[0, 50, 9, 58], [22, 62, 30, 76], [52, 62, 62, 74], [69, 50, 79, 57], [0, 0, 16, 8], [22, 8, 30, 19], [50, 4, 58, 16], [70, 20, 79, 29], [26, 26, 29, 29], [50, 50, 56, 54]],
  }),
  patches: [
    ...spots(homeWest(38, 66), 1500),
    ...spots([[7, 64], [6, 66], [7, 68], [9, 69]], 1100),
    ...spots([[72, 62], [73, 64], [73, 66], [72, 68]], 1100),
    ...spots([[7, 13], [6, 15], [7, 17], [9, 18]], 1100),
    ...spots([[72, 11], [73, 13], [73, 15], [72, 17]], 1100),
    ...spots(homeEast(38, 9), 1500),
  ],
  vents: vents([...ventsWest(38, 66), [12, 62], ...ventsEast(38, 9), [66, 16]]),
  heaps: heaps([[28, 41], [48, 42], [16, 54], [64, 26]], 350),
  starts: { 0: { cx: 38, cy: 66 }, 1: { cx: 38, cy: 9 } },
  workers: 5,
  minerals: 300,
};

/** The nests of one half of `hatchery`; the other half's are these turned about the middle. */
const HALF: readonly Spot[] = [[14, 17], [22, 13], [31, 14], [38, 16], [13, 27], [21, 23], [29, 23], [18, 34]];
const OTHER_HALF = HALF.map(([x, y]): Spot => [70 - x, 70 - y]);
/** What sleeps in them, by turns. */
const KINDS: readonly Brood[] = ['pack', 'mixed', 'pack', 'brute'];

/** Mission 5 (72 × 72): south-west against north-east, eight nests on each side of the middle; the free ways run along the
 * north-western edge, along the south-eastern one and through the middle over a frozen pond. Turned about its middle. */
export const HATCHERY_MAP: MatchMap = {
  id: 'hatchery',
  world: 'winter',
  family: 'swarm',
  cells: 72,
  degrees: -25,
  rocks: [[24, 44, 26, 45], [45, 26, 47, 27], [4, 38, 5, 39], [66, 32, 67, 33], [26, 30, 26, 34], [45, 37, 45, 41], [34, 6, 36, 7], [35, 64, 37, 65]],
  terrain: terrain({
    plateaus: [{ rect: [0, 44, 15, 50], level: 1 }, { rect: [56, 21, 71, 27], level: 1 }],
    ramps: [[9, 44, 11, 44], [9, 50, 11, 50], [60, 27, 62, 27], [60, 21, 62, 21]],
    lakes: [[30, 30, 41, 41]],
    thickets: [
      [0, 20, 6, 34], [65, 37, 71, 51], [0, 0, 14, 6], [57, 65, 71, 71], [20, 48, 30, 54], [41, 17, 51, 23], [44, 2, 52, 8], [19, 63, 27, 69],
    ],
  }),
  patches: [
    ...spots(homeWest(8, 60), 1500),
    ...spots([[29, 66], [31, 67], [33, 68]], 1100),
    ...spots([[42, 5], [40, 4], [38, 3]], 1100),
    ...spots(homeWest(8, 60).map(([x, y]): Spot => [71 - x, 71 - y]), 1500),
  ],
  vents: vents([...ventsWest(8, 60), ...ventsWest(8, 60).map(([x, y]): Spot => [70 - x, 70 - y])]),
  heaps: heaps([[20, 20], [51, 51], [16, 30], [55, 41]], 450),
  sleepers: [...HALF, ...OTHER_HALF].map(([cx, cy], i) => ({ cx, cy, brood: KINDS[i % KINDS.length] ?? 'pack' })),
  starts: { 0: { cx: 8, cy: 60 }, 1: { cx: 61, cy: 9 } },
  workers: 5,
  minerals: 300,
};

/** Mission 6 (96 × 96): the beacon in a green valley in the middle with open water in it, banks round it with four gaps; snow
 * and frozen lakes all about, ours in the south-west, a second start in the north-east. */
export const SUNWELL_MAP: MatchMap = {
  id: 'sunwell',
  world: 'winter',
  family: 'steward',
  cells: 96,
  degrees: -8,
  rocks: [
    [22, 68, 24, 69], [34, 78, 36, 79], [62, 84, 63, 85], [72, 46, 74, 47], [22, 22, 23, 24], [66, 14, 68, 15], [18, 64, 18, 70], [70, 54, 75, 54], [50, 18, 51, 19], [30, 46, 31, 47],
  ],
  terrain: terrain({
    plateaus: [
      { rect: [28, 27, 43, 35], level: 1 }, { rect: [54, 27, 67, 35], level: 1 }, { rect: [26, 56, 38, 66], level: 1 }, { rect: [57, 58, 70, 67], level: 1 },
    ],
    ramps: [[35, 35, 37, 35], [33, 27, 35, 27], [59, 35, 61, 35], [31, 56, 33, 56], [26, 60, 26, 62], [62, 58, 64, 58], [63, 67, 65, 67]],
    rivers: [[40, 57, 55, 58]],
    fords: [[46, 57, 49, 58]],
    lakes: [[4, 42, 22, 58], [56, 70, 82, 80], [72, 22, 92, 36], [34, 10, 48, 22]],
    thickets: [
      [0, 60, 10, 70], [26, 70, 44, 76], [0, 4, 18, 20], [52, 4, 64, 12], [80, 40, 95, 50], [78, 84, 95, 95], [22, 36, 28, 44], [72, 58, 80, 66], [46, 78, 54, 84],
    ],
  }),
  patches: [
    ...spots(homeWest(10, 80), 1500),
    ...spots([[9, 27], [8, 29], [9, 31], [11, 32]], 1200),
    ...spots([[40, 89], [42, 90], [44, 90], [46, 89]], 1200),
    ...spots([[88, 55], [89, 57], [88, 59], [86, 60]], 1200),
    ...spots([[22, 6], [24, 5], [26, 5], [28, 6]], 1200),
    ...spots(homeEast(46, 44), 1600),
    ...spots(homeEast(80, 10), 1500),
  ],
  vents: vents([...ventsWest(10, 80), [13, 35], [38, 84], ...ventsEast(46, 44), ...ventsEast(80, 10)]),
  heaps: heaps([[32, 61], [64, 62], [36, 31], [60, 31], [20, 32]], 400),
  starts: { 0: { cx: 10, cy: 80 }, 1: { cx: 46, cy: 44 } },
  ally: { cx: 80, cy: 10 },
  workers: 6,
  minerals: 350,
};
