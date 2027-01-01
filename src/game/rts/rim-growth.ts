import { BUSHES, COVER_OF, GREEN_TREES, SMALL } from '../../data/rts/plants';
import type { MatchMap, World } from '../../data/rts/match-map';
import { RIM } from '../../data/rts/rims';
import { GROVE_TREES, SPRUCE_WOOD, WINDBREAK } from '../../data/rts/ruins';
import { cellHash } from './cell-hash';
import type { Rim } from './rim';
import { KIND } from './terrain';

// What grows and lies on the land beyond the map's edge (doc 254), pure: deep forest in the jungle, thorn and rock in
// the desert, windbreaks, tall grass and rock in the steppe, spruce woods and rock in the winter. From fixed cell hashes, once a match. Nothing tall stands close to the map's south side.

export interface Beyond {
  sheet: 'trees' | 'plants' | 'props';
  frame: string;
  /** Its ground point in the map's coordinates. */
  x: number;
  y: number;
  size: number;
}

/** Cells south of the map before anything tall stands. */
export const LOW_SOUTH = 3.6;
/** How likely a cell of deep forest has a tree, and any other open one of the jungle. */
const TREES = 0.8;
const LOOSE_TREES = 0.13;
const LOOSE_BUSHES = 0.5;
/** The desert and the steppe: small growth, and a rock formation. */
const OPEN: Readonly<Record<World, { small: number; rocks: number }>> = {
  desert: { small: 0.1, rocks: 0.05 }, jungle: { small: 0, rocks: 0 }, steppe: { small: 0.42, rocks: 0.014 },
  winter: { small: 0.09, rocks: 0.03 },
};
/** The steppe: rows of trees every so many cells of its woods, tall grass between them. */
const ROWS = 4;
const FORMS: readonly { frame: string; w: number; h: number }[] = [
  { frame: 'form_3x2_a', w: 3, h: 2 }, { frame: 'form_2x3_b', w: 2, h: 3 }, { frame: 'form_2x2_a', w: 2, h: 2 }, { frame: 'form_3x1_a', w: 3, h: 1 },
  { frame: 'form_2x2_b', w: 2, h: 2 }, { frame: 'form_3x2_b', w: 3, h: 2 }, { frame: 'form_2x3_a', w: 2, h: 3 }, { frame: 'form_2x1_b', w: 2, h: 1 },
];

const roll = (x: number, y: number, salt: number): number => cellHash(x * 29 + salt * 13, y * 41 - salt * 7, 4096) / 4096;
const pick = (list: readonly string[], x: number, y: number, salt: number): string => list[cellHash(x + salt, y * 3 + salt, list.length)] ?? list[0] ?? '';

/** The cells of the padded grid outside the map, in the map's coordinates. */
function outer(n: number, fn: (x: number, y: number, j: number, south: number) => void): void {
  const size = n + 2 * RIM;
  for (let j = 0; j < size * size; j++) {
    const [x, y] = [(j % size) - RIM, Math.floor(j / size) - RIM];
    if (x < 0 || y < 0 || x >= n || y >= n) fn(x, y, j, x >= -2 && x < n + 2 ? y - n + 0.5 : Infinity);
  }
}

const stray = (x: number, y: number, salt = 0): { x: number; y: number } =>
  ({ x: x + 0.5 + (roll(x, y, 15 + salt) - 0.5) * 0.8, y: y + 0.5 + (roll(x, y, 16 + salt) - 0.5) * 0.8 });

/** Whether a tree stands too near already: beside it in deep forest, within a cell elsewhere. */
const crowded = (trees: ReadonlySet<number>, size: number, j: number, deep: boolean): boolean =>
  trees.has(j - 1) || trees.has(j - size) || (!deep && (trees.has(j - size - 1) || trees.has(j - size + 1)));

function jungle(n: number, rim: Rim): Beyond[] {
  const out: Beyond[] = [];
  const trees = new Set<number>();
  outer(n, (x, y, j, south) => {
    if (rim.kind[j] !== KIND.open) return;
    const deep = rim.wood[j] === 1;
    const tall = (south < 0 || south >= LOW_SOUTH) && roll(x, y, 1) < (deep ? TREES : LOOSE_TREES) && !crowded(trees, rim.size, j, deep);
    if (tall) {
      trees.add(j);
      const giant = deep && roll(x, y, 2) < 0.55;
      out.push({ sheet: 'trees', frame: giant ? pick(GROVE_TREES, x, y, 3) : pick(GREEN_TREES, x, y, 4), ...stray(x, y), size: 0.85 + roll(x, y, 7) * 0.35 });
    }
    if (deep || roll(x, y, 8) < LOOSE_BUSHES) out.push({ sheet: 'plants', frame: pick(BUSHES, x, y, 9), ...stray(x, y, 5), size: 0.75 + roll(x, y, 10) * 0.5 });
  });
  return out;
}

/** Whether a rock formation fits with its north-west corner on cell j: open ground on one level, nothing there yet. */
function fits(rim: Rim, taken: Uint8Array, n: number, x: number, y: number, w: number, h: number): boolean {
  const level = rim.level[(y + RIM) * rim.size + x + RIM];
  for (let cy = y; cy < y + h; cy++) {
    for (let cx = x; cx < x + w; cx++) {
      const j = (cy + RIM) * rim.size + cx + RIM;
      const inside = cx >= -1 && cy >= -1 && cx <= n && cy <= n;
      if (inside || cx >= n + RIM || cy >= n + RIM || taken[j] || rim.kind[j] !== KIND.open || rim.level[j] !== level) return false;
    }
  }
  return true;
}

function openLand(n: number, rim: Rim, world: World): Beyond[] {
  const out: Beyond[] = [];
  const taken = new Uint8Array(rim.size * rim.size);
  outer(n, (x, y, _j, south) => {
    const form = FORMS[cellHash(x, y, FORMS.length)];
    if (!form || roll(x, y, 1) >= OPEN[world].rocks || rim.wood[(y + RIM) * rim.size + x + RIM] || (south >= 0 && south < LOW_SOUTH) || !fits(rim, taken, n, x, y, form.w, form.h)) return;
    for (let cy = y; cy < y + form.h; cy++) for (let cx = x; cx < x + form.w; cx++) taken[(cy + RIM) * rim.size + cx + RIM] = 1;
    out.push({ sheet: 'props', frame: form.frame, x: x + form.w / 2, y: y + form.h / 2, size: 1 });
  });
  const small = SMALL[world];
  outer(n, (x, y, j, south) => {
    if (rim.kind[j] !== KIND.open || taken[j] || rim.wood[j] || roll(x, y, 2) >= OPEN[world].small) return;
    const k = small[cellHash(x * 7, y * 5, small.length)];
    if (k && !(k.tall && south >= 0 && south < LOW_SOUTH)) out.push({ sheet: 'plants', frame: k.frame, ...stray(x, y), size: 0.85 + roll(x, y, 3) * 0.3 });
  });
  return out;
}

/** The settlers' windbreaks on the steppe's wooded sides: rows of bare trees with tall grass between. */
function windbreaks(n: number, rim: Rim): Beyond[] {
  const out: Beyond[] = [];
  outer(n, (x, y, j, south) => {
    if (rim.kind[j] !== KIND.open || !rim.wood[j]) return;
    const beside = y >= 0 && y < n;
    const row = (((beside ? x : y) % ROWS) + ROWS) % ROWS === 1;
    if (row && (south < 0 || south >= LOW_SOUTH) && roll(x, y, 1) < 0.86) {
      out.push({ sheet: 'trees', frame: pick(WINDBREAK, x, y, 3), ...stray(x, y), size: 0.9 + roll(x, y, 7) * 0.3 });
    } else if (roll(x, y, 8) < 0.8) out.push({ sheet: 'plants', frame: pick(COVER_OF.steppe.green, x, y, 9), ...stray(x, y, 5), size: 0.75 + roll(x, y, 10) * 0.45 });
  });
  return out;
}

/** The winter's woods: dark spruces close together, young ones between them. */
function spruces(n: number, rim: Rim): Beyond[] {
  const out: Beyond[] = [];
  const trees = new Set<number>();
  outer(n, (x, y, j, south) => {
    if (rim.kind[j] !== KIND.open || !rim.wood[j]) return;
    if ((south < 0 || south >= LOW_SOUTH) && roll(x, y, 1) < TREES && !crowded(trees, rim.size, j, true)) {
      trees.add(j);
      out.push({ sheet: 'trees', frame: pick(SPRUCE_WOOD, x, y, 3), ...stray(x, y), size: 0.85 + roll(x, y, 7) * 0.4 });
    }
    if (roll(x, y, 8) < 0.5) out.push({ sheet: 'plants', frame: pick(COVER_OF.winter.green, x, y, 9), ...stray(x, y, 5), size: 0.75 + roll(x, y, 10) * 0.45 });
  });
  return out;
}

export function beyondOf(map: MatchMap, rim: Rim): Beyond[] {
  const world = map.world ?? 'desert';
  switch (world) {
    case 'jungle':
      return jungle(map.cells, rim);
    case 'desert':
      return openLand(map.cells, rim, world);
    case 'steppe':
      return [...openLand(map.cells, rim, world), ...windbreaks(map.cells, rim)];
    case 'winter':
      return [...openLand(map.cells, rim, world), ...spruces(map.cells, rim)];
    default:
      throw new Error(`unhandled: ${world satisfies never}`);
  }
}
