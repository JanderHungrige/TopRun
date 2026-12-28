import type { CellRect, MatchMap } from './match-map';

// The salt pan (doc 165), the Stewards' map: 64 × 64 cells turned about the middle like the dunes, the commander in the
// west-south-west, the Stewards in the east-north-east. A dry river bed of broken rock banks runs from the north-west
// to the south-east corner; a wide ford in the middle (the open salt flat) and a narrow one on each side's flank cross
// it. Eight patches and two vents at home, a contested field with a vent on each side of the middle ford, scrap heaps
// by the fords.

const N = 64;
const turn = ([x, y]: readonly [number, number]): [number, number] => [N - 1 - x, N - 1 - y];
const turnRect = ([x0, y0, x1, y1]: CellRect): CellRect => [N - 1 - x1, N - 1 - y1, N - 1 - x0, N - 1 - y0];

/** The river bank on the diagonal from cell `a` to `b`: two cells thick, three where it bulges. */
function bank(a: number, b: number): CellRect[] {
  const out: CellRect[] = [];
  for (let t = a; t <= b; t++) out.push((t * 7) % 5 === 0 && t > 0 ? [t - 1, t, t + 1, t] : [t, t, t + 1, t]);
  return out;
}

// the first half of the river: from the corner to the narrow ford (10–12) and on to the middle ford (26–37)
const RIVER: readonly CellRect[] = [...bank(0, 9), ...bank(13, 25)];
const ROCKS: readonly CellRect[] = [[16, 50, 17, 51], [33, 44, 34, 44], [2, 27, 3, 28]];
const HOME: readonly (readonly [number, number])[] = [[4, 37], [3, 39], [3, 41], [3, 43], [4, 45], [5, 47], [7, 48], [9, 49]];
const FIELD: readonly (readonly [number, number])[] = [[20, 40], [21, 42], [23, 43], [25, 44], [27, 44], [29, 43]];
const VENTS: readonly (readonly [number, number])[] = [[14, 46], [5, 33], [24, 38]];
const HEAPS: readonly (readonly [number, number])[] = [[27.5, 33.5], [8.5, 15.5]];

const both = (spots: readonly (readonly [number, number])[]): [number, number][] => spots.flatMap((s) => [[s[0], s[1]], turn(s)]);

export const SALTPAN_MAP: MatchMap = {
  id: 'saltpan',
  family: 'steward',
  cells: N,
  rocks: [...RIVER, ...ROCKS].flatMap((r) => [r, turnRect(r)]),
  patches: [...both(HOME).map(([cx, cy]) => ({ cx, cy, amount: 1500 })), ...both(FIELD).map(([cx, cy]) => ({ cx, cy, amount: 1000 }))],
  // a vent's top-left turned is the bottom-right of its turned square
  vents: VENTS.flatMap(([x, y]) => [{ cx: x, cy: y }, { cx: N - 2 - x, cy: N - 2 - y }]),
  heaps: HEAPS.flatMap(([x, y]) => [{ x, y, amount: 400 }, { x: N - x, y: N - y, amount: 400 }]),
  starts: { 0: { cx: 9, cy: 40 }, 1: { cx: N - 3 - 9, cy: N - 3 - 40 } },
  workers: 5,
  minerals: 200,
};
