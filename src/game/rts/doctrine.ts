import type { DoctrineId } from '../../data/rts/doctrines';
import { mainKind } from '../../data/rts/families';
import { UNITS, type BuildingKind, type Side, type UnitKind } from '../../data/rts/match-kinds';
import { addUnit, type Match, type Unit } from './match';
import { VET_STEPS } from './squads';

// What the doctrine picked for a mission does (doc 234), pure: gifts at the start, and the pace, healing and prices the
// simulation asks for. Side 0 only; a match without one (every skirmish) changes nothing.

export const GIFT_MINERALS = 150;
export const GIFT_FUEL = 120;
export const BUILD_PACE = 1.25;
export const TRAIN_PACE = 1.15;
export const HEAL_PACE = 1.4;
export const REFILL_SHARE = 0.5;
export const SCRAP_BACK = 0.25;
/** Cells round the enemy's main that Paper Reconnaissance has explored. */
const PAPER_RADIUS = 7;

const has = (m: Match, side: Side, id: DoctrineId): boolean => side === 0 && m.doctrine === id;

/** One rifle squad beside the HQ, with the damage behind it that makes it Seasoned. */
function oldHands(m: Match): void {
  const hq = m.buildings.find((b) => b.side === 0 && b.kind === mainKind(m, 0));
  if (!hq) return;
  const u = addUnit(m, 0, 'rifleman', hq.x + hq.size / 2 + 1, hq.y + 1.2);
  u.dealt = (VET_STEPS[0] ?? 0) * UNITS.rifleman.hp;
}

/** The enemy's main goes into the commander's memory, the ground round it onto the map. */
function paper(m: Match): void {
  const b = m.buildings.find((x) => x.side === 1 && x.kind === mainKind(m, 1));
  if (!b) return;
  m.memory[0].set(b.id, { ...b, queue: [], rally: null });
  for (let y = 0; y < m.cells; y++) {
    for (let x = 0; x < m.cells; x++) if (Math.hypot(x + 0.5 - b.x, y + 0.5 - b.y) <= PAPER_RADIUS) m.explored[0][y * m.cells + x] = 1;
  }
}

/** Puts the doctrine on a mission's match and hands out what it gives at the start. */
export function adopt(m: Match, id: DoctrineId | null): void {
  m.doctrine = id;
  if (id === 'quartermaster') m.minerals[0] += GIFT_MINERALS;
  if (id === 'convoy') m.fuel[0] += GIFT_FUEL;
  if (id === 'oldHands') oldHands(m);
  if (id === 'paper') paper(m);
}

export const buildPace = (m: Match, side: Side): number => (has(m, side, 'sandbags') ? BUILD_PACE : 1);
export const trainPace = (m: Match, side: Side, at: BuildingKind): number =>
  (at === 'barracks' && has(m, side, 'training') ? TRAIN_PACE : 1);
export const healPace = (m: Match, side: Side): number => (has(m, side, 'stretcher') ? HEAL_PACE : 1);
export const refillShare = (m: Match, side: Side): number => (has(m, side, 'stretcher') ? REFILL_SHARE : 1);

/** A fallen unit's minerals that come back. */
export function scrapBack(m: Match, u: Pick<Unit, 'side'> & { kind: UnitKind }): void {
  if (has(m, u.side, 'scrap')) m.minerals[0] += Math.round(UNITS[u.kind].cost * SCRAP_BACK);
}

/** The number its words speak of, if any. */
export const DOCTRINE_NUMBER: Partial<Record<DoctrineId, number>> = {
  quartermaster: GIFT_MINERALS, convoy: GIFT_FUEL, sandbags: Math.round((BUILD_PACE - 1) * 100),
  stretcher: Math.round((HEAL_PACE - 1) * 100), training: Math.round((TRAIN_PACE - 1) * 100), scrap: SCRAP_BACK * 100,
};
