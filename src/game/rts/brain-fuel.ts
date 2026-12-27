import { BUILDINGS, PUMP_CREW, UNITS, type BuildingKind, type Side } from '../../data/rts/match-kinds';
import type { Match, Unit, Vent } from './match';
import { canPay, priceOf } from './match-cost';
import { issue } from './match-orders';
import { extractorOn } from './match-sites';
import { buildingsOf, mainOf, unitsOf } from './brain-kit';

// Fuel chores for brains (docs 133, 137): put an extractor on a free vent near home and keep three workers on each.

const HOME_REACH = 12; // cells from a drop-off a vent may be

/** The side's extractors standing or growing, plus those a worker is on its way to start. */
export function extractorsOf(m: Match, side: Side): number {
  const planned = unitsOf(m, side).filter((u) => u.order.type === 'build' && u.order.site === 0 && BUILDINGS[u.order.kind].onVent);
  return buildingsOf(m, side).filter((b) => BUILDINGS[b.kind].onVent).length + planned.length;
}

/** The free vent with fuel nearest the main building, near a drop-off. */
export function freeVent(m: Match, side: Side): Vent | null {
  const home = mainOf(m, side);
  if (!home) return null;
  const drops = buildingsOf(m, side).filter((b) => b.done && BUILDINGS[b.kind].dropOff);
  const taken = new Set(unitsOf(m, side).flatMap((u) => (u.order.type === 'build' && u.order.site === 0 ? [`${u.order.cx},${u.order.cy}`] : [])));
  let best: Vent | null = null;
  let bestD = Infinity;
  for (const v of m.vents) {
    if (v.amount <= 0 || extractorOn(m, v) || taken.has(`${v.cx},${v.cy}`)) continue;
    if (!drops.some((b) => Math.hypot(b.x - v.x, b.y - v.y) < HOME_REACH)) continue;
    const d = Math.hypot(v.x - home.x, v.y - home.y);
    if (d < bestD) [best, bestD] = [v, d];
  }
  return best;
}

/** Starts an extractor on the nearest free vent with a mining worker. True if the order went through. */
export function tapVent(m: Match, side: Side, kind: BuildingKind): boolean {
  const v = freeVent(m, side);
  if (!v || !canPay(m, side, priceOf(kind))) return false;
  const workers = unitsOf(m, side).filter((u) => UNITS[u.kind].worker && u.order.type === 'gather' && u.carry === 0);
  const worker = workers.sort((a, b) => Math.hypot(a.x - v.x, a.y - v.y) - Math.hypot(b.x - v.x, b.y - v.y))[0];
  return worker !== undefined && issue(m, side, { type: 'build', id: worker.id, kind, cx: v.cx, cy: v.cy }) === null;
}

const onVent = (u: Unit, v: Vent): boolean => u.order.type === 'gather' && u.order.patch === v.id;
const mining = (m: Match, u: Unit): boolean =>
  u.order.type === 'gather' && u.carry === 0 && !m.vents.some((v) => v.id === (u.order.type === 'gather' ? u.order.patch : 0));

/** Keeps PUMP_CREW workers on each finished extractor with fuel left: idle ones first, then miners carrying nothing. */
export function crewPumps(m: Match, side: Side): void {
  for (const v of m.vents) {
    const pump = extractorOn(m, v);
    if (!pump || pump.side !== side || !pump.done || v.amount <= 0) continue;
    const workers = unitsOf(m, side).filter((u) => UNITS[u.kind].worker);
    const crew = workers.filter((u) => onVent(u, v)).length;
    if (crew >= PUMP_CREW) continue;
    const near = (a: Unit, b: Unit): number => Math.hypot(a.x - v.x, a.y - v.y) - Math.hypot(b.x - v.x, b.y - v.y);
    const idle = workers.filter((u) => u.order.type === 'idle' || u.order.type === 'stop').sort(near);
    const pick = [...idle, ...workers.filter((u) => mining(m, u)).sort(near)].slice(0, PUMP_CREW - crew);
    if (pick.length > 0) issue(m, side, { type: 'gather', ids: pick.map((u) => u.id), patch: v.id });
  }
}
