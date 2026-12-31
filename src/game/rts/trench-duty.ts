import { UNITS } from '../../data/rts/match-kinds';
import { mainKind } from '../../data/rts/families';
import { angleOf, turnToward } from './facing';
import type { Building, Match, Order, Unit } from './match-types';
import { orderGroup, steerTo } from './match-move';
import { reset } from './match-orders-kit';

// Trench duty (doc 252), pure: infantry sent into a trench spreads over its cells, one squad a cell, stays down in it,
// holds it (nobody runs after an enemy) and climbs out only on an order. Standing in a trench gave cover before (doc
// 129); dug in it is a little better still.

type ManOrder = Extract<Order, { type: 'man' }>;

/** The share of a ranged hit a dug-in squad takes; just standing in the trench is 0.5. */
export const DUG_COVER = 0.4;
/** How far a squad looks for a trench when the panel's button sends it (cells). */
export const TRENCH_NEAR = 14;
const IN = 0.12; // cells from the cell's middle: it is in
const OUT = 1.7; // cells it steps back when it climbs out
const TURN = 6; // radians a second

/** Who fits into a trench: whoever goes on foot and is not large. */
export const fitsTrench = (u: Unit): boolean =>
  u.side === 0 && u.hp > 0 && u.inside === 0 && !UNITS[u.kind].vehicle && !UNITS[u.kind].air && !UNITS[u.kind].large;

const trenchAt = (m: Match, id: number): Building | null => {
  const b = m.byId.get(id);
  return b?.cat === 'building' && b.kind === 'trench' && b.side === 0 && b.done && b.hp > 0 ? b : null;
};

/** The trench cell a unit is down in now, or null. */
export function dugIn(m: Pick<Match, 'byId'>, u: Unit): Building | null {
  if (u.order.type !== 'man') return null;
  const b = m.byId.get(u.order.trench);
  return b?.cat === 'building' && Math.hypot(b.x - u.x, b.y - u.y) <= IN ? b : null;
}

/** A trench's cells from the one tapped outward (cells that touch, corners too), without those other squads hold. */
export function freeCells(m: Match, from: Building, units: readonly Unit[]): Building[] {
  const own = new Set(units.map((u) => u.id));
  const held = new Set<number>();
  for (const u of m.units) if (u.order.type === 'man' && !own.has(u.id)) held.add(u.order.trench);
  const all = m.buildings.filter((b) => trenchAt(m, b.id) !== null);
  const [out, seen] = [[from], new Set([from.id])];
  for (const at of out) {
    const next = all.filter((b) => !seen.has(b.id) && Math.abs(b.cx - at.cx) <= 1 && Math.abs(b.cy - at.cy) <= 1);
    for (const b of next.sort((p, q) => Math.hypot(p.cx - from.cx, p.cy - from.cy) - Math.hypot(q.cx - from.cx, q.cy - from.cy))) {
      seen.add(b.id);
      out.push(b);
    }
  }
  return out.filter((b) => !held.has(b.id));
}

/** Sends infantry into the trench a cell of which is `id`, each squad to the nearest of its free cells; whoever finds no
 * place, or does not fit, comes along and waits behind it. */
export function manTrench(m: Match, units: readonly Unit[], id: number): 'kind' | null {
  const from = trenchAt(m, id);
  const foot = units.filter(fitsTrench);
  if (!from || foot.length === 0) return 'kind';
  const left = [...foot];
  for (const cell of freeCells(m, from, foot).slice(0, foot.length)) {
    const d = (u: Unit): number => Math.hypot(u.x - cell.x, u.y - cell.y);
    const u = left.reduce((a, b) => (d(b) < d(a) ? b : a));
    left.splice(left.indexOf(u), 1);
    reset(m, u);
    u.order = { type: 'man', trench: cell.id };
  }
  const rest = [...left, ...units.filter((u) => !foot.includes(u))];
  for (const u of rest) reset(m, u);
  const back = behind(m, from.x, from.y);
  orderGroup(m, rest, back.x, back.y, false);
  return null;
}

/** A spot a few steps toward the own headquarters: behind the trench. */
function behind(m: Match, x: number, y: number): { x: number; y: number } {
  const hq = m.buildings.find((b) => b.side === 0 && b.kind === mainKind(m, 0));
  const d = hq ? Math.hypot(hq.x - x, hq.y - y) : 0;
  return hq && d > OUT ? { x: x + ((hq.x - x) / d) * OUT, y: y + ((hq.y - y) / d) * OUT } : { x, y: y + OUT };
}

/** Whoever holds a trench climbs out and stands ready behind it. */
export function leaveTrench(m: Match, units: readonly Unit[]): 'kind' | null {
  const down = units.filter((u) => u.order.type === 'man');
  if (down.length === 0) return 'kind';
  for (const u of down) reset(m, u);
  const [x, y] = [down.reduce((s, u) => s + u.x, 0) / down.length, down.reduce((s, u) => s + u.y, 0) / down.length];
  const back = behind(m, x, y);
  orderGroup(m, down, back.x, back.y, false);
  return null;
}

/** Walks to its cell, gets down, and looks away from the headquarters while there is nothing to shoot at. */
export function stepMan(m: Match, u: Unit, o: ManOrder, dt: number): void {
  const b = trenchAt(m, o.trench);
  if (!b) return void (u.order = { type: 'idle' });
  const d = Math.hypot(b.x - u.x, b.y - u.y);
  if (d > IN) return steerTo(m, u, b.x, b.y, dt);
  [u.x, u.y] = [b.x, b.y];
  const back = behind(m, b.x, b.y);
  u.hull = turnToward(u.hull, angleOf(b.x - back.x, b.y - back.y), TURN * dt);
}

/** The nearest trench with a free cell for these units, for the panel's button. */
export function trenchNear(m: Match, units: readonly Unit[]): Building | null {
  const foot = units.filter((u) => fitsTrench(u) && u.order.type !== 'man');
  const first = foot[0];
  if (!first) return null;
  const held = new Set(m.units.flatMap((u) => (u.order.type === 'man' ? [u.order.trench] : [])));
  let best: Building | null = null;
  let bestD = TRENCH_NEAR;
  for (const b of m.buildings) {
    if (!trenchAt(m, b.id) || held.has(b.id)) continue;
    const d = Math.hypot(b.x - first.x, b.y - first.y);
    if (d < bestD) [best, bestD] = [b, d];
  }
  return best;
}
