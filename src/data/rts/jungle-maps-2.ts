import type { MatchMap } from './match-map';
import { greenWith, heaps, spots, vents } from './jungle-maps';
import { terrain } from './terrain-kit';

// World 2's maps (doc 225), II: the hollow (the Swarm's heartland in a low hollow under two ridges), stilt town (the
// Warpacks by the lake, scrap from the Fleet's wrecks in the green) and the heart (a plateau in the jungle's middle,
// two rivers, the Warpacks' camp behind the east one).

/** Mission 4: the commander's plateau in the south-west; the hive in a hollow in the north-east, under a west ridge and
 * a south ridge, each with a ramp up from outside and one down into the hollow; a canyon west of the ridges with a
 * bridge. */
export const HOLLOW_MAP: MatchMap = {
  id: 'hollow',
  world: 'jungle',
  family: 'swarm',
  cells: 64,
  rocks: [[3, 8, 4, 9], [56, 58, 57, 59], [34, 58, 35, 59], [8, 20, 9, 21], [60, 40, 61, 41]],
  terrain: terrain({
    plateaus: [{ rect: [0, 40, 22, 63], level: 1 }, { rect: [30, 0, 37, 31], level: 1 }, { rect: [30, 24, 63, 31], level: 1 }],
    ramps: [[8, 40, 10, 40], [22, 48, 22, 50], [30, 14, 30, 16], [37, 10, 37, 12], [44, 31, 46, 31], [50, 24, 52, 24]],
    canyons: [[24, 0, 26, 38]],
    bridges: [{ rect: [24, 18, 26, 20], along: 'ew' }],
    thickets: [
      [38, 0, 45, 23], [46, 0, 63, 2], [46, 21, 63, 23],
      [0, 0, 8, 24], [11, 0, 23, 28],
      [32, 36, 45, 52], [50, 36, 63, 47], [48, 55, 63, 63],
    ],
  }),
  patches: [
    ...spots([[4, 46], [3, 48], [3, 50], [3, 52], [3, 54], [4, 56], [6, 57], [8, 58]], 1500),
    ...spots([[14, 34], [15, 36], [17, 37], [18, 35]], 1000),
    ...spots([[38, 57], [39, 59], [41, 60], [42, 58]], 1000),
    ...spots([[58, 6], [59, 8], [59, 10], [59, 12], [58, 14], [56, 15]], 1500),
  ],
  vents: vents([[13, 56], [16, 44], [5, 30], [54, 50], [47, 4], [48, 16]]),
  starts: { 0: { cx: 8, cy: 51 }, 1: { cx: 52, cy: 10 } },
  workers: 5,
  minerals: 200,
};

/** Mission 5: a wide river down the middle with a bridge and two fords; belts of green on both sides of it with
 * clearings for the trail to the bridge, the half-way fields and four crashed Fleet wrecks (scrap heaps); the Warpacks'
 * camp in the east on the shore of a lake. */
export const STILTS_MAP: MatchMap = {
  id: 'stilts',
  world: 'jungle',
  family: 'warpack',
  cells: 64,
  rocks: [[3, 8, 4, 9], [56, 8, 57, 9], [10, 52, 11, 53], [26, 58, 27, 59], [44, 4, 45, 5], [60, 42, 61, 43]],
  terrain: terrain({
    rivers: [[30, 0, 33, 63], [50, 46, 63, 63]],
    fords: [[30, 8, 33, 10], [30, 52, 33, 54]],
    bridges: [{ rect: [30, 30, 33, 32], along: 'ew' }],
    thickets: [
      [0, 0, 14, 17], [0, 44, 14, 63],
      ...greenWith([16, 0, 28, 63], [16, 27, 28, 35], [18, 12, 23, 17], [22, 46, 27, 51]),
      ...greenWith([35, 0, 48, 63], [35, 27, 48, 35], [40, 16, 45, 21], [38, 48, 43, 53]),
      [49, 0, 63, 16],
    ],
  }),
  patches: [
    ...spots([[2, 25], [1, 27], [1, 29], [1, 31], [1, 33], [2, 35], [4, 36], [6, 37]], 1500),
    ...spots([[20, 29], [21, 32], [24, 33], [25, 30]], 1000),
    ...spots([[38, 29], [39, 32], [42, 33], [43, 30]], 1000),
    ...spots([[60, 24], [61, 26], [61, 28], [61, 30], [61, 32], [60, 34], [58, 35]], 1500),
  ],
  vents: vents([[11, 25], [11, 36], [50, 22], [50, 38]]),
  heaps: heaps([[20.5, 14.5], [24.5, 48.5], [42.5, 18.5], [40.5, 50.5]], 400),
  starts: { 0: { cx: 6, cy: 30 }, 1: { cx: 54, cy: 30 } },
  workers: 5,
  minerals: 200,
};

/** Mission 6: the jungle's heart — a plateau in the middle with a ramp from the south and one to the north-east, two
 * rivers from north to south, green over most of the low ground; the commander in the south between the rivers, the
 * Warpacks' camp in a clearing in the north-east behind the east river. */
export const HEART_MAP: MatchMap = {
  id: 'heart',
  world: 'jungle',
  family: 'warpack',
  cells: 64,
  rocks: [[5, 8, 6, 9], [26, 8, 27, 9], [38, 14, 39, 15], [58, 52, 59, 53], [18, 40, 19, 41], [2, 55, 3, 56]],
  terrain: terrain({
    plateaus: [{ rect: [22, 22, 41, 38], level: 1 }],
    ramps: [[30, 38, 32, 38], [41, 24, 41, 26]],
    rivers: [[14, 0, 15, 63], [47, 0, 49, 63]],
    fords: [[14, 12, 15, 13], [14, 48, 15, 49], [47, 10, 49, 12], [47, 46, 49, 48]],
    bridges: [{ rect: [47, 28, 49, 30], along: 'ew' }],
    thickets: [
      ...greenWith([0, 0, 13, 63], [1, 20, 11, 29]),
      [16, 0, 46, 20], [16, 22, 21, 50], [23, 23, 27, 37], [36, 33, 40, 37],
      [16, 51, 20, 63], [42, 40, 46, 63],
      ...greenWith([50, 22, 63, 63], [52, 36, 62, 44]),
    ],
  }),
  patches: [
    ...spots([[24, 52], [23, 54], [23, 56], [24, 58], [26, 59], [28, 60], [30, 60], [32, 60]], 1500),
    ...spots([[29, 28], [30, 30], [33, 31], [34, 29]], 1000),
    ...spots([[3, 22], [4, 25], [7, 26], [8, 23]], 1000),
    ...spots([[54, 38], [55, 41], [58, 42], [59, 39]], 1000),
    ...spots([[60, 5], [61, 7], [61, 9], [61, 11], [60, 13], [58, 14]], 1500),
  ],
  vents: vents([[36, 57], [38, 46], [31, 33], [51, 4], [52, 18]]),
  starts: { 0: { cx: 30, cy: 54 }, 1: { cx: 54, cy: 10 } },
  workers: 5,
  minerals: 200,
};
