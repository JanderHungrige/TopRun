import type { CellRect, MatchMap, World } from '../../data/rts/match-map';
import { FORMS, GROVE_BESIDE, GROVE_TREES, RUINS, SPRUCE_WOOD, WINDBREAK } from '../../data/rts/ruins';
import { cellHash } from './cell-hash';

// What stands on a map's blocked areas (doc 243), pure: every area is cut into pieces of at most three cells, and each
// piece carries a rock formation of its size, a grove's big tree with a neighbour, a row of the steppe's windbreak (doc 266) or of the
// winter's old spruces (doc 273), or the ruin the map puts there. The same on every device. Looks only: what is blocked is the map's `rocks`.

export interface Stand {
  sheet: 'props' | 'trees';
  frame: string;
  /** Its ground point. */
  x: number;
  y: number;
}

/** A length in pieces of three and two cells (one stays one). */
export function split(n: number): number[] {
  const out: number[] = [];
  let left = n;
  while (left > 3) {
    const k = left === 4 ? 2 : 3;
    out.push(k);
    left -= k;
  }
  return left > 0 ? [...out, left] : out;
}

/** An area's pieces, cut along its longer side. */
export function piecesOf([x0, y0, x1, y1]: CellRect): CellRect[] {
  const [w, h] = [x1 - x0 + 1, y1 - y0 + 1];
  const wide = w >= h;
  let at = wide ? x0 : y0;
  return split(wide ? w : h).map((k): CellRect => {
    const from = at;
    at += k;
    return wide ? [from, y0, from + k - 1, y1] : [x0, from, x1, from + k - 1];
  });
}

const pick = <T>(list: readonly T[], n: number): T | undefined => list[n % list.length];

/** A grove: a big tree a little off the middle, its neighbour in the free corner. Each map walks through its trees, so
 * two groves of one map never look the same while there are trees left. */
function grove(piece: CellRect, k: number, salt: number): Stand[] {
  const [x, y] = [(piece[0] + piece[2] + 1) / 2, (piece[1] + piece[3] + 1) / 2];
  const left = cellHash(piece[0], piece[1], 2) === 0;
  const tree = pick(GROVE_TREES, k + salt);
  const by = pick(GROVE_BESIDE, k + salt * 3);
  const out: Stand[] = [];
  if (tree) out.push({ sheet: 'trees', frame: tree, x: x + (left ? -0.2 : 0.2), y: y - 0.1 });
  if (by) out.push({ ...by, x: x + (left ? 0.62 : -0.62), y: y + 0.62 });
  return out;
}

/** What grows in a blocked strip one cell wide: the steppe's windbreak, the winter's spruces. */
const ROWS: Partial<Record<World, readonly string[]>> = { steppe: WINDBREAK, winter: SPRUCE_WOOD };

/** A row of trees: one a cell, none quite in line with the last. */
function treeRow([x0, y0, x1, y1]: CellRect, trees: readonly string[], salt: number): Stand[] {
  const out: Stand[] = [];
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const frame = pick(trees, x + y + salt);
      if (frame) out.push({ sheet: 'trees', frame, x: x + 0.35 + cellHash(x, y, 7) * 0.05, y: y + 0.5 + cellHash(y, x, 7) * 0.05 });
    }
  }
  return out;
}

/** Everything that stands on the map's blocked areas. */
export function standsOf(map: MatchMap): Stand[] {
  const ruins = RUINS[map.id];
  const salt = cellHash(map.starts[0].cx * 3 + map.rocks.length, map.starts[1].cy, 10);
  const pieces = map.rocks.flatMap(piecesOf);
  return pieces.flatMap((p, k): Stand[] => {
    const at = { x: (p[0] + p[2] + 1) / 2, y: (p[1] + p[3] + 1) / 2 };
    const ruin = ruins.find((r) => r.at[0] === p[0] && r.at[1] === p[1]);
    if (ruin) return [{ sheet: 'props', frame: ruin.ruin, ...at }];
    if (map.world === 'jungle') return grove(p, k, salt);
    const row = ROWS[map.world ?? 'desert'];
    if (row && (p[0] === p[2] || p[1] === p[3])) return treeRow(p, row, salt);
    const forms = FORMS[`${p[2] - p[0] + 1}x${p[3] - p[1] + 1}`] ?? [];
    const form = pick(forms, k);
    return form ? [{ sheet: 'props', frame: form, ...at }] : [];
  });
}
