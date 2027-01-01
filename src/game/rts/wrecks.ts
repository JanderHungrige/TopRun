import { FAMILY, familyOfKind } from '../../data/rts/families';
import { BUILDINGS, CARRY, haulOf, MINE_TIME, UNITS, type Side, type UnitKind } from '../../data/rts/match-kinds';
import type { Building, Match, Order, Unit, Wreck, WreckLook } from './match-types';
import { steerTo } from './match-move';
import { anyone } from './allies';

// Wrecks and scrap (doc 157): what dead vehicles and buildings leave, and the scrap heaps of the map. Workers gather
// from them like from a patch: the Warpacks' scavs bring scrap (their second resource), the commander's engineers
// minerals; the Swarm leaves them alone. Wrecks do not block, any number of workers loot one at once.

export const WRECK_SHARE = 0.4;
export const RUBBLE_SHARE = 0.25;
export const WRECK_MAX = 60;
const REACH = 0.3;
const WRECK_RADIUS = 0.5;
const CLEAR = 0.8;

type GatherOrder = Extract<Order, { type: 'gather' }>;

export const isWreck = (t: { cat: string } | undefined): t is Wreck => t?.cat === 'wreck';

/** Metal bodies leave a wreck: vehicles, and the Warpacks' walker and glider; the Ice Hewers' sleds are ice and bone (doc 274). */
export const leavesWreck = (kind: UnitKind): boolean => (UNITS[kind].vehicle && familyOfKind(kind) !== 'hewer') || UNITS[kind].metal === true;

/** Whether a side's workers gather from wrecks: the commander's for minerals, a scavenging family's for scrap. */
export const salvages = (m: Match, side: Side): boolean => side === 0 || FAMILY[m.family].scavenges;

export function removeWreck(m: Match, w: Wreck): void {
  m.wrecks = m.wrecks.filter((o) => o !== w);
  m.byId.delete(w.id);
}

/** Lays a wreck down; past WRECK_MAX the oldest battle wreck goes. */
export function addWreck(m: Match, x: number, y: number, amount: number, look: WreckLook, facing: number): Wreck | null {
  if (amount <= 0) return null;
  const w: Wreck = { cat: 'wreck', id: m.nextWreck--, x, y, amount, start: amount, look, facing, battle: true };
  m.wrecks.push(w);
  m.byId.set(w.id, w);
  const old = m.wrecks.length > WRECK_MAX ? m.wrecks.find((o) => o.battle) : undefined;
  if (old) removeWreck(m, old);
  return w;
}

/** A dead unit's wreck, if it was metal: 40 % of its price. */
export function wreckOfUnit(m: Match, u: Unit): void {
  if (!leavesWreck(u.kind)) return;
  const s = UNITS[u.kind];
  addWreck(m, u.x, u.y, Math.round(WRECK_SHARE * (s.cost + s.fuel)), u.kind, u.hull);
}

/** A fallen building's rubble: 25 % of its price; none for line pieces, sites or the Swarm's living buildings. */
export function wreckOfBuilding(m: Match, b: Building): void {
  const s = BUILDINGS[b.kind];
  if (s.line || !b.done || (b.side === 1 && !anyone(m, 'scavenges'))) return;
  addWreck(m, b.x, b.y, Math.round(RUBBLE_SHARE * (s.cost + s.fuel)), 'rubble', 0);
}

/** A worker on a wreck: to it, a turn at it, then home (the drop-off walk is the patch's). False when it is no wreck. */
export function stepLoot(m: Match, u: Unit, o: GatherOrder, dt: number): boolean {
  const w = m.byId.get(o.patch);
  if (!isWreck(w) || o.phase === 'back') return false;
  if (o.phase === 'go') {
    if (Math.hypot(w.x - u.x, w.y - u.y) - WRECK_RADIUS - UNITS[u.kind].radius > REACH) steerTo(m, u, w.x, w.y, dt, CLEAR);
    else [o.phase, o.t] = ['mine', MINE_TIME * haulOf(u.kind)];
    return true;
  }
  o.t -= dt;
  if (o.t > 0) return true;
  [u.carry, u.carryFuel] = [Math.min(CARRY * haulOf(u.kind), w.amount), u.side === 1]; // scrap is the Warpacks' "fuel"
  w.amount -= u.carry;
  o.phase = 'back';
  if (w.amount <= 0) removeWreck(m, w);
  return true;
}
