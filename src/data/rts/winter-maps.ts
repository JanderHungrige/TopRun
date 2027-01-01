import { heaps, spots, vents } from './jungle-maps';
import type { MatchMap } from './match-map';
import { homeEast, homeWest, ventsEast, ventsWest } from './steppe-maps';
import { terrain } from './terrain-kit';

// World 4's maps (doc 270), I: first snow (a frozen pond in the middle), from fire to fire (one long road) and the boiler
// house (our bank in the middle, its fuel outside). Starts are the main building's top-left cell (3 × 3). A blocked strip
// one cell wide is a row of old spruces. Everything that matters is reached without the ice.

/** Mission 1 (64 × 64): open snow with spruce woods; the pond is the short way, two old shelters stand on the long one. */
export const SNOWFALL_MAP: MatchMap = {
  id: 'snowfall',
  world: 'winter',
  family: 'warpack',
  cells: 64,
  degrees: -12,
  rocks: [[17, 25, 18, 26], [46, 38, 47, 39], [28, 9, 30, 10], [31, 51, 32, 52], [12, 33, 12, 38], [44, 46, 49, 46], [50, 26, 51, 27]],
  terrain: terrain({
    plateaus: [{ rect: [0, 41, 23, 63], level: 1 }],
    ramps: [[23, 50, 23, 52], [13, 41, 15, 41]],
    lakes: [[24, 21, 41, 38]],
    thickets: [[0, 18, 10, 31], [26, 54, 41, 63], [30, 0, 43, 6], [53, 22, 63, 35], [20, 12, 26, 17], [38, 42, 43, 50]],
  }),
  patches: [
    ...spots(homeWest(8, 50), 1500),
    ...spots([[6, 9], [5, 11], [6, 13], [8, 14]], 900),
    ...spots([[57, 48], [58, 50], [57, 52], [55, 53]], 900),
    ...spots(homeEast(52, 10), 1300),
  ],
  vents: vents([...ventsWest(8, 50), ...ventsEast(52, 10)]),
  heaps: heaps([[20, 22], [44, 41], [34, 13]], 300),
  starts: { 0: { cx: 8, cy: 50 }, 1: { cx: 52, cy: 10 } },
  workers: 5,
  minerals: 300,
};

/** Where the cut-off post of mission 2 stands (doc 271): the road's far end. */
export const LAST_LAMP_AT = [66, 38] as const;

/** Mission 2 (80 × 80): one long road from west to east with three hollows out of the wind beside it, each under a bank
 * and ringed with spruces; the camp north-east of its end, a second start south-east, a frozen lake north and south. */
export const FIRELIGHT_MAP: MatchMap = {
  id: 'firelight',
  world: 'winter',
  family: 'warpack',
  cells: 80,
  degrees: -22,
  rocks: [
    [18, 46, 19, 47], [36, 34, 38, 35], [52, 44, 54, 45], [40, 21, 41, 23], [56, 54, 57, 55], [20, 20, 20, 26], [30, 48, 30, 53], [60, 46, 60, 51], [10, 54, 12, 55],
  ],
  terrain: terrain({
    plateaus: [{ rect: [21, 27, 33, 34], level: 1 }, { rect: [38, 46, 50, 54], level: 1 }, { rect: [52, 25, 62, 32], level: 1 }],
    ramps: [[26, 34, 28, 34], [43, 46, 45, 46], [56, 32, 58, 32]],
    lakes: [[32, 5, 52, 18], [30, 60, 50, 74]],
    thickets: [
      [20, 36, 24, 38], [30, 36, 34, 38], [36, 41, 40, 44], [48, 41, 52, 43], [51, 34, 54, 37], [60, 34, 63, 36],
      [0, 8, 16, 22], [0, 56, 14, 66], [22, 54, 29, 71], [54, 2, 60, 20], [54, 58, 59, 76], [66, 46, 79, 54],
    ],
  }),
  patches: [
    ...spots(homeWest(8, 38), 1500),
    ...spots([[22, 8], [21, 10], [22, 12], [24, 13]], 1000),
    ...spots([[18, 70], [20, 71], [22, 75], [24, 76]], 1000),
    ...spots([[74, 33], [75, 35], [75, 37], [74, 39]], 1200),
    ...spots(homeEast(66, 10), 1500),
    ...spots(homeEast(66, 64), 1300),
  ],
  vents: vents([...ventsWest(8, 38), [70, 31], ...ventsEast(66, 10), ...ventsEast(66, 64)]),
  heaps: heaps([[28, 37], [45, 42], [57, 36], [46, 24]], 300),
  starts: { 0: { cx: 8, cy: 38 }, 1: { cx: 66, cy: 10 } },
  ally: { cx: 66, cy: 64 },
  workers: 5,
  minerals: 300,
};

/** Mission 3 (64 × 64): our boiler house on a bank in the middle with three ramps, the crystals inside, the fuel outside; the
 * east ramp looks over a frozen reservoir, the hive lies in the north. */
export const BOILER_MAP: MatchMap = {
  id: 'boiler',
  world: 'winter',
  family: 'swarm',
  cells: 64,
  degrees: -18,
  rocks: [[14, 44, 15, 45], [22, 18, 24, 19], [44, 14, 45, 16], [38, 54, 40, 55], [10, 22, 10, 27], [50, 58, 55, 58], [56, 24, 58, 25]],
  terrain: terrain({
    plateaus: [{ rect: [19, 28, 45, 49], level: 1 }],
    ramps: [[31, 28, 33, 28], [19, 37, 19, 39], [45, 38, 45, 40]],
    lakes: [[48, 30, 63, 53]],
    thickets: [[0, 28, 8, 42], [12, 6, 22, 15], [46, 0, 63, 8], [0, 56, 24, 63], [36, 18, 42, 24], [26, 20, 30, 24], [44, 52, 47, 62]],
  }),
  patches: [
    ...spots(homeWest(30, 36), 1600),
    ...spots([[4, 46], [4, 48], [5, 50], [7, 51]], 1000),
    ...spots([[56, 13], [57, 15], [57, 17], [56, 19]], 1000),
    ...spots(homeEast(30, 6), 1500),
  ],
  vents: vents([[11, 37], [31, 55], [50, 24], ...ventsEast(30, 6)]),
  heaps: heaps([[16, 32], [28, 58], [46, 20]], 300),
  starts: { 0: { cx: 30, cy: 36 }, 1: { cx: 30, cy: 6 } },
  workers: 6,
  minerals: 400,
};

/** The extra mission (48 × 48): our camp on a knoll, no crystals, no vents, woods on three sides, the camp of theirs far off
 * in the north-east. Not for the skirmish. */
export const LASTSTOVE_MAP: MatchMap = {
  id: 'laststove',
  world: 'winter',
  family: 'warpack',
  cells: 48,
  degrees: -24,
  rocks: [[10, 22, 11, 23], [36, 30, 38, 31], [26, 9, 27, 10], [18, 38, 23, 38]],
  terrain: terrain({
    plateaus: [{ rect: [13, 14, 32, 33], level: 1 }],
    ramps: [[22, 14, 24, 14], [21, 33, 23, 33], [32, 22, 32, 24]],
    thickets: [[0, 0, 7, 47], [8, 40, 47, 47], [8, 0, 24, 5], [26, 36, 34, 39]],
  }),
  patches: [],
  vents: [],
  starts: { 0: { cx: 21, cy: 22 }, 1: { cx: 41, cy: 4 } },
  workers: 0,
  minerals: 0,
};
