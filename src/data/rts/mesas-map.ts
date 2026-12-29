import type { CellRect, MatchMap } from './match-map';
import { turnedTerrain } from './terrain-kit';

// The mesas (doc 187), the Swarm's map: 64 × 64 cells turned about the middle, the commander south-west, the Swarm
// north-east. Each home is a plateau whose one ramp leads east to the natural field below it. A great mesa holds the
// middle: its first level is climbed from the west and the south (from the east and the north on the other side) and
// carries a field and a vent each side; its second level, a crown with a ramp from each side, looks over the whole
// middle. A canyon runs in from each side's outer edge with a bridge across it, and a small mesa watches each flank.

const N = 64;
const turn = ([x, y]: readonly [number, number]): [number, number] => [N - 1 - x, N - 1 - y];
const turnRect = ([x0, y0, x1, y1]: CellRect): CellRect => [N - 1 - x1, N - 1 - y1, N - 1 - x0, N - 1 - y0];

type Spot = readonly [number, number];

const HOME: readonly Spot[] = [[4, 46], [3, 48], [3, 50], [3, 52], [3, 54], [4, 56], [6, 57], [8, 58]];
const NATURAL: readonly Spot[] = [[27, 56], [27, 58], [28, 60], [30, 61], [32, 61], [34, 60]];
const THIRD: readonly Spot[] = [[2, 36], [2, 38], [3, 40], [5, 41]];
const MIDDLE: readonly Spot[] = [[26, 31], [26, 33], [27, 35]];
const VENTS: readonly Spot[] = [[13, 56], [8, 46], [30, 54], [27, 27]];
const HEAPS: readonly Spot[] = [[22.5, 40.5], [17.5, 27.5]];
const ROCKS: readonly CellRect[] = [[27, 44, 28, 45], [33, 47, 34, 48], [14, 38, 15, 38]];

const MESAS_TERRAIN = turnedTerrain(N, {
  plateaus: [
    { rect: [0, 43, 24, 63], level: 1 }, { rect: [24, 24, 39, 39], level: 1 }, { rect: [29, 29, 34, 34], level: 2 },
    { rect: [8, 20, 13, 25], level: 1 },
  ],
  ramps: [[24, 52, 24, 54], [24, 36, 24, 38], [28, 39, 30, 39], [31, 34, 32, 34], [10, 25, 11, 25]],
  canyons: [[0, 30, 14, 33]],
  bridges: [{ rect: [6, 30, 8, 33], along: 'ns' }],
});

const both = (spots: readonly Spot[], amount: number): { cx: number; cy: number; amount: number }[] =>
  spots.flatMap((s) => {
    const [tx, ty] = turn(s);
    return [{ cx: s[0], cy: s[1], amount }, { cx: tx, cy: ty, amount }];
  });

export const MESAS_MAP: MatchMap = {
  id: 'mesas',
  family: 'swarm',
  cells: N,
  rocks: ROCKS.flatMap((r) => [r, turnRect(r)]),
  terrain: MESAS_TERRAIN,
  patches: [...both(HOME, 1500), ...both(NATURAL, 1200), ...both(THIRD, 1000), ...both(MIDDLE, 1000)],
  // a vent's top-left turned is the bottom-right of its turned square
  vents: VENTS.flatMap(([x, y]) => [{ cx: x, cy: y }, { cx: N - 2 - x, cy: N - 2 - y }]),
  heaps: HEAPS.flatMap(([x, y]) => [{ x, y, amount: 400 }, { x: N - x, y: N - y, amount: 400 }]),
  starts: { 0: { cx: 8, cy: 51 }, 1: { cx: N - 3 - 8, cy: N - 3 - 51 } },
  workers: 5,
  minerals: 200,
};
