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
// waves. Run with the brain's think. The Stewards' brain uses the same with its own kit (doc 206): weavers, shrouds and
// glimmers follow, ferries carry lancers and duelists; and the hive's (doc 211): nurses and feelers follow, bearers
// carry warriors, bursters and spitters, delvers lie in wait.

const SIDE = 1;
export const FOLLOW = 2.5; // cells from its fighter a follower may stand
const BEHIND = 1.5; // cells behind its fighter (toward home) it goes to
export const LOAD_REACH = 8;
export const DROP_REACH = 6;
const AMBUSH_AHEAD = 16; // cells from home toward the commander the skulkers wait at
const AT_SPOT = 2;

/** A family's support: who follows the army (out of its orders), which carrier takes which riders, who lies in wait. */
export interface SupportKit {
  followers: ReadonlySet<UnitKind>;
  carrier: UnitKind | null;
  riders: ReadonlySet<UnitKind>;
  lurker: UnitKind | null;
}

export const PACK_KIT: SupportKit = {
  followers: new Set<UnitKind>(['patcher', 'drummer']), carrier: 'hauler', riders: new Set<UnitKind>(['brawler', 'gunner']),
  lurker: 'skulker',
};
export const STEWARD_KIT: SupportKit = {
  followers: new Set<UnitKind>(['weaver', 'shroud', 'glimmer']), carrier: 'ferry',
  riders: new Set<UnitKind>(['lancer', 'duelist']), lurker: null,
};
export const SWARM_KIT: SupportKit = {
  followers: new Set<UnitKind>(['nurse', 'feeler']), carrier: 'bearer',
  riders: new Set<UnitKind>(['warrior', 'burster', 'spitter']), lurker: 'delver',
};

/** The Ice Hewers' drift stalkers lie in the snow by the way in (doc 275). */
export const HEWER_KIT: SupportKit = { followers: new Set<UnitKind>(), carrier: null, riders: new Set<UnitKind>(), lurker: 'driftstalker' };

/** Kinds that walk with the Warpack army without taking part in its orders. */
export const FOLLOWERS = PACK_KIT.followers;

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

/** An empty carrier at home takes the nearest idle riders that fit. */
function load(m: Match, h: Unit, riders: ReadonlySet<UnitKind>): void {
  let room = carries(h) - aboardOf(m, h);
  const idle = unitsOf(m, SIDE).filter((u) => riders.has(u.kind) && u.inside === 0 && u.order.type === 'idle' &&
    Math.hypot(u.x - h.x, u.y - h.y) <= LOAD_REACH).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y));
  const ids: number[] = [];
  for (const u of idle) {
    if (squadSize(u.kind) > room) continue;
    ids.push(u.id);
    room -= squadSize(u.kind);
  }
  if (ids.length > 0) issue(m, SIDE, { type: 'enter', ids, bunker: h.id });
}

/** Each carrier: loads at home, unloads near the enemy or when it is down to half its health. */
function haul(m: Match, waves: WaveState, kit: SupportKit): void {
  if (!kit.carrier) return;
  for (const h of unitsOf(m, SIDE, kit.carrier)) {
    if (h.inside !== 0) continue;
    const riders = ridersOf(m, h);
    if (riders.length === 0 && waves.phase !== 'attack' && h.order.type === 'idle') load(m, h, kit.riders);
    else if (riders.length > 0 && (foeNear(m, h, DROP_REACH) || h.hp < UNITS[kit.carrier].hp / 2)) issue(m, SIDE, { type: 'unload', id: h.id });
  }
}

/** Between waves the lurkers (skulkers) go to wait on the way to the commander, where they hide. */
function lieInWait(m: Match, waves: WaveState, lurker: UnitKind | null): void {
  if (waves.phase !== 'home' || !lurker) return;
  const spot = staging(m, SIDE, AMBUSH_AHEAD);
  const go = unitsOf(m, SIDE, lurker).filter((u) => u.inside === 0 && u.order.type === 'idle' && u.target === 0 &&
    Math.hypot(u.x - spot.x, u.y - spot.y) > AT_SPOT);
  if (go.length > 0) issue(m, SIDE, { type: 'move', ids: go.map((u) => u.id), x: spot.x, y: spot.y });
}

/** The ids of the followers, which the waves leave out of their orders. */
export const followerIds = (m: Match, kit: SupportKit = PACK_KIT): number[] =>
  unitsOf(m, SIDE).filter((u) => kit.followers.has(u.kind)).map((u) => u.id);

/** The support's think. */
export function support(m: Match, waves: WaveState, kit: SupportKit = PACK_KIT): void {
  const list = fighters(m);
  const home = homeStaging(m, SIDE, 7);
  for (const u of unitsOf(m, SIDE)) if (kit.followers.has(u.kind) && u.inside === 0) follow(m, u, list, home);
  haul(m, waves, kit);
  lieInWait(m, waves, kit.lurker);
}
