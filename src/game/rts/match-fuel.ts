import { BUILDINGS, FUEL_CARRY, haulOf, PUMP_TIME, UNITS } from '../../data/rts/match-kinds';
import { isUnit, isVent, type Building, type Match, type Order, type Unit, type Vent } from './match';
import { footprintClear, steerTo } from './match-move';
import { extractorOn, rectDist } from './match-sites';

export { extractorOn, ventAt } from './match-sites';

// Fuel (doc 133): vents, the extractors on them, and workers pumping one at a time and carrying fuel home. Also the
// drop-off every gatherer goes back to.

const REACH = 0.3;

type GatherOrder = Extract<Order, { type: 'gather' }>;

/** The nearest finished building of the unit's side that takes what workers bring. */
export function dropOff(m: Match, u: Unit): Building | null {
  let best: Building | null = null;
  let bestD = Infinity;
  for (const b of m.buildings) {
    const d = rectDist(u.x, u.y, b);
    if (b.side === u.side && b.done && b.hp > 0 && BUILDINGS[b.kind].dropOff && d < bestD) [best, bestD] = [b, d];
  }
  return best;
}

/** Hands over what the worker carries. */
export function deliver(m: Match, u: Unit): void {
  const got = u.carry * m.income[u.side]; // the Brutal hive's bonus (doc 141)
  if (u.carryFuel) m.fuel[u.side] += got;
  else m.minerals[u.side] += got;
  [u.carry, u.carryFuel] = [0, false];
}

/** Someone else works the pump right now. */
function busy(m: Match, v: Vent, u: Unit): boolean {
  if (v.miner === 0 || v.miner === u.id) return false;
  const o = m.byId.get(v.miner);
  return isUnit(o) && o.hp > 0 && o.order.type === 'gather' && o.order.patch === v.id && o.order.phase === 'mine';
}

/** A worker on a vent: to the pump, a turn at it, then home with the fuel. False when it is not a vent. */
export function stepPump(m: Match, u: Unit, o: GatherOrder, dt: number): boolean {
  const v = m.byId.get(o.patch);
  if (!isVent(v)) return false;
  const pump = extractorOn(m, v);
  if (o.phase === 'back') return false;
  if (!pump || pump.side !== u.side || v.amount <= 0) {
    if (v.miner === u.id) v.miner = 0;
    u.order = { type: 'idle' };
    return true;
  }
  if (o.phase === 'go') {
    if (rectDist(u.x, u.y, pump) - UNITS[u.kind].radius > REACH) steerTo(m, u, pump.x, pump.y, dt, footprintClear(pump.size));
    else if (pump.done && !busy(m, v, u)) [v.miner, o.phase, o.t] = [u.id, 'mine', PUMP_TIME * haulOf(u.kind)];
    return true;
  }
  if (o.phase !== 'mine') return false;
  o.t -= dt;
  if (o.t > 0) return true;
  [u.carry, u.carryFuel] = [Math.min(FUEL_CARRY * haulOf(u.kind), v.amount), true];
  v.amount -= u.carry;
  [v.miner, o.phase] = [0, 'back'];
  return true;
}
