import { BUILDINGS, UNITS } from '../../data/rts/match-kinds';
import { isBuilding, type Match, type Order, type Unit } from './match';
import { footprintClear, steerTo } from './match-move';
import { rectDist } from './match-sites';

// Engineers' other work (doc 129): repairing what is damaged and going on with the next unfinished site nearby, so a
// line of walls gets built one cell after another.

const REACH = 0.3;
const NEXT_SITE = 6; // cells
const REPAIR_PRICE = 0.25; // of the building's price, for a repair from nothing to full
const REPAIR_MIN = 10; // hit points a second

/** After a site or a repair: the nearest unfinished own site within a few cells, else idle. */
export function nextSite(m: Match, u: Unit): void {
  let best = null;
  let bestD = NEXT_SITE;
  for (const b of m.buildings) {
    if (b.side !== u.side || b.done || b.hp <= 0) continue;
    const d = rectDist(u.x, u.y, b);
    if (d < bestD) [best, bestD] = [b, d];
  }
  u.order = best ? { type: 'build', kind: best.kind, cx: best.cx, cy: best.cy, site: best.id, paid: false } : { type: 'idle' };
}

/** How many hit points a second an engineer mends, and what one hit point costs. */
export function repairRate(kind: keyof typeof BUILDINGS): { hp: number; price: number } {
  const s = BUILDINGS[kind];
  return { hp: Math.max(REPAIR_MIN, s.hp / s.time), price: (s.cost * REPAIR_PRICE) / s.hp };
}

/** Walks to a damaged own building and mends it, paying as it goes; stops when it is whole or the minerals run out. */
export function stepRepair(m: Match, u: Unit, o: Extract<Order, { type: 'repair' }>, dt: number): void {
  const b = m.byId.get(o.target);
  if (!isBuilding(b) || b.hp <= 0 || !b.done || b.hp >= BUILDINGS[b.kind].hp) return nextSite(m, u);
  if (rectDist(u.x, u.y, b) - UNITS[u.kind].radius > REACH + 0.3) return steerTo(m, u, b.x, b.y, dt, footprintClear(b.size));
  const { hp, price } = repairRate(b.kind);
  const amount = Math.min(hp * dt, BUILDINGS[b.kind].hp - b.hp);
  if (m.minerals[u.side] < amount * price) {
    m.events.push({ type: 'refused', side: u.side, reason: 'cost' });
    return void (u.order = { type: 'idle' });
  }
  m.minerals[u.side] -= amount * price;
  b.hp += amount;
}
