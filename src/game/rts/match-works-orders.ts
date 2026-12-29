import { buildsOf } from '../../data/rts/families';
import { BUILDINGS, builds, UNITS, type BuildingKind, type Side } from '../../data/rts/match-kinds';
import type { ResearchKind } from '../../data/rts/research';
import { addBuilding, isBuilding, isUnit, setCells, type Building, type Match, type Refusal, type Unit } from './match';
import { lack, pay, priceOf } from './match-cost';
import { canEnter } from './match-defence';
import { own, ownBuilding, reset } from './match-orders-kit';
import { canPlace, LINE_MAX } from './match-sites';
import { cancelResearch, locked, startResearch } from './match-tech';
import { mendable } from './match-works';

// The builders' and the buildings' orders (docs 129, 134, 167): lines of defences, bunkers, repairs, research.

/** Puts up sites for a line of fences, walls, sandbags or trenches at once, paid at once, as far as the minerals go;
 * the builders share them out and go on from one to the next (doc 129). */
export function buildLine(m: Match, side: Side, ids: readonly number[], kind: BuildingKind, cells: readonly (readonly [number, number])[]): Refusal | null {
  const workers = own(m, side, ids).filter((u) => builds(u.kind));
  const s = BUILDINGS[kind];
  if (workers.length === 0 || !s.line || !buildsOf(m, side).includes(kind)) return 'kind';
  if (locked(m, side, kind)) return 'locked';
  const price = priceOf(kind);
  const short = lack(m, side, price);
  if (short) return short;
  const sites: Building[] = [];
  for (const [cx, cy] of cells.slice(0, LINE_MAX)) {
    if (lack(m, side, price) || !canPlace(m, side, kind, cx, cy)) continue;
    pay(m, side, price);
    sites.push(addBuilding(m, side, kind, cx, cy, false));
  }
  if (sites.length === 0) return 'place';
  workers.forEach((u, i) => {
    const b = sites[Math.floor((i * sites.length) / workers.length)] ?? sites[0];
    if (!b) return;
    reset(m, u);
    u.order = { type: 'build', kind: b.kind, cx: b.cx, cy: b.cy, site: b.id, paid: false };
  });
  return null;
}

/** Infantry into a bunker or an own infantry carrier (doc 189). */
export function enter(m: Match, units: Unit[], bunker: number): Refusal | null {
  const b = m.byId.get(bunker);
  const bunkered = isBuilding(b) && b.done && BUILDINGS[b.kind].holds;
  const carried = isUnit(b) && b.inside === 0 && (UNITS[b.kind].holds ?? 0) > 0;
  if (!b || (!bunkered && !carried) || (b.cat !== 'unit' && b.cat !== 'building')) return 'kind';
  for (const u of units) {
    if (!canEnter(u) || u.side !== b.side || u === b) continue;
    reset(m, u);
    u.order = { type: 'enter', bunker };
  }
  return null;
}

/** Builders mend a damaged own building or ground vehicle (doc 167). */
export function repair(m: Match, units: Unit[], target: number): Refusal | null {
  const b = m.byId.get(target);
  const house = isBuilding(b) && b.done && b.hp < BUILDINGS[b.kind].hp;
  const car = isUnit(b) && mendable(b.kind) && b.hp < UNITS[b.kind].hp;
  if (!b || (!house && !car) || (b.cat !== 'unit' && b.cat !== 'building')) return 'kind';
  for (const u of units) {
    if (!builds(u.kind) || u.side !== b.side || u === b) continue;
    reset(m, u);
    u.order = { type: 'repair', target };
  }
  return null;
}

export function research(m: Match, side: Side, id: number, kind: ResearchKind): Refusal | null {
  const b = ownBuilding(m, side, id);
  return b ? startResearch(m, b, kind) : 'kind';
}

export function stopResearch(m: Match, side: Side, id: number): Refusal | null {
  const b = ownBuilding(m, side, id);
  if (!b || b.research === null) return 'kind';
  cancelResearch(m, b);
  return null;
}

/** The share of a site's price that comes back when it is taken down (doc 231). */
export const SITE_REFUND = 0.75;

/** Takes an unfinished building down: the ground is free again, its crew stops, most of the price comes back. */
export function scrap(m: Match, side: Side, id: number): Refusal | null {
  const b = ownBuilding(m, side, id);
  if (!b || b.done) return 'kind';
  for (const u of m.units) if (u.order.type === 'build' && u.order.site === id) reset(m, u);
  m.byId.delete(id);
  m.buildings = m.buildings.filter((x) => x !== b);
  const s = BUILDINGS[b.kind];
  if (s.solid && !s.onVent) setCells(m, b.cx, b.cy, b.size, false); // a vent stays blocked under its pump
  pay(m, side, priceOf(b.kind), -SITE_REFUND);
  return null;
}
