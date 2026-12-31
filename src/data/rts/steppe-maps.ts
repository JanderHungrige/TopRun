import { greenWith, heaps, spots, vents, type Spot } from './jungle-maps';
import type { MatchMap } from './match-map';
import { terrain } from './terrain-kit';

// World 3's maps (doc 263), I: long grass (fire and wind), cut off (the way to our outpost) and the granary (a farm in
// the middle). Not mirrored; starts are the main building's top-left cell (3 × 3). No grass on or next to a main building,
// a patch, a vent or a heap. A blocked strip one cell wide is a windbreak of dead poplars.

/** A home field west of a main building at (cx, cy), and its two vents: the commander's, and any enemy's near a west edge. */
export const homeWest = (cx: number, cy: number): Spot[] =>
  ([[-4, -5], [-5, -3], [-5, -1], [-5, 1], [-5, 3], [-4, 5], [-2, 6], [0, 7]] as const).map(([x, y]): Spot => [cx + x, cy + y]);
export const ventsWest = (cx: number, cy: number): Spot[] => [[cx + 5, cy + 5], [cx, cy - 5]];
/** The same turned about, for a main building near an east edge. */
export const homeEast = (cx: number, cy: number): Spot[] =>
  ([[6, 7], [7, 5], [7, 3], [7, 1], [7, -1], [6, -3], [4, -4], [2, -5]] as const).map(([x, y]): Spot => [cx + x, cy + y]);
export const ventsEast = (cx: number, cy: number): Spot[] => [[cx - 4, cy - 4], [cx + 1, cy + 6]];

/** Mission 1 (64 × 64): a sea of tall grass from edge to edge between the bases with three mown lanes through it, a field
 * in a clearing at each end of it, and a low bank in the north and the south to look over it from. */
export const LONGGRASS_LANES = [[9, 23, 12, 41], [30, 23, 33, 41], [51, 23, 54, 41]] as const;

export const LONGGRASS_MAP: MatchMap = {
  id: 'longgrass',
  world: 'steppe',
  family: 'warpack',
  cells: 64,
  rocks: [[17, 47, 19, 48], [40, 17, 42, 18], [26, 57, 28, 58], [10, 14, 11, 15], [45, 46, 45, 51], [20, 6, 24, 6]],
  terrain: terrain({
    plateaus: [{ rect: [25, 9, 37, 16], level: 1 }, { rect: [31, 48, 41, 56], level: 1 }],
    ramps: [[30, 16, 32, 16], [31, 51, 31, 53], [37, 48, 39, 48]],
    thickets: [
      ...greenWith([0, 24, 63, 40], ...LONGGRASS_LANES, [0, 28, 8, 36], [55, 28, 63, 36]),
      [0, 0, 17, 10], [48, 48, 63, 63],
    ],
  }),
  patches: [
    ...spots(homeWest(8, 50), 1500),
    ...spots([[2, 30], [2, 32], [2, 34], [4, 35]], 900),
    ...spots([[61, 29], [61, 31], [61, 33], [59, 29]], 900),
    ...spots(homeEast(52, 10), 1300),
  ],
  vents: vents([...ventsWest(8, 50), ...ventsEast(52, 10)]),
  heaps: heaps([[44, 21], [47, 7], [22, 20]], 300),
  starts: { 0: { cx: 8, cy: 50 }, 1: { cx: 52, cy: 10 } },
  workers: 5,
  minerals: 300,
};

/** Where the outpost of mission 2 stands (doc 262): the middle of its bank. */
export const OUTPOST_AT = [37, 21] as const;

/** Mission 2 (80 × 80): the commander far in the south-west; across a gully with two bridges, open in the west and a ford
 * in the east, our own cut-off outpost on a low bank in the middle north; the camp in the north-east, a second start
 * for an enemy in the south-east. */
export const CUTOFF_MAP: MatchMap = {
  id: 'cutoff',
  world: 'steppe',
  family: 'warpack',
  cells: 80,
  rocks: [
    [18, 58, 20, 59], [55, 30, 57, 31], [22, 10, 24, 11], [44, 62, 45, 63], [8, 30, 9, 31], [70, 32, 71, 33], [32, 50, 32, 55], [54, 6, 54, 11],
  ],
  terrain: terrain({
    plateaus: [{ rect: [29, 14, 46, 28], level: 1 }],
    ramps: [[35, 28, 38, 28], [46, 19, 46, 21], [29, 20, 29, 22]],
    canyons: [[15, 39, 60, 42]],
    bridges: [{ rect: [24, 39, 26, 42], along: 'ns' }, { rect: [47, 39, 49, 42], along: 'ns' }],
    rivers: [[61, 40, 79, 41]],
    fords: [[68, 40, 71, 41]],
    thickets: [
      [0, 44, 12, 55], ...greenWith([20, 45, 46, 58], [30, 45, 35, 58]), [0, 12, 20, 34], [49, 12, 53, 35],
      ...greenWith([54, 45, 79, 53], [66, 45, 73, 53]), [26, 66, 46, 79],
    ],
  }),
  patches: [
    ...spots(homeWest(8, 66), 1500),
    ...spots([[31, 5], [33, 4], [35, 4], [37, 5]], 1200),
    ...spots([[2, 38], [2, 40], [4, 41], [6, 40]], 1000),
    ...spots(homeEast(66, 12), 1500),
    ...spots(homeEast(66, 62), 1300),
  ],
  vents: vents([...ventsWest(8, 66), ...ventsEast(66, 12), ...ventsEast(66, 62), [40, 6]]),
  heaps: heaps([[60, 22], [58, 16], [50, 47], [28, 33]], 350),
  starts: { 0: { cx: 8, cy: 66 }, 1: { cx: 66, cy: 12 } },
  ally: { cx: 66, cy: 62 },
  workers: 5,
  minerals: 300,
};

/** Mission 3 (64 × 64): an abandoned farm in the middle with the richest fields, its land in strips of rye gone wild, windbreaks
 * round it; a river between the farm and the beacon with three fords. */
export const GRANARY_MAP: MatchMap = {
  id: 'granary',
  world: 'steppe',
  family: 'steward',
  cells: 64,
  rocks: [
    [20, 28, 20, 36], [43, 27, 43, 35], [24, 23, 31, 23], [31, 30, 32, 31], [35, 25, 37, 26], [27, 38, 29, 39], [12, 44, 13, 45], [50, 44, 52, 45],
    [8, 10, 10, 11], [54, 21, 55, 22],
  ],
  terrain: terrain({
    plateaus: [{ rect: [46, 48, 57, 58], level: 1 }, { rect: [4, 22, 13, 33], level: 1 }],
    ramps: [[46, 52, 46, 54], [13, 26, 13, 28]],
    rivers: [[0, 16, 63, 17]],
    fords: [[11, 16, 14, 17], [30, 16, 33, 17], [50, 16, 53, 17]],
    thickets: [
      [22, 24, 33, 26], [34, 28, 41, 29], [22, 33, 29, 34], [34, 33, 41, 35], [31, 38, 41, 40],
      [2, 36, 16, 42], [46, 30, 62, 41], [0, 0, 18, 7], [46, 0, 63, 5], [2, 54, 16, 63],
    ],
  }),
  patches: [
    ...spots([[23, 47], [22, 49], [22, 51], [22, 53], [22, 55], [23, 57], [25, 58], [27, 59]], 1500),
    ...spots([[24, 29], [24, 30], [25, 31], [27, 30], [28, 29]], 1600),
    ...spots([[37, 31], [39, 31], [41, 31]], 1600),
    ...spots([[7, 26], [6, 28], [7, 30]], 1000),
    ...spots(homeEast(32, 7), 1500),
  ],
  vents: vents([[32, 57], [27, 45], [50, 52], ...ventsEast(32, 7)]),
  starts: { 0: { cx: 28, cy: 51 }, 1: { cx: 32, cy: 7 } },
  workers: 5,
  minerals: 250,
};
