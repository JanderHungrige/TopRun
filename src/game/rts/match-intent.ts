import { BUILDINGS, builds, gathers, UNITS, type BuildingKind, type Side, type UnitKind } from '../../data/rts/match-kinds';
import { isBuilding, isUnit, type Building, type Match, type Thing, type Unit, type Wreck } from './match';
import { explored, seesThing } from './fog';
import { canEnter } from './match-defence';
import { fitsTrench } from './trench-duty';
import type { Command } from './match-orders';
import { lack, priceOf } from './match-cost';
import { buildersOf, siteUnder } from './site-help';
import { canPlace, extractorOn, LINE_MAX, lineCells, ventAt } from './match-sites';

// What a tap or a box means in a match (docs 127, 132): pure, so the scene only turns gestures into world points.
// Things stand up from their ground point in the angled view, so their hit areas reach a little north of it; a glider
// is drawn higher still, above its shadow.

const UNIT_PICK = 0.4; // cells beyond a unit's radius
const UNIT_RISE = 0.3; // cells: a unit's middle is north of its ground point
const BUILDING_RISE = 1; // cells of a building drawn north of its footprint
/** Cells north of its shadow a flier is drawn (and picked). */
export const AIR_RISE = 1.4;

export type Intent =
  | { type: 'select'; ids: number[] }
  | { type: 'order'; command: Command }
  | { type: 'none' };

/** Whether the commander may pick a thing: its own, or an enemy it sees (a building also as it remembers it). */
const pickable = (m: Match, t: Unit | Building): boolean =>
  t.side === 0 || seesThing(m, 0, t) || (t.cat === 'building' && m.memory[0].has(t.id));

/** A wreck the commander has found (doc 157). */
const seenWreck = (m: Match, w: Wreck): boolean => !m.fog || explored(m, 0, w.x, w.y);

/** What lies under a world point for the commander: the nearest unit, else a building, else a patch, vent or wreck. */
export function thingAt(m: Match, x: number, y: number): Thing | null {
  let best: Unit | null = null;
  let bestD = Infinity;
  for (const u of m.units) {
    const d = Math.hypot(u.x - x, u.y - UNIT_RISE - (UNITS[u.kind].air ? AIR_RISE : 0) - y);
    if (u.hp > 0 && u.inside === 0 && d < UNITS[u.kind].radius + UNIT_PICK && d < bestD && pickable(m, u)) [best, bestD] = [u, d];
  }
  if (best) return best;
  const b = m.buildings.find((o) => x >= o.cx && x <= o.cx + o.size && y >= o.cy - BUILDING_RISE && y <= o.cy + o.size &&
    pickable(m, o));
  if (b) return b;
  const p = m.patches.find((q) => Math.hypot(q.x - x, q.y - 0.2 - y) < 0.75);
  const vent = m.vents.find((v) => x >= v.cx && x <= v.cx + v.size && y >= v.cy - 0.3 && y <= v.cy + v.size);
  return p ?? vent ?? m.wrecks.find((w) => Math.hypot(w.x - x, w.y - 0.2 - y) < 0.8 && seenWreck(m, w)) ?? null;
}

/** Own units whose ground point lies in the box; own buildings in it when it holds no units. */
export function boxSelect(m: Match, side: Side, x0: number, y0: number, x1: number, y1: number): number[] {
  const [ax, bx] = [Math.min(x0, x1), Math.max(x0, x1)];
  const [ay, by] = [Math.min(y0, y1), Math.max(y0, y1)];
  const inside = (x: number, y: number): boolean => x >= ax && x <= bx && y >= ay && y <= by;
  const units = m.units.filter((u) => u.side === side && u.hp > 0 && u.inside === 0 && !u.held && inside(u.x, u.y)).map((u) => u.id);
  if (units.length > 0) return units;
  return m.buildings.filter((b) => b.side === side && !b.held && inside(b.x, b.y)).map((b) => b.id);
}

/** Own units of a kind inside a world rectangle (a double tap: all of that kind on screen). */
export function sameKind(m: Match, side: Side, kind: UnitKind, x0: number, y0: number, x1: number, y1: number): number[] {
  return m.units.filter((u) => u.side === side && u.kind === kind && u.hp > 0 && u.inside === 0 && !u.held && u.x >= x0 && u.x <= x1 &&
    u.y >= y0 && u.y <= y1).map((u) => u.id);
}

/** The top-left cell of a building of this kind centred on a world point. */
export function siteAt(kind: BuildingKind, x: number, y: number): { cx: number; cy: number } {
  const size = BUILDINGS[kind].size;
  return { cx: Math.round(x - size / 2), cy: Math.round(y - size / 2) };
}

function ownUnits(m: Match, side: Side, ids: readonly number[]): Unit[] {
  return ids.map((id) => m.byId.get(id)).filter((t): t is Unit => isUnit(t) && t.side === side && t.hp > 0 && t.inside === 0 && !t.held);
}

export interface LinePlan {
  cells: { cx: number; cy: number; ok: boolean }[];
  /** Sites that would be put up: the open cells, as far as the minerals go. */
  count: number;
  cost: number;
}

/** What a line of fences, walls, sandbags or trenches from one cell to another would be (doc 132). */
export function linePlan(m: Match, side: Side, kind: BuildingKind, from: { cx: number; cy: number },
  to: { cx: number; cy: number }): LinePlan {
  const price = priceOf(kind).cost;
  const money = m.minerals[side];
  let count = 0;
  const cells = lineCells(from.cx, from.cy, to.cx, to.cy).slice(0, LINE_MAX).map(([cx, cy]) => {
    const ok = canPlace(m, side, kind, cx, cy) && money >= price * (count + 1) && lack(m, side, priceOf(kind)) !== 'fuel';
    if (ok) count += 1;
    return { cx, cy, ok };
  });
  return { cells, count, cost: count * price };
}

/** A tap on an own building with units selected: builders mend damage, gatherers pump a finished
 * pump; infantry goes down into a trench (doc 252), and (builders too, unless only builders and the bunker is damaged) into a
 * bunker. Null when it means
 * nothing for them. */
function ownBuildingOrder(m: Match, units: Unit[], b: Building): Intent | null {
  const engineers = units.filter((u) => builds(u.kind)).map((u) => u.id);
  const s = BUILDINGS[b.kind];
  const mend = b.done && b.hp < s.hp && engineers.length > 0;
  if (b.done && b.kind === 'trench' && units.some(fitsTrench)) return { type: 'order', command: { type: 'man', ids: units.map((u) => u.id), trench: b.id } };
  if (mend && engineers.length === units.length) return { type: 'order', command: { type: 'repair', ids: engineers, target: b.id } };
  const vent = s.onVent && b.done ? ventAt(m, b.cx, b.cy) : null;
  const workers = units.filter((u) => gathers(u.kind)).map((u) => u.id);
  if (vent && workers.length > 0) return { type: 'order', command: { type: 'gather', ids: workers, patch: vent.id } };
  const walkers = units.filter(canEnter).map((u) => u.id);
  if (b.done && s.holds && walkers.length > 0) return { type: 'order', command: { type: 'enter', ids: walkers, bunker: b.id } };
  return mend ? { type: 'order', command: { type: 'repair', ids: engineers, target: b.id } } : null;
}

/** A tap on an own infantry carrier with infantry selected puts them in (doc 189). */
function carrierOrder(side: Side, units: Unit[], hit: Unit): Intent | null {
  const walkers = units.filter((u) => u !== hit && canEnter(u)).map((u) => u.id);
  if (hit.side !== side || !UNITS[hit.kind].holds || walkers.length === 0) return null;
  return { type: 'order', command: { type: 'enter', ids: walkers, bunker: hit.id } };
}

/** A tap on an own damaged ground vehicle with only builders selected mends it (doc 167). */
function vehicleMend(side: Side, units: Unit[], hit: Unit): Intent | null {
  const fits = hit.side === side && UNITS[hit.kind].vehicle && !UNITS[hit.kind].air && hit.hp < UNITS[hit.kind].hp;
  if (!fits || units.length === 0 || !units.every((u) => builds(u.kind) && u !== hit)) return null;
  return { type: 'order', command: { type: 'repair', ids: units.map((u) => u.id), target: hit.id } };
}

/** A tap on an own unfinished site with builders selected: they go on with it, whatever stands beside or before it (doc
 * 251). A unit above its footprint, or an enemy anywhere, is meant itself. */
function siteOrder(m: Match, side: Side, ids: readonly number[], hit: Thing | null, x: number, y: number): Intent | null {
  const builders = buildersOf(m, side, ids);
  const site = builders.length > 0 ? siteUnder(m, side, x, y) : null;
  const foe = (hit?.cat === 'unit' || hit?.cat === 'building') && hit.side !== side;
  if (!site || foe || (hit?.cat === 'unit' && y < site.cy)) return null;
  return { type: 'order', command: { type: 'resume', ids: builders, site: site.id } };
}

function ownBuilding(m: Match, side: Side, ids: readonly number[]): Building | null {
  const t = ids.length === 1 ? m.byId.get(ids[0] ?? 0) : undefined;
  return isBuilding(t) && t.side === side && !t.held ? t : null;
}

function unitOrder(m: Match, side: Side, units: Unit[], hit: Thing | null, x: number, y: number, attack: boolean): Intent {
  const ids = units.map((u) => u.id);
  if ((hit?.cat === 'unit' || hit?.cat === 'building') && hit.side !== side) {
    return { type: 'order', command: { type: 'attack', ids, target: hit.id } };
  }
  const pumpable = hit?.cat === 'vent' && extractorOn(m, hit)?.side === side;
  const loot = hit?.cat === 'wreck' && units.some((u) => gathers(u.kind));
  if (hit?.cat === 'patch' || pumpable || loot) return { type: 'order', command: { type: 'gather', ids, patch: hit.id } };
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
  const goOn = o.attack ? null : siteOrder(m, side, selected, hit, x, y);
  if (goOn) return goOn;
  const held = (hit?.cat === 'building' || hit?.cat === 'unit') && hit.held; // the cut-off outpost's: a place to go to (doc 262)
  const work = hit?.cat === 'building' && hit.side === side && !held && !o.attack ? ownBuildingOrder(m, units, hit) : null;
  if (work) return work;
  const mend = hit?.cat === 'unit' && !held && !o.attack ? (vehicleMend(side, units, hit) ?? carrierOrder(side, units, hit)) : null;
  if (mend) return mend;
  // With units chosen, an own camo net under the tap, or for vehicles a trench, is ground to go to (docs 149, 183), not a pick.
  const flat = units.length > 0 && (held || (hit?.cat === 'building' && !BUILDINGS[hit.kind].solid));
  const own = !flat && (hit?.cat === 'unit' || hit?.cat === 'building') && hit?.side === side;
  if (own && hit && !o.command && !o.attack) return { type: 'select', ids: [hit.id] };
  if (units.length > 0) return unitOrder(m, side, units, own ? null : hit, x, y, o.attack);
  const b = ownBuilding(m, side, selected);
  if (b && BUILDINGS[b.kind].trains.length > 0) {
    const patch = hit?.cat === 'patch' || hit?.cat === 'vent' ? hit.id : 0;
    return { type: 'order', command: { type: 'rally', id: b.id, x, y, patch } };
  }
  if (hit && !o.command) return { type: 'select', ids: [hit.id] };
  return { type: 'none' };
}
