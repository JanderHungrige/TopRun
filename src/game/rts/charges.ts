import { BUILDINGS, UNITS, type Side } from '../../data/rts/match-kinds';
import { isBuilding, type Building, type Match, type Refusal, type Unit } from './match';
import { footprintClear, steerTo } from './match-move';
import { edgeDist } from './match-sites';
import type { ChargeOrder } from './raid-types';

// Demolition charges (doc 196), pure: the commando team walks to an enemy building's edge holding its fire, plants a
// charge in PLANT seconds and walks free; the fuse burns FUSE seconds and the charge tears out a share of the
// building's full hit points, past its armour and shield. A team has its next charge RECHARGE seconds later.

export const PLANT = 4;
export const FUSE = 5;
export const RECHARGE = 30;
export const SHARE = 0.4;
export const MIN_BLAST = 400;
const REACH = 0.3;

/** What a charge does to a building of this kind. */
export const blastOf = (b: Pick<Building, 'kind'>): number => Math.max(MIN_BLAST, SHARE * BUILDINGS[b.kind].hp);

/** The CHARGE command: the side's ready commandos among `units` go to blow up enemy building `target`. */
export function plantCharge(m: Match, side: Side, units: readonly Unit[], target: number): Refusal | null {
  const team = units.filter((u) => u.side === side && u.hp > 0 && u.inside === 0 && UNITS[u.kind].demolishes === true);
  if (team.length === 0) return 'kind';
  const b = m.byId.get(target);
  if (!isBuilding(b) || b.side === side || b.hp <= 0) return 'kind';
  const ready = team.filter((u) => u.charge <= 0);
  if (ready.length === 0) return 'wait';
  for (const u of ready) Object.assign(u, { order: { type: 'charge', target, t: 0 }, target: 0, chosen: false });
  return null;
}

/** The point on a building's footprint nearest a unit: where its charge sits. */
const onEdge = (b: Building, u: Unit): [number, number] =>
  [Math.max(b.cx, Math.min(b.cx + b.size, u.x)), Math.max(b.cy, Math.min(b.cy + b.size, u.y))];

/** A commando at work: to the building's edge, then planting. */
export function stepCharge(m: Match, u: Unit, o: ChargeOrder, dt: number): void {
  const b = m.byId.get(o.target);
  if (!isBuilding(b) || b.hp <= 0) return void (u.order = { type: 'idle' });
  if (edgeDist(u, b) > REACH) return steerTo(m, u, b.x, b.y, dt, footprintClear(b.size));
  o.t += dt;
  if (o.t < PLANT) return;
  const [x, y] = onEdge(b, u);
  m.charges.push({ side: u.side, target: b.id, x, y, left: FUSE });
  m.events.push({ type: 'charge', side: u.side, x, y, blast: false });
  u.charge = RECHARGE;
  u.order = { type: 'idle' };
}

/** Burns the fuses down; a charge whose fuse is out goes off on its building, if that still stands. */
export function stepCharges(m: Match, dt: number): void {
  if (m.charges.length === 0) return;
  for (const c of m.charges) c.left -= dt;
  const due = m.charges.filter((c) => c.left <= 0);
  if (due.length === 0) return;
  m.charges = m.charges.filter((c) => c.left > 0);
  for (const c of due) {
    const b = m.byId.get(c.target);
    if (!isBuilding(b) || b.hp <= 0) continue;
    b.hp -= blastOf(b);
    m.events.push({ type: 'charge', side: c.side, x: c.x, y: c.y, blast: true });
  }
}

/** The seconds until the readiest commando among `units` has a charge (0 = ready), or null without one. */
export function chargeWait(units: readonly Unit[]): number | null {
  const team = units.filter((u) => UNITS[u.kind].demolishes === true);
  return team.length === 0 ? null : Math.max(0, Math.min(...team.map((u) => u.charge)));
}
