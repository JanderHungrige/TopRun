import { UNITS, type UnitKind } from '../../data/rts/match-kinds';
import { aboardOf, carries, ridersOf } from './carrier';
import { seesThing } from './fog';
import type { Match, Unit } from './match';
import { issue } from './match-orders';
import { homeStaging, staging, unitsOf } from './brain-kit';
import { squadSize } from './squads';
import type { WaveState } from './hive-war';

// The Warpacks' support for wave 16 (doc 201): patchers and drummers follow the army instead of marching into fire,
// haulers take packs aboard at home and let them out near the enemy, and skulkers lie in wait on the way in between
// waves. Run with the brain's think.

const SIDE = 1;
export const FOLLOW = 2.5; // cells from its fighter a follower may stand
const BEHIND = 1.5; // cells behind its fighter (toward home) it goes to
export const LOAD_REACH = 8;
export const DROP_REACH = 6;
const AMBUSH_AHEAD = 16; // cells from home toward the commander the skulkers wait at
const AT_SPOT = 2;

/** Kinds that walk with the army without taking part in its orders. */
export const FOLLOWERS: ReadonlySet<UnitKind> = new Set<UnitKind>(['patcher', 'drummer']);
const RIDERS: ReadonlySet<UnitKind> = new Set<UnitKind>(['brawler', 'gunner']);

/** Own fighters a follower can stand by: armed, out in the open, not workers. */
const fighters = (m: Match): Unit[] =>
  unitsOf(m, SIDE).filter((u) => u.inside === 0 && !UNITS[u.kind].worker && UNITS[u.kind].weapon.hits !== 'none' && !UNITS[u.kind].air);

function nearest(list: readonly Unit[], u: Unit): Unit | null {
  let best: Unit | null = null;
  let bestD = Infinity;
  for (const o of list) {
    const d = Math.hypot(o.x - u.x, o.y - u.y);
    if (d < bestD) [best, bestD] = [o, d];
  }
  return best;
}

/** A follower goes to stand just behind its nearest fighter (home without one), and stays idle once there. */
function follow(m: Match, u: Unit, list: readonly Unit[], home: { x: number; y: number }): void {
  const f = nearest(list, u);
  const [tx, ty] = f ? [f.x, f.y] : [home.x, home.y];
  if (Math.hypot(tx - u.x, ty - u.y) <= FOLLOW) return;
  const [dx, dy] = [home.x - tx, home.y - ty];
  const d = Math.hypot(dx, dy) || 1;
  const back = f ? Math.min(BEHIND, d) : 0;
  issue(m, SIDE, { type: 'move', ids: [u.id], x: tx + (dx / d) * back, y: ty + (dy / d) * back });
}

/** Whether a seen commander unit or building stands within `r` cells of the hauler. */
function foeNear(m: Match, h: Unit, r: number): boolean {
  const near = (x: number, y: number, size: number): boolean => Math.hypot(x - h.x, y - h.y) - size / 2 <= r;
  return m.units.some((o) => o.side === 0 && o.hp > 0 && o.inside === 0 && near(o.x, o.y, 0) && seesThing(m, SIDE, o)) ||
    m.buildings.some((b) => b.side === 0 && b.hp > 0 && near(b.x, b.y, b.size) && seesThing(m, SIDE, b));
}

/** An empty hauler at home takes the nearest idle brawler and gunner packs that fit. */
function load(m: Match, h: Unit): void {
  let room = carries(h) - aboardOf(m, h);
  const idle = unitsOf(m, SIDE).filter((u) => RIDERS.has(u.kind) && u.inside === 0 && u.order.type === 'idle' &&
    Math.hypot(u.x - h.x, u.y - h.y) <= LOAD_REACH).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y));
  const ids: number[] = [];
  for (const u of idle) {
    if (squadSize(u.kind) > room) continue;
    ids.push(u.id);
    room -= squadSize(u.kind);
  }
  if (ids.length > 0) issue(m, SIDE, { type: 'enter', ids, bunker: h.id });
}

/** Each hauler: loads at home, unloads near the enemy or when it is down to half its health. */
function haul(m: Match, waves: WaveState): void {
  for (const h of unitsOf(m, SIDE, 'hauler')) {
    if (h.inside !== 0) continue;
    const riders = ridersOf(m, h);
    if (riders.length === 0 && waves.phase !== 'attack' && h.order.type === 'idle') load(m, h);
    else if (riders.length > 0 && (foeNear(m, h, DROP_REACH) || h.hp < UNITS.hauler.hp / 2)) issue(m, SIDE, { type: 'unload', id: h.id });
  }
}

/** Between waves the skulkers go to wait on the way to the commander, where they hide. */
function lieInWait(m: Match, waves: WaveState): void {
  if (waves.phase !== 'home') return;
  const spot = staging(m, SIDE, AMBUSH_AHEAD);
  const go = unitsOf(m, SIDE, 'skulker').filter((u) => u.inside === 0 && u.order.type === 'idle' && u.target === 0 &&
    Math.hypot(u.x - spot.x, u.y - spot.y) > AT_SPOT);
  if (go.length > 0) issue(m, SIDE, { type: 'move', ids: go.map((u) => u.id), x: spot.x, y: spot.y });
}

/** The ids of the followers, which the waves leave out of their orders. */
export const followerIds = (m: Match): number[] =>
  unitsOf(m, SIDE).filter((u) => FOLLOWERS.has(u.kind)).map((u) => u.id);

/** The support's think. */
export function support(m: Match, waves: WaveState): void {
  const list = fighters(m);
  const home = homeStaging(m, SIDE, 7);
  for (const u of unitsOf(m, SIDE)) if (FOLLOWERS.has(u.kind) && u.inside === 0) follow(m, u, list, home);
  haul(m, waves);
  lieInWait(m, waves);
}
