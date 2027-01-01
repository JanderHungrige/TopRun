import { COAT, FROSTY } from '../../data/rts/cold';
import { FAMILY } from '../../data/rts/families';
import type { BuildingKind, UnitKind } from '../../data/rts/match-kinds';
import { blowing } from './blizzard';
import { heatAt } from './heat';
import { onLake } from './ice';
import type { Building, Match, Unit } from './match-types';

// The Ice Hewers and the cold (doc 274), pure: a coat of ice over what is theirs that the cold mends and any fire melts, a pace that
// rises with the blizzard and drops on warm ground, and the blue ice that grows on their halls. Without a winter it is warm everywhere.

const UNIT_KINDS: ReadonlySet<UnitKind> = new Set(FAMILY.hewer.units);
const BUILDING_KINDS: ReadonlySet<BuildingKind> = new Set(FAMILY.hewer.builds);

/** Whether a unit or building is the Ice Hewers'. */
export const hewn = (t: Unit | Building): boolean => (t.cat === 'unit' ? UNIT_KINDS.has(t.kind) : BUILDING_KINDS.has(t.kind));
export const hewnUnit = (kind: UnitKind): boolean => UNIT_KINDS.has(kind);

/** What the coat gains or loses in a second, as a share of the whole: it melts where it is warm, grows after a calm, in a blizzard at once. */
export function coatShare(m: Match, t: Unit | Building): number {
  if (heatAt(m, t.x, t.y) !== 0) return -COAT.melts;
  return blowing(m) || t.calm >= COAT.calm ? COAT.grows : 0;
}

/** An Ice Hewer's pace: a quarter more in a blizzard, sleds more on a lake, less on warm ground once the coat is gone. */
export function frostPace(m: Match, u: Unit): number {
  if (heatAt(m, u.x, u.y) !== 0) return u.shield > 0 ? 1 : FROSTY.warm;
  return (blowing(m) ? FROSTY.storm : 1) * (u.kind === 'sledge' && onLake(m, u.x, u.y) ? FROSTY.slide : 1);
}

/** How much longer a stroke takes an Ice Hewer who stands on warm ground without a coat. */
export const faint = (m: Match, u: Unit): number =>
  (UNIT_KINDS.has(u.kind) && u.shield <= 0 && heatAt(m, u.x, u.y) !== 0 ? FROSTY.faint : 1);

/** What a building of theirs gives of its blue ice: nothing where it is warm, twice as much in a blizzard. */
export const frostYield = (m: Match, b: Building): number =>
  !BUILDING_KINDS.has(b.kind) ? 1 : heatAt(m, b.x, b.y) !== 0 ? 0 : blowing(m) ? FROSTY.yield : 1;
