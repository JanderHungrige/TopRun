import type { Rng } from '../../core/rng';
import { BITE, COLD_WORK, DEGREES, HARDY, WARM_UP, type Hardiness } from '../../data/rts/cold';
import { familyOfKind } from '../../data/rts/families';
import type { MatchMap } from '../../data/rts/match-map';
import { UNITS, type UnitKind } from '../../data/rts/match-kinds';
import { blowing, firstBlizzard, stepBlizzard } from './blizzard';
import type { Cold } from './cold-types';
import { stepDoused } from './douse';
import { heatAt, stampHeat, stepHeaters } from './heat';
import { iceOf, stepIce } from './ice';
import { frostPace, hewnUnit } from './ice-coat';
import type { Building, Match, Unit } from './match-types';
import { stepNests } from './sleepers';
import type { Ground } from './terrain-types';
import { inGreen } from './thickets';

// The cold (doc 267), pure: in the winter world every unit carries its warmth and loses it away from a fire; without any it
// goes on more slowly, never worse. Elsewhere `m.cold` is null and nothing here does anything, not even draw a random number.

/** The heat is drawn anew, and ice and nests are looked after, every so many ticks. */
const HEAT_EVERY = 10;
const SLOW_EVERY = 5;

/** The winter at a match's start; null in every other world. */
export function startCold(map: MatchMap, ground: Ground, rng: Rng): Cold | null {
  if (map.world !== 'winter') return null;
  return {
    degrees: map.degrees ?? DEGREES, fall: 0, boiler: true, heat: new Uint8Array(map.cells * map.cells), embers: [], storm: firstBlizzard(rng),
    ...iceOf(ground), holes: [], nests: [], doused: [], horn: null, hornFrom: 0, woken: 0, burnt: 0, out: 0,
  };
}

const hardinessOf = (kind: UnitKind): Hardiness | null => (UNITS[kind].air ? null : HARDY[familyOfKind(kind) ?? 'ours']);

/** The seconds a unit's warmth lasts; Infinity for who is never cold. */
export function warmthOf(kind: UnitKind): number {
  const h = hardinessOf(kind);
  if (!h) return Infinity;
  return UNITS[kind].vehicle || UNITS[kind].large ? h.ride : h.foot;
}

/** The share of its warmth a unit has left, 0 … 1 (1 where there is no cold). */
export function warmShare(m: Match, u: Unit): number {
  const all = warmthOf(u.kind);
  return m.cold && all !== Infinity ? Math.max(0, Math.min(1, u.warm / all)) : 1;
}

/** How fast the air takes warmth: by the degrees, twice as fast in a blizzard. */
export function biteOf(m: Match): number {
  if (!m.cold) return 0;
  return (1 + Math.max(0, (BITE.from - m.cold.degrees) / BITE.per)) * (blowing(m) ? BITE.storm : 1);
}

/** A unit's pace: its own while it is warm, slower once its warmth is gone; the Ice Hewers' goes the other way round (doc 274). */
export function coldPace(m: Match, u: Unit): number {
  if (!m.cold) return 1;
  if (hewnUnit(u.kind)) return frostPace(m, u);
  return u.warm <= 0 ? (hardinessOf(u.kind)?.pace ?? 1) : 1;
}

/** The pace a building of the commander's works at: slower where no heat reaches it. */
export const coldWork = (m: Match, b: Building): number => (m.cold && b.side === 0 && heatAt(m, b.x, b.y) === 0 ? COLD_WORK : 1);

/** Warmth for one tick: back quickly beside a fire, in a bunker or a carrier; else lost to the air, half as fast among the spruces. */
function warm(m: Match, u: Unit, bite: number, dt: number): void {
  const all = warmthOf(u.kind);
  if (all === Infinity) return;
  if (u.inside !== 0 || heatAt(m, u.x, u.y) !== 0) {
    u.warm = Math.min(all, u.warm + (all / WARM_UP) * dt);
    return;
  }
  const was = u.warm;
  u.warm = Math.max(0, u.warm - bite * (inGreen(m, u) ? BITE.sheltered : 1) * dt);
  if (was > 0 && u.warm <= 0) m.events.push({ type: 'cold', side: u.side, x: u.x, y: u.y });
}

/** One tick of the winter. */
export function stepCold(m: Match, dt: number): void {
  const c = m.cold;
  if (!c) return;
  c.degrees -= (c.fall * dt) / 60;
  stepBlizzard(m, c.storm, dt);
  stepDoused(m, c, dt);
  stepHeaters(m, c, dt);
  if (m.tick % HEAT_EVERY === 0) stampHeat(m);
  if (m.tick % SLOW_EVERY === 0) {
    stepIce(m, c, SLOW_EVERY * dt);
    stepNests(m, c, SLOW_EVERY * dt);
  }
  const bite = biteOf(m);
  for (const u of m.units) if (u.hp > 0) warm(m, u, bite, dt);
}
