import { BUILDINGS, UNITS, type UnitKind } from '../../data/rts/match-kinds';
import { isBuilding, isUnit, type Building, type Match, type Order, type Unit } from './match';
import { footprintClear, steerTo } from './match-move';
import { edgeDist, rectDist } from './match-sites';
import { siteNear } from './site-help';

// Builders' other work (docs 129, 167): repairing damaged buildings and the commander's ground vehicles, going on with
// the next unfinished site nearby (so a line of walls gets built one cell after another), and the pioneers' own mending
// while they stand idle.

const REACH = 0.3;
const NEXT_SITE = 6; // cells
const REPAIR_PRICE = 0.25; // of the price, for a repair from nothing to full
const REPAIR_MIN = 10; // hit points a second
const VEHICLE_RATE = 8; // hit points a second on a vehicle (doc 167)
/** Idle pioneers mend what is this close, while no enemy is this close to them (doc 167). */
export const MEND_REACH = 6;

/** After a site or a repair: the nearest unfinished own site within a few cells, else idle. */
export function nextSite(m: Match, u: Unit): void {
  const best = siteNear(m, u, NEXT_SITE);
  u.order = best ? { type: 'build', kind: best.kind, cx: best.cx, cy: best.cy, site: best.id, paid: false } : { type: 'idle' };
}

/** How many hit points a second a builder mends on a building, and what one hit point costs. */
export function repairRate(kind: keyof typeof BUILDINGS): { hp: number; price: number } {
  const s = BUILDINGS[kind];
  return { hp: Math.max(REPAIR_MIN, s.hp / s.time), price: (s.cost * REPAIR_PRICE) / s.hp };
}

/** The same for a vehicle (doc 167). */
export function vehicleRate(kind: UnitKind): { hp: number; price: number } {
  const s = UNITS[kind];
  return { hp: VEHICLE_RATE, price: (s.cost * REPAIR_PRICE) / s.hp };
}

/** A ground vehicle a pioneer may mend (fliers are not mended, doc 167). */
export const mendable = (kind: UnitKind): boolean => UNITS[kind].vehicle && !UNITS[kind].air;

/** What a repair order works on while it still needs mending: a done, damaged building or a damaged ground vehicle. */
function repairTarget(m: Match, id: number): Building | Unit | null {
  const t = m.byId.get(id);
  if (isBuilding(t)) return t.hp > 0 && t.done && t.hp < BUILDINGS[t.kind].hp ? t : null;
  if (isUnit(t)) return t.hp > 0 && t.inside === 0 && mendable(t.kind) && t.hp < UNITS[t.kind].hp ? t : null;
  return null;
}

/** Walks to a damaged own building or vehicle and mends it, paying as it goes; stops when it is whole or the minerals
 * run out. */
export function stepRepair(m: Match, u: Unit, o: Extract<Order, { type: 'repair' }>, dt: number): void {
  const t = repairTarget(m, o.target);
  if (!t || t.side !== u.side) return nextSite(m, u);
  const r = UNITS[u.kind].radius;
  if (isBuilding(t) && rectDist(u.x, u.y, t) - r > REACH + 0.3) return steerTo(m, u, t.x, t.y, dt, footprintClear(t.size));
  if (isUnit(t) && edgeDist(u, t) > REACH + 0.3) return steerTo(m, u, t.x, t.y, dt, UNITS[t.kind].radius + r);
  const { hp, price } = isBuilding(t) ? repairRate(t.kind) : vehicleRate(t.kind);
  const full = isBuilding(t) ? BUILDINGS[t.kind].hp : UNITS[t.kind].hp;
  const amount = Math.min(hp * dt, full - t.hp);
  if (m.minerals[u.side] < amount * price) {
    m.events.push({ type: 'refused', side: u.side, reason: 'cost' });
    return void (u.order = { type: 'idle' });
  }
  m.minerals[u.side] -= amount * price;
  t.hp += amount;
}

const foeNear = (m: Match, side: number, x: number, y: number): boolean =>
  m.units.some((o) => o.side !== side && o.hp > 0 && o.inside === 0 && Math.hypot(o.x - x, o.y - y) < MEND_REACH);

/** The most damaged own building or ground vehicle within reach of an idle pioneer, by share of health left. */
function mostHurt(m: Match, u: Unit): Building | Unit | null {
  let best: Building | Unit | null = null;
  let bestShare = 1;
  const consider = (t: Building | Unit, share: number, d: number): void => {
    if (d <= MEND_REACH && share < bestShare && !foeNear(m, u.side, t.x, t.y)) [best, bestShare] = [t, share];
  };
  for (const b of m.buildings) {
    if (b.side === u.side && repairTarget(m, b.id)) consider(b, b.hp / BUILDINGS[b.kind].hp, rectDist(u.x, u.y, b));
  }
  for (const v of m.units) {
    if (v.side === u.side && v !== u && repairTarget(m, v.id)) consider(v, v.hp / UNITS[v.kind].hp, edgeDist(u, v));
  }
  return best;
}

/** The player's idle pioneers go on with a site left standing near them (doc 251). */
function takeUp(m: Match, u: Unit): boolean {
  const site = u.side === 0 ? siteNear(m, u, MEND_REACH) : null;
  if (!site || foeNear(m, u.side, site.x, site.y)) return false;
  u.order = { type: 'build', kind: site.kind, cx: site.cx, cy: site.cy, site: site.id, paid: false };
  return true;
}

/** Idle pioneers (builders only, doc 167) go on with a site, else mend the most damaged thing near them, while no enemy
 * is close to them or it. */
export function mendIdle(m: Match): void {
  for (const u of m.units) {
    if (u.hp <= 0 || u.inside !== 0 || u.order.type !== 'idle' || UNITS[u.kind].job !== 'build') continue;
    if (foeNear(m, u.side, u.x, u.y) || takeUp(m, u) || m.minerals[u.side] < 1) continue;
    const t = mostHurt(m, u);
    if (t) u.order = { type: 'repair', target: t.id };
  }
}
