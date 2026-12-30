import type { CellRect, MatchMap } from './match-map';
import { turnedTerrain } from './terrain-kit';

// The salt pan (docs 165, 187), the Stewards' map: 64 × 64 cells turned about the middle like the dunes, the commander
// in the west-south-west, the Stewards in the east-north-east. A salt river winds through it from the north edge to the
// south edge — down, slanting east, down through the middle, east and down again — and parts the two sides. A wide ford runs
// across its middle, a narrow one crosses each upper reach, and a bridge spans each side's east-west reach. Each home
// sits on a plateau whose ramp faces the field from its south-east corner, far enough from the HQ for a whole base
// between them; a small mesa on each side looks over the middle ford. Eight patches and two vents at home, a contested
// field by the middle, scrap heaps out on the flanks.

const N = 64;
const turn = ([x, y]: readonly [number, number]): [number, number] => [N - 1 - x, N - 1 - y];
const turnRect = ([x0, y0, x1, y1]: CellRect): CellRect => [N - 1 - x1, N - 1 - y1, N - 1 - x0, N - 1 - y0];

const ROCKS: readonly CellRect[] = [[21, 56, 22, 57], [33, 44, 34, 44], [2, 23, 3, 24]];
const HOME: readonly (readonly [number, number])[] = [[4, 37], [3, 39], [3, 41], [3, 43], [4, 45], [5, 47], [7, 48], [9, 49]];
const FIELD: readonly (readonly [number, number])[] = [[20, 40], [21, 42], [23, 43], [25, 44], [27, 44], [29, 44]];
const VENTS: readonly (readonly [number, number])[] = [[14, 46], [5, 33], [24, 38]];
const HEAPS: readonly (readonly [number, number])[] = [[27.5, 33.5], [8.5, 15.5]];

/** Half the salt river from the north edge to the map's middle (doc 240): it swings in to the narrow ford, slants away
 * south-east to the bridge and slants again into the middle reach (x 30–33) with the wide ford. In steps of a cell or
 * two, which the wandering ground and the drawn banks turn into slants and bends. */
const RIVER: readonly CellRect[] = [
  [13, 0, 15, 1], [12, 2, 15, 3], [11, 4, 14, 5], [10, 6, 13, 6], [10, 7, 12, 12], [10, 13, 13, 14], [11, 15, 14, 16],
  [12, 17, 15, 18], [13, 19, 16, 19], [13, 20, 29, 20], [14, 21, 31, 21], [16, 22, 23, 22], [24, 19, 26, 19],
  [26, 22, 32, 22], [27, 23, 32, 23], [28, 24, 33, 24], [29, 25, 33, 25], [30, 26, 33, 31],
];

/** One half of the river and the high ground (doc 187); the other is it turned. */
const SALT_TERRAIN = turnedTerrain(N, {
  plateaus: [{ rect: [0, 27, 17, 57], level: 1 }, { rect: [23, 25, 28, 30], level: 1 }],
  ramps: [[17, 50, 17, 52], [25, 30, 26, 30]],
  rivers: RIVER,
  fords: [[10, 8, 12, 10], [30, 28, 33, 31]],
  bridges: [{ rect: [18, 20, 20, 22], along: 'ns' }],
});

const both = (spots: readonly (readonly [number, number])[]): [number, number][] => spots.flatMap((s) => [[s[0], s[1]], turn(s)]);

export const SALTPAN_MAP: MatchMap = {
  id: 'saltpan',
  family: 'steward',
  cells: N,
  rocks: ROCKS.flatMap((r) => [r, turnRect(r)]),
  terrain: SALT_TERRAIN,
  patches: [...both(HOME).map(([cx, cy]) => ({ cx, cy, amount: 1500 })), ...both(FIELD).map(([cx, cy]) => ({ cx, cy, amount: 1000 }))],
  // a vent's top-left turned is the bottom-right of its turned square
  vents: VENTS.flatMap(([x, y]) => [{ cx: x, cy: y }, { cx: N - 2 - x, cy: N - 2 - y }]),
  heaps: HEAPS.flatMap(([x, y]) => [{ x, y, amount: 400 }, { x: N - x, y: N - y, amount: 400 }]),
  starts: { 0: { cx: 9, cy: 40 }, 1: { cx: N - 3 - 9, cy: N - 3 - 40 } },
  workers: 5,
  minerals: 200,
};
