import type { Outpost } from '../../data/rts/mission-types';
import { UNITS } from '../../data/rts/match-kinds';
import { addBuilding, addUnit, type Building, type Match, type Unit } from './match';

// A base of ours that is cut off (doc 262), pure: it stands from the start and fights for itself, but it does not answer to
// the commander — nothing of it can be ordered, it gives no supply, no power and no unlock — until an armed ground unit of
// ours stands at one of its buildings. Then everything that is left of it is ours, with what it had saved up.

export interface OutpostState {
  /** The id of its command post. */
  core: number;
  relieved: boolean;
  minerals: number;
  fuel: number;
  x: number;
  y: number;
}

/** How near a unit of ours must come to one of its buildings (cells, from the building's edge). */
export const CONTACT_REACH = 5;

/** Puts the outpost on the map: its buildings and people on side 0, all of them held. */
export function raiseOutpost(m: Match, o: Outpost): void {
  const core = addBuilding(m, 0, o.core.kind, o.core.cx, o.core.cy, true);
  const all: (Building | Unit)[] = [core, ...o.buildings.map((b) => addBuilding(m, 0, b.kind, b.cx, b.cy, true)), ...o.units.map((u) => addUnit(m, 0, u.kind, u.x, u.y))];
  for (const t of all) t.held = true;
  m.outpost = { core: core.id, relieved: false, minerals: o.minerals, fuel: o.fuel, x: core.x, y: core.y };
}

/** The outpost's command post stands (true where there is no outpost). */
export function coreStands(m: Match): boolean {
  if (!m.outpost) return true;
  const b = m.byId.get(m.outpost.core);
  return b?.cat === 'building' && b.hp > 0;
}

/** Its command post while it is still cut off: what every second wave of the enemy goes for. */
export function heldCore(m: Match): Building | null {
  if (!m.outpost || m.outpost.relieved) return null;
  const b = m.byId.get(m.outpost.core);
  return b?.cat === 'building' && b.hp > 0 ? b : null;
}

const armed = (u: Unit): boolean => {
  const k = UNITS[u.kind];
  return !k.air && !k.worker && k.job !== 'build' && k.weapon.hits !== 'none';
};

const atTheGate = (homes: readonly Building[], u: Unit): boolean =>
  u.side === 0 && !u.held && u.hp > 0 && u.inside === 0 && armed(u) &&
  homes.some((b) => Math.hypot(b.x - u.x, b.y - u.y) - b.size / 2 <= CONTACT_REACH);

/** Everything that is left of it is the commander's. */
function handOver(m: Match, o: OutpostState): void {
  o.relieved = true;
  for (const t of [...m.units, ...m.buildings]) t.held = false;
  m.minerals[0] += o.minerals;
  m.fuel[0] += o.fuel;
  m.events.push({ type: 'relieved', side: 0, x: o.x, y: o.y });
}

/** Four times a second: has somebody of ours come to its gate? */
export function stepOutpost(m: Match): void {
  const o = m.outpost;
  if (!o || o.relieved || m.tick % 5 !== 0) return;
  const homes = m.buildings.filter((b) => b.held && b.hp > 0);
  if (homes.length > 0 && m.units.some((u) => atTheGate(homes, u))) handOver(m, o);
}
