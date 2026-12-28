import type { WaveParams as HiveParams } from '../../data/rts/difficulty';
import { mainKind } from '../../data/rts/families';
import { BUILDINGS, type Side } from '../../data/rts/match-kinds';
import type { Match } from './match';
import type { Price } from './match-cost';
import { buildNear, countWithPlanned, mainOf } from './brain-kit';

// An enemy family's second main building (docs 141, 158): from its time, at the nearest mineral field no drop-off serves.

const SIDE = 1;
const SERVED = 10; // cells: a patch this close to a drop-off is someone's
const FIELD = 6; // cells round the nearest free patch that count as its field
const mainCost = (m: Match): number => BUILDINGS[mainKind(m, SIDE)].cost;

/** The middle of the free mineral field nearest the side's main building. */
export function expansionSpot(m: Match, side: Side): { x: number; y: number } | null {
  const home = mainOf(m, side);
  if (!home) return null;
  const drops = m.buildings.filter((b) => b.hp > 0 && BUILDINGS[b.kind].dropOff);
  const free = m.patches.filter((p) => p.amount > 0 && !drops.some((b) => Math.hypot(b.x - p.x, b.y - p.y) < SERVED));
  let near = free[0];
  for (const p of free) if (near && Math.hypot(p.x - home.x, p.y - home.y) < Math.hypot(near.x - home.x, near.y - home.y)) near = p;
  if (!near) return null;
  const centre = near;
  const field = free.filter((p) => Math.hypot(p.x - centre.x, p.y - centre.y) < FIELD);
  return { x: field.reduce((s, p) => s + p.x, 0) / field.length, y: field.reduce((s, p) => s + p.y, 0) / field.length };
}

/** Whether the second hive is due and not yet planned (the nests then save for it). */
export const expandDue = (m: Match, p: HiveParams): boolean =>
  p.expandAt !== null && m.time >= p.expandAt && countWithPlanned(m, SIDE, mainKind(m, SIDE)) < 2;

/** What the hive keeps back for its second hive while it is due. */
export const expandSaving = (m: Match, p: HiveParams): number => (expandDue(m, p) ? mainCost(m) : 0);

/** Starts the second hive once it is due and can be paid on top of what the hive keeps back. */
export function expand(m: Match, p: HiveParams, keep: Price): void {
  if (!expandDue(m, p) || m.minerals[SIDE] < mainCost(m) + keep.cost) return;
  const spot = expansionSpot(m, SIDE);
  if (spot) buildNear(m, SIDE, mainKind(m, SIDE), spot);
}
