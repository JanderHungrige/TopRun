import { FAMILY } from '../../data/rts/families';
import type { GuardParams } from '../../data/rts/guards';
import { UNITS, type BuildingKind } from '../../data/rts/match-kinds';
import { seesThing } from './fog';
import type { Building, Match } from './match';
import { priceOf, type Price } from './match-cost';
import { BEHIND_FRONT, buildingsOf, buildNear, countWithPlanned, growing, homeStaging, mainOf, threat } from './brain-kit';

// How an enemy family holds its base (doc 218): its ground guns at the top of the main's way out, its anti-air beside
// the production, one more of each at every base past the first on the harder difficulties, anti-air added once a
// commander flier has been seen. One at a time, none while the base is under attack, and only from what the brain
// does not keep back for its tier and its waves.

const SIDE = 1;
/** Cells round a base its guns count for. */
const NEAR = 9;
/** An enemy this close to a building puts the building off. */
const UNDER_ATTACK = 6;

export interface Watch {
  /** A commander flier has been seen. */
  fliers: boolean;
}

export const newWatch = (): Watch => ({ fliers: false });

const near = (a: { x: number; y: number }, b: { x: number; y: number }): boolean => Math.hypot(a.x - b.x, a.y - b.y) <= NEAR;

/** The family's finished main buildings, the first (the main) first. */
function bases(m: Match): Building[] {
  const home = mainOf(m, SIDE);
  const all = buildingsOf(m, SIDE, FAMILY[m.family].main).filter((b) => b.done);
  return home ? [home, ...all.filter((b) => b !== home)] : all;
}

/** How many of a kind a base wants: the main's share, or an outpost's. */
function wanted(g: GuardParams, w: Watch, air: boolean, main: boolean): number {
  if (main) return air ? g.air + (w.fliers ? g.airOnFliers : 0) : g.ground;
  return air ? g.outpost[1] : g.outpost[0];
}

/** Where the next gun of a kind goes, or null when every base has its share. */
export function nextGuard(m: Match, g: GuardParams, w: Watch, kind: BuildingKind, air: boolean): { x: number; y: number } | null {
  const standing = buildingsOf(m, SIDE, kind);
  const planned = countWithPlanned(m, SIDE, kind) - standing.length;
  for (const [i, base] of bases(m).entries()) {
    const have = standing.filter((b) => near(b, base)).length + (i === 0 ? planned : 0);
    if (have >= wanted(g, w, air, i === 0)) continue;
    if (i > 0) return { x: base.x, y: base.y };
    return air ? homeStaging(m, SIDE, 5, BEHIND_FRONT) : homeStaging(m, SIDE, 7);
  }
  return null;
}

/** Whether the side can pay a price and still keep `keep` back. */
const spare = (m: Match, price: Price, keep: Price): boolean =>
  m.minerals[SIDE] >= price.cost + keep.cost && m.fuel[SIDE] >= price.fuel + keep.fuel;

/** One step of the rule, from the brain's think. */
export function fortify(m: Match, g: GuardParams, w: Watch, keep: Price): void {
  w.fliers ||= m.units.some((u) => u.side !== SIDE && u.hp > 0 && UNITS[u.kind].air && seesThing(m, SIDE, u));
  if (g.from === null || m.time < g.from) return;
  const { ground, air } = FAMILY[m.family].guards;
  if (growing(m, SIDE, ground) || growing(m, SIDE, air) || threat(m, SIDE, UNDER_ATTACK)) return;
  for (const [kind, isAir] of [[ground, false], [air, true]] as const) {
    const at = nextGuard(m, g, w, kind, isAir);
    if (!at) continue;
    if (spare(m, priceOf(kind), keep)) buildNear(m, SIDE, kind, at);
    return;
  }
}
