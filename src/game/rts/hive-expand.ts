import type { WaveParams as HiveParams } from '../../data/rts/difficulty';
import { mainKind } from '../../data/rts/families';
import { MAPS } from '../../data/rts/maps';
import { BUILDINGS, type Side } from '../../data/rts/match-kinds';
import { other, type Match } from './match';
import type { Price } from './match-cost';
import { buildNear, countWithPlanned, growing, mainOf } from './brain-kit';

// An enemy family's further main buildings (docs 141, 158, 229): the second from its time, then another each time the
// fields it mines run dry, at the nearest mineral field no drop-off serves.

const SIDE = 1;
const SERVED = 10; // cells: a patch this close to a drop-off is someone's
const FIELD = 6; // cells round the nearest free patch that count as its field
/** Minerals left in the fields it mines below which it looks for the next, and the most mains it has at once. */
const DRY = 1500;
const MAINS = 4;
/** Below this it can no longer pay for a wave. */
const BROKE = 200;
const mainCost = (m: Match): number => BUILDINGS[mainKind(m, SIDE)].cost;

/** The middle of the free mineral field nearest the side's main building; a field nearer to the other side's main is
 * theirs, whether they mine it or not — workers sent there die at their towers (doc 229). */
export function expansionSpot(m: Match, side: Side): { x: number; y: number } | null {
  const home = mainOf(m, side);
  if (!home) return null;
  const drops = m.buildings.filter((b) => b.hp > 0 && BUILDINGS[b.kind].dropOff);
  const foe = mainOf(m, other(side));
  const ours = (p: { x: number; y: number }): boolean =>
    !foe || Math.hypot(p.x - home.x, p.y - home.y) < Math.hypot(p.x - foe.x, p.y - foe.y);
  const free = m.patches.filter((p) => p.amount > 0 && ours(p) && !drops.some((b) => Math.hypot(b.x - p.x, b.y - p.y) < SERVED));
  let near = free[0];
  for (const p of free) if (near && Math.hypot(p.x - home.x, p.y - home.y) < Math.hypot(near.x - home.x, near.y - home.y)) near = p;
  if (!near) return null;
  const centre = near;
  const field = free.filter((p) => Math.hypot(p.x - centre.x, p.y - centre.y) < FIELD);
  return { x: field.reduce((s, p) => s + p.x, 0) / field.length, y: field.reduce((s, p) => s + p.y, 0) / field.length };
}

/** Minerals left near the side's finished drop-offs. */
export function mineralsLeft(m: Match, side: Side): number {
  const drops = m.buildings.filter((b) => b.side === side && b.done && b.hp > 0 && BUILDINGS[b.kind].dropOff);
  return m.patches.reduce((n, p) => (drops.some((b) => Math.hypot(b.x - p.x, b.y - p.y) < SERVED) ? n + p.amount : n), 0);
}

/** Whether another hive is due and not yet planned (the nests then save for it): the second at its time, a further one
 * when what it mines runs dry. Without a free field on its side nothing is due, so it never saves for one it cannot
 * build (doc 229). */
export function expandDue(m: Match, p: HiveParams): boolean {
  if (p.expandAt === null || m.time < p.expandAt) return false;
  const main = mainKind(m, SIDE);
  const mains = countWithPlanned(m, SIDE, main);
  const wanted = mains < 2 || (mains < MAINS && !growing(m, SIDE, main) && mineralsLeft(m, SIDE) < DRY);
  return wanted && expansionSpot(m, SIDE) !== null;
}

/** The fields it mines are empty and no further main is growing: nothing more comes in, so it saves for nothing
 * (hive-tiers.ts) and spends what it has on its last units (doc 229). */
export const fieldsEmpty = (m: Match): boolean => mineralsLeft(m, SIDE) === 0 && !growing(m, SIDE, mainKind(m, SIDE));

/** Whether the enemy has nothing left to live on (doc 229): empty fields and less than BROKE in its purse. Then it
 * storms with all it has (hive-war.ts). Not where there never was a field: the last stove's band lives on what comes to it. */
export const bledDry = (m: Match): boolean => MAPS[m.map].patches.length > 0 && m.minerals[SIDE] < BROKE && fieldsEmpty(m);

/** What the hive keeps back for its next hive while it is due. */
export const expandSaving = (m: Match, p: HiveParams): number => (expandDue(m, p) ? mainCost(m) : 0);

/** Starts the next hive once it is due and can be paid on top of what the hive keeps back. */
export function expand(m: Match, p: HiveParams, keep: Price): void {
  if (!expandDue(m, p) || m.minerals[SIDE] < mainCost(m) + keep.cost) return;
  const spot = expansionSpot(m, SIDE);
  if (spot) buildNear(m, SIDE, mainKind(m, SIDE), spot);
}
