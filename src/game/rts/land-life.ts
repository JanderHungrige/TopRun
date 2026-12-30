import { UNITS } from '../../data/rts/match-kinds';
import { MAPS } from '../../data/rts/maps';
import { RIMS } from '../../data/rts/rims';
import { seesThing } from './fog';
import { greenTrees, landPieces, smallGrowth, type LandPiece, type Plant } from './land-plants';
import { standsOf, type Stand } from './land-stands';
import type { GroundWear } from './ground-wear';
import type { Match } from './match';
import { rimOf, type Rim } from './rim';
import { beyondOf, type Beyond } from './rim-growth';

// The land of one match (docs 242, 243), pure: what stands, grows and lies on it, and which plants are gone — built over,
// trodden down, run over. Looks only: it reads the match and never changes it.

export interface LandLife {
  /** The land beyond the map's edge and what stands on it (doc 254). */
  rim: Rim;
  beyond: readonly Beyond[];
  stands: readonly Stand[];
  /** Trees in the green and growth in the open, by cell. */
  trees: ReadonlyMap<number, Plant>;
  small: ReadonlyMap<number, Plant>;
  pieces: readonly LandPiece[];
  /** When a plant of the open went, by its cell. */
  gone: Map<number, number>;
  looked: number;
}

/** Seconds between two looks at what has gone. */
const LOOK = 0.4;
/** Ground worn this much (`GroundWear.at`) has nothing left standing on it. */
const TRODDEN = 0.05;
/** A unit this wide brings a tall plant down. */
const HEAVY = 0.42;
export const WITHER = 0.7;

export function newLand(m: Match): LandLife {
  const map = MAPS[m.map];
  const g = m.ground;
  const rim = rimOf(map, g, RIMS[m.map]);
  return {
    rim, beyond: beyondOf(map, rim),
    stands: standsOf(map), trees: greenTrees(map, g), small: smallGrowth(map, g), pieces: landPieces(map, g), gone: new Map(), looked: -Infinity,
  };
}

/** The cells under the buildings the commander sees. */
function built(m: Match): Set<number> {
  const out = new Set<number>();
  for (const b of m.buildings) {
    if (b.side !== 0 && !seesThing(m, 0, b)) continue;
    for (let y = b.cy; y < b.cy + b.size; y++) for (let x = b.cx; x < b.cx + b.size; x++) out.add(y * m.cells + x);
  }
  return out;
}

/** Takes away what was built over, trodden down or run over since the last look. */
export function stepLand(m: Match, l: LandLife, wear: GroundWear): void {
  if (m.time - l.looked < LOOK) return;
  const at = l.looked === -Infinity ? -Infinity : m.time;
  l.looked = m.time;
  const go = (i: number): void => {
    if (l.small.has(i) && !l.gone.has(i)) l.gone.set(i, at);
  };
  for (const i of built(m)) go(i);
  for (const [i, p] of l.small) if (!l.gone.has(i) && wear.at(p.x, p.y) > TRODDEN) go(i);
  for (const u of m.units) {
    if (u.inside !== 0 || UNITS[u.kind].air || UNITS[u.kind].radius < HEAVY || (u.side !== 0 && !seesThing(m, 0, u))) continue;
    const i = Math.floor(u.y) * m.cells + Math.floor(u.x);
    if (l.small.get(i)?.tall) go(i);
  }
}

/** How strongly a plant of the open shows, 0 to 1. */
export function plantAlpha(l: LandLife, cell: number, time: number): number {
  const gone = l.gone.get(cell);
  return gone === undefined ? 1 : Math.max(0, 1 - (time - gone) / WITHER);
}

/** The wind (doc 244): how far things lean at a place, about −1 … 1; gusts cross the map from the west. */
export function wind(time: number, x: number, y: number): number {
  const gust = 0.5 + 0.5 * Math.sin(time * 0.42 - x * 0.16 - y * 0.05);
  return gust * (0.55 + 0.45 * Math.sin(time * 1.9 - x * 0.7 + y * 0.4)) + 0.18 * Math.sin(time * 3.1 + x * 2.3 + y * 1.7);
}
