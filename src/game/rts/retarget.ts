import { canHit, UNITS, type Side, type Weapon } from '../../data/rts/match-kinds';
import { seesThing } from './fog';
import { isBuilding, other, targetOf, type Match, type Target, type Unit } from './match';
import { edgeDist } from './match-sites';
import type { Buckets } from './spatial';
import { bodyOf, isAir, lookFor, tier } from './targeting';

// Combat sense (doc 230), pure: when a unit looks again for a better target than the one it found, and the calls for
// help that idle friends answer. The targeting itself (tiers, what a gun can hit) is in targeting.ts.

/** From this tier on a target does not fight back (targeting.ts): buildings, then walls. */
const BUILDING_TIER = 2;
/** Seconds between two looks for a better target. */
export const RELOOK = 0.5;
/** A better kind of target counts this far beyond the gun's range. */
export const THREAT = 2;
/** Idle friends within this many cells of a victim answer, and may chase this much further than usual. */
export const HELP = 8;
/** A pack at work on a building turns together: friends hit within this many cells count like a hit on oneself. */
export const PACK = 4;
/** Seconds a call for help stands. */
export const CALL_LIFE = 1.5;

/** Somebody of `side` is being hurt at (x, y) by the thing `by`. */
export interface Call { side: Side; victim: number; by: number; x: number; y: number; until: number }

/** Raises (or renews) the victim's call. */
export function callHelp(m: Match, victim: Target, by: number): void {
  const have = m.calls.find((c) => c.victim === victim.id);
  if (have) Object.assign(have, { by, x: victim.x, y: victim.y, until: m.time + CALL_LIFE });
  else m.calls.push({ side: victim.side, victim: victim.id, by, x: victim.x, y: victim.y, until: m.time + CALL_LIFE });
}

/** Once a tick: calls that have run out are forgotten. */
export function stepCalls(m: Match): void {
  if (m.calls.length > 0 && m.calls.some((c) => c.until <= m.time)) m.calls = m.calls.filter((c) => c.until > m.time);
}

/** Whether a unit answers calls: an idle fighter that is not hiding (an ambush is not given away). */
const answers = (u: Unit): boolean => u.order.type === 'idle' && !UNITS[u.kind].worker && !UNITS[u.kind].heal && !u.hidden;

/** The attacker of the nearest call of a unit's side within `within` cells that the side sees and `hits` can hurt. */
function callerNear(m: Match, u: Unit, within: number, hits: (t: Target) => boolean): Target | null {
  let best: Target | null = null;
  let bestD = within;
  for (const c of m.calls) {
    const d = Math.hypot(c.x - u.x, c.y - u.y);
    if (c.side !== u.side || c.victim === u.id || d >= bestD) continue;
    const t = targetOf(m, c.by);
    if (t && t.side === other(u.side) && hits(t) && seesThing(m, u.side, t)) [best, bestD] = [t, d];
  }
  return best;
}

/** Whom an idle unit goes to help against. */
export const helpFor = (m: Match, u: Unit, hits: (t: Target) => boolean): Target | null =>
  m.calls.length > 0 && answers(u) ? callerNear(m, u, HELP, hits) : null;

/** Whether `next` is worth leaving `now` for: a better tier, or no worse one that can be hit now while `now` cannot. */
export function better(now: { tier: number; inRange: boolean }, next: { tier: number; inRange: boolean }): boolean {
  if (next.tier < now.tier) return true;
  return next.tier === now.tier && next.inRange && !now.inRange;
}

/** Whether it is time for a unit to look again; keeps its clock. */
export function relook(u: Unit, dt: number): boolean {
  u.look -= dt;
  if (u.look > 0) return false;
  u.look = RELOOK;
  return true;
}

/** What last hit a unit since its last look, if its gun can hit it and its side sees it. */
function hitterOf(m: Match, u: Unit, w: Weapon): Target | null {
  const t = u.hitBy ? targetOf(m, u.hitBy) : null;
  u.hitBy = 0;
  return t && t.side !== u.side && canHit(w, isAir(t)) && seesThing(m, u.side, t) ? t : null;
}

/** A found target is changed for a better one (doc 230): a fighter for a building, whoever hits it for what does not
 * fight, what it can hit for what it chases. A unit breaking a wall looks only as far as its weapon reaches. */
export function lookAgain(m: Match, u: Unit, t: Target, w: Weapon, buckets: Buckets): Target {
  const rate = (x: Target): { tier: number; inRange: boolean } => ({ tier: tier(m, x, w), inRange: edgeDist(u, x) <= w.range });
  const hitter = hitterOf(m, u, w);
  const near = lookFor(m, u.side, bodyOf(u), w, u.breach ? w.range : w.range + THREAT, buckets);
  const busy = !u.breach && tier(m, t, w) >= BUILDING_TIER;
  const friend = busy && !hitter ? callerNear(m, u, PACK, (x) => canHit(w, isAir(x))) : null;
  const next = [near, u.breach ? null : hitter, friend].find((x) => x && x !== t && better(rate(t), rate(x)));
  if (!next || (UNITS[u.kind].sneaks && isBuilding(next))) return t;
  [u.target, u.chosen, u.best, u.stuck, u.breach, u.helping] = [next.id, false, Infinity, 0, false, false];
  return next;
}
