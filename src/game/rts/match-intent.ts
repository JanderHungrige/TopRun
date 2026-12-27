import { BUILDINGS, UNITS, type BuildingKind, type Side, type UnitKind } from '../../data/rts/match-kinds';
import { isBuilding, isUnit, type Building, type Match, type Thing, type Unit } from './match';
import type { Command } from './match-orders';

// What a tap or a box means in a match (doc 127): pure, so the scene only turns gestures into world points. Things
// stand up from their ground point in the angled view, so their hit areas reach a little north of it.

const UNIT_PICK = 0.4; // cells beyond a unit's radius
const UNIT_RISE = 0.3; // cells: a unit's middle is north of its ground point
const BUILDING_RISE = 1; // cells of a building drawn north of its footprint

export type Intent =
  | { type: 'select'; ids: number[] }
  | { type: 'order'; command: Command }
  | { type: 'none' };

/** What lies under a world point: the nearest unit, else a building, else a patch. */
export function thingAt(m: Match, x: number, y: number): Thing | null {
  let best: Unit | null = null;
  let bestD = Infinity;
  for (const u of m.units) {
    const d = Math.hypot(u.x - x, u.y - UNIT_RISE - y);
    if (u.hp > 0 && d < UNITS[u.kind].radius + UNIT_PICK && d < bestD) [best, bestD] = [u, d];
  }
  if (best) return best;
  const b = m.buildings.find((o) => x >= o.cx && x <= o.cx + o.size && y >= o.cy - BUILDING_RISE && y <= o.cy + o.size);
  if (b) return b;
  return m.patches.find((p) => Math.hypot(p.x - x, p.y - 0.2 - y) < 0.75) ?? null;
}

/** Own units whose ground point lies in the box; own buildings in it when it holds no units. */
export function boxSelect(m: Match, side: Side, x0: number, y0: number, x1: number, y1: number): number[] {
  const [ax, bx] = [Math.min(x0, x1), Math.max(x0, x1)];
  const [ay, by] = [Math.min(y0, y1), Math.max(y0, y1)];
  const inside = (x: number, y: number): boolean => x >= ax && x <= bx && y >= ay && y <= by;
  const units = m.units.filter((u) => u.side === side && u.hp > 0 && inside(u.x, u.y)).map((u) => u.id);
  if (units.length > 0) return units;
  return m.buildings.filter((b) => b.side === side && inside(b.x, b.y)).map((b) => b.id);
}

/** Own units of a kind inside a world rectangle (a double tap: all of that kind on screen). */
export function sameKind(m: Match, side: Side, kind: UnitKind, x0: number, y0: number, x1: number, y1: number): number[] {
  return m.units.filter((u) => u.side === side && u.kind === kind && u.hp > 0 && u.x >= x0 && u.x <= x1 && u.y >= y0 && u.y <= y1)
    .map((u) => u.id);
}

/** The top-left cell of a building of this kind centred on a world point. */
export function siteAt(kind: BuildingKind, x: number, y: number): { cx: number; cy: number } {
  const size = BUILDINGS[kind].size;
  return { cx: Math.round(x - size / 2), cy: Math.round(y - size / 2) };
}

function ownUnits(m: Match, side: Side, ids: readonly number[]): Unit[] {
  return ids.map((id) => m.byId.get(id)).filter((t): t is Unit => isUnit(t) && t.side === side && t.hp > 0);
}

function ownBuilding(m: Match, side: Side, ids: readonly number[]): Building | null {
  const t = ids.length === 1 ? m.byId.get(ids[0] ?? 0) : undefined;
  return isBuilding(t) && t.side === side ? t : null;
}

function unitOrder(side: Side, units: Unit[], hit: Thing | null, x: number, y: number, attack: boolean): Intent {
  const ids = units.map((u) => u.id);
  if (hit && hit.cat !== 'patch' && hit.side !== side) return { type: 'order', command: { type: 'attack', ids, target: hit.id } };
  if (hit?.cat === 'patch') return { type: 'order', command: { type: 'gather', ids, patch: hit.id } };
  return { type: 'order', command: { type: attack ? 'attackMove' : 'move', ids, x, y } };
}

/**
 * What a tap at world (x, y) means with this selection. `attack`: the ATTACK button is armed; `command`: a right
 * click, which orders and never selects.
 */
export function intentAt(m: Match, side: Side, selected: readonly number[], x: number, y: number,
  o: { attack: boolean; command: boolean }): Intent {
  const hit = thingAt(m, x, y);
  const units = ownUnits(m, side, selected);
  const engineers = units.filter((u) => u.kind === 'engineer').map((u) => u.id);
  if (hit?.cat === 'building' && hit.side === side && !hit.done && engineers.length > 0) {
    return { type: 'order', command: { type: 'resume', ids: engineers, site: hit.id } };
  }
  const own = hit && hit.cat !== 'patch' && hit.side === side;
  if (own && !o.command && !o.attack) return { type: 'select', ids: [hit.id] };
  if (units.length > 0) return unitOrder(side, units, own ? null : hit, x, y, o.attack);
  const b = ownBuilding(m, side, selected);
  if (b && BUILDINGS[b.kind].trains.length > 0) {
    const patch = hit?.cat === 'patch' ? hit.id : 0;
    return { type: 'order', command: { type: 'rally', id: b.id, x, y, patch } };
  }
  if (hit && !o.command) return { type: 'select', ids: [hit.id] };
  return { type: 'none' };
}
