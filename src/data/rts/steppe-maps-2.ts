import { greenWith, heaps, spots, vents } from './jungle-maps';
import type { CellRect, MatchMap } from './match-map';
import { homeEast, homeWest, ventsEast, ventsWest } from './steppe-maps';
import { terrain } from './terrain-kit';

// World 3's maps (doc 263), II: the dead line (a railway bank across the whole map), common cause (one base, two enemies)
// and the horizon (96 × 96, the largest map).

/** The bank of `deadline` in three lengths; the gaps between them are the two underpasses. */
export const BANK: readonly CellRect[] = [[36, 0, 43, 18], [37, 23, 44, 52], [36, 57, 43, 79]];

/** Mission 4 (80 × 80): a railway bank from north to south, two gaps in it, ramps on both sides; grass along its foot, the
 * commander in the west, the beacon in the east. */
export const DEADLINE_MAP: MatchMap = {
  id: 'deadline',
  world: 'steppe',
  family: 'steward',
  cells: 80,
  rocks: [
    [24, 30, 26, 31], [54, 46, 56, 47], [12, 14, 13, 15], [66, 62, 67, 63], [18, 62, 20, 63], [60, 12, 62, 13], [28, 46, 28, 51], [51, 28, 51, 33],
  ],
  terrain: terrain({
    plateaus: BANK.map((rect) => ({ rect, level: 1 as const })),
    ramps: [[36, 8, 36, 10], [37, 40, 37, 42], [36, 70, 36, 72], [43, 5, 43, 7], [44, 32, 44, 34], [43, 66, 43, 68]],
    rail: [[39, 0, 41, 18], [39, 23, 41, 52], [39, 57, 41, 79]],
    thickets: [
      ...greenWith([22, 3, 33, 27], [31, 6, 33, 13]), ...greenWith([22, 54, 33, 77], [31, 68, 33, 74]), [27, 34, 33, 38],
      ...greenWith([47, 3, 58, 25], [47, 3, 48, 9]), ...greenWith([47, 52, 58, 76], [47, 64, 48, 70]), [48, 37, 53, 43],
      [0, 0, 16, 9], [64, 70, 79, 79],
    ],
  }),
  patches: [
    ...spots(homeWest(8, 38), 1500),
    ...spots([[8, 18], [7, 20], [8, 22], [10, 23]], 1100),
    ...spots([[8, 58], [7, 60], [8, 62], [10, 64]], 1100),
    ...spots([[70, 17], [71, 19], [70, 21], [68, 22]], 1100),
    ...spots(homeEast(68, 38), 1500),
  ],
  vents: vents([...ventsWest(8, 38), [14, 20], ...ventsEast(68, 38), [62, 20]]),
  starts: { 0: { cx: 8, cy: 38 }, 1: { cx: 68, cy: 38 } },
  workers: 5,
  minerals: 250,
};

/** Mission 5 (64 × 64): our base on a low bank in the south, the camp in the north-west, the beacon in the north-east, a river
 * with three fords before both, grass on both ways to us and a field between them. */
export const CAUSE_MAP: MatchMap = {
  id: 'cause',
  world: 'steppe',
  family: 'warpack',
  cells: 64,
  rocks: [[30, 28, 32, 29], [12, 44, 14, 45], [50, 46, 51, 47], [30, 12, 31, 13], [6, 34, 6, 39], [57, 34, 57, 39], [28, 5, 28, 8]],
  terrain: terrain({
    plateaus: [{ rect: [20, 44, 45, 63], level: 1 }],
    ramps: [[24, 44, 26, 44], [38, 44, 40, 44], [45, 53, 45, 55]],
    rivers: [[0, 22, 63, 23]],
    fords: [[8, 22, 11, 23], [30, 22, 33, 23], [53, 22, 56, 23]],
    thickets: [[8, 27, 22, 40], [41, 27, 55, 40], [0, 46, 10, 58], [53, 50, 63, 63], [22, 14, 41, 20]],
  }),
  patches: [
    ...spots([[25, 47], [24, 49], [24, 51], [24, 53], [24, 55], [25, 57], [27, 58], [29, 59]], 1600),
    ...spots([[28, 34], [30, 35], [32, 35], [34, 34]], 1400),
    ...spots([[14, 50], [13, 52], [14, 54], [16, 55]], 1000),
    ...spots(homeWest(9, 9), 1300),
    ...spots(homeEast(52, 9), 1300),
  ],
  vents: vents([[35, 57], [30, 47], ...ventsWest(9, 9), ...ventsEast(52, 9)]),
  heaps: heaps([[18, 18], [22, 9], [36, 25]], 300),
  starts: { 0: { cx: 30, cy: 51 }, 1: { cx: 9, cy: 9 } },
  ally: { cx: 52, cy: 9 },
  workers: 6,
  minerals: 400,
};

/** Mission 6 (96 × 96): three wide regions: ours in the south-west, the camp's behind a river in the north-west, the beacon's
 * behind two gullies in the east; a bank in the middle that sees far, five more fields. */
export const HORIZON_MAP: MatchMap = {
  id: 'horizon',
  world: 'steppe',
  family: 'warpack',
  cells: 96,
  rocks: [
    [24, 70, 26, 71], [30, 86, 31, 87], [14, 52, 16, 53], [36, 30, 38, 31], [66, 38, 67, 39], [74, 70, 76, 71], [68, 8, 69, 9], [28, 14, 29, 15],
    [36, 74, 36, 82], [66, 54, 71, 54], [24, 24, 24, 30], [84, 24, 85, 25],
  ],
  terrain: terrain({
    plateaus: [{ rect: [36, 50, 49, 62], level: 1 }, { rect: [62, 14, 75, 26], level: 1 }],
    ramps: [[41, 62, 43, 62], [36, 54, 36, 56], [49, 56, 49, 58], [66, 26, 68, 26], [75, 18, 75, 20]],
    rivers: [[0, 42, 45, 43]],
    fords: [[8, 42, 11, 43], [27, 42, 30, 43], [40, 42, 43, 43]],
    canyons: [[54, 0, 57, 33], [57, 60, 60, 95]],
    bridges: [{ rect: [54, 15, 57, 17], along: 'ew' }, { rect: [57, 70, 60, 72], along: 'ew' }, { rect: [57, 86, 60, 88], along: 'ew' }],
    thickets: [
      [0, 56, 12, 68], [24, 48, 34, 66], [38, 66, 55, 84], [0, 28, 20, 39], ...greenWith([30, 4, 50, 26], [38, 4, 42, 26]),
      ...greenWith([46, 36, 74, 49], [56, 36, 60, 49]), [63, 76, 82, 92], [76, 58, 92, 66], [78, 0, 95, 12], [26, 32, 38, 40],
    ],
  }),
  patches: [
    ...spots(homeWest(10, 80), 1500),
    ...spots([[16, 58], [15, 60], [16, 62], [18, 63]], 1200),
    ...spots([[46, 90], [48, 91], [50, 91], [52, 90]], 1200),
    ...spots([[42, 54], [43, 56], [42, 58]], 1200),
    ...spots([[66, 18], [67, 20], [69, 21]], 1200),
    ...spots([[90, 76], [91, 78], [90, 80], [88, 81]], 1200),
    ...spots(homeWest(12, 12), 1500),
    ...spots(homeEast(82, 42), 1500),
  ],
  vents: vents([...ventsWest(10, 80), [20, 58], [44, 88], ...ventsWest(12, 12), ...ventsEast(82, 42), [86, 76]]),
  heaps: heaps([[24, 20], [20, 8], [44, 46], [62, 34], [32, 46]], 400),
  starts: { 0: { cx: 10, cy: 80 }, 1: { cx: 12, cy: 12 } },
  ally: { cx: 82, cy: 42 },
  workers: 6,
  minerals: 350,
};
