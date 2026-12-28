import type { StewardParams } from '../../data/rts/difficulty-stewards';
import { BUILDINGS, UNITS } from '../../data/rts/match-kinds';
import type { Building, Match, Unit } from './match';
import { canPlace } from './match-sites';
import { issue } from './match-orders';
import { isOpen } from './flow';
import { buildNear, countWithPlanned, growing, staging } from './brain-kit';
import { expansionSpot } from './hive-expand';
import { LIGHT_PER_CELL, litAt } from './glow';
import { shieldMax } from './shields';

// The Stewards' ground and how they use it (doc 164): spires at the glow's edge toward the contested field and the
// middle until the light is enough, hurt fighters walked back onto the glow until their shields are full, and a rift
// opened at the front by a caller while a wave attacks.

const SIDE = 1;
const SEARCH = 30; // cells round a hurt unit to look for lit ground
const FRONT = 10; // a caller this close to a commander unit or building opens its rift

/** Light a second the glow pays now. */
export const lightRate = (m: Match): number => m.lit * LIGHT_PER_CELL * m.income[SIDE];

const REACHED = 6; // a goal with a glow source this close is reached
const SPACING = 4; // a new spire stands at least this far from every glow source

type Point = { x: number; y: number };
const sourcesOf = (m: Match): Building[] =>
  m.buildings.filter((b) => b.side === SIDE && b.hp > 0 && (BUILDINGS[b.kind].glow ?? 0) > 0);

/** Where the next spire should push the glow: the contested field, the middle, then the way to the commander — the
 * first that no source of theirs stands near yet (a field's middle is often a patch, which never glows). */
function spireGoal(m: Match, sources: readonly Building[]): Point {
  const reached = (g: Point): boolean => sources.some((b) => Math.hypot(b.x - g.x, b.y - g.y) < REACHED);
  const goals = [expansionSpot(m, SIDE), { x: m.cells / 2, y: m.cells / 2 }, staging(m, SIDE, 20)];
  return goals.find((g): g is Point => !!g && !reached(g)) ?? staging(m, SIDE, 8);
}

/** The lit cell a spire may stand on nearest the goal, at least SPACING from every source, if any. */
function spireSpot(m: Match, sources: readonly Building[], goal: Point): Point | null {
  let best: Point | null = null;
  let bestD = Infinity;
  for (let cy = 0; cy < m.cells; cy++) {
    for (let cx = 0; cx < m.cells; cx++) {
      const [x, y] = [cx + 0.5, cy + 0.5];
      const d = Math.hypot(x - goal.x, y - goal.y);
      if (d >= bestD || !litAt(m, x, y) || sources.some((b) => Math.hypot(b.x - x, b.y - y) < SPACING)) continue;
      if (canPlace(m, SIDE, 'spire', cx, cy)) [best, bestD] = [{ x, y }, d];
    }
  }
  return best;
}

/** A spire at the glow's edge toward the next goal, once the first chamber is planned and while light is short. */
export function spreadGlow(m: Match, p: StewardParams): void {
  if (lightRate(m) >= p.lightWant || countWithPlanned(m, SIDE, 'chamber') === 0) return; // the first chamber comes first
  if (countWithPlanned(m, SIDE, 'spire') >= p.spiresMax || growing(m, SIDE, 'spire')) return;
  const sources = sourcesOf(m);
  const at = spireSpot(m, sources, spireGoal(m, sources));
  if (at) buildNear(m, SIDE, 'spire', at);
}

/** The nearest open, lit cell of the Stewards' ground to a unit, if one lies within SEARCH cells. */
function nearestLit(m: Match, u: Unit): { x: number; y: number } | null {
  const [ux, uy] = [Math.floor(u.x), Math.floor(u.y)];
  for (let r = 1; r <= SEARCH; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const [x, y] = [ux + dx, uy + dy];
        if (litAt(m, x, y) && isOpen(m.grid, x, y)) return { x: x + 0.5, y: y + 0.5 };
      }
    }
  }
  return null;
}

/** Hurt fighters (shield gone, under half their hit points, off the glow) walk back onto it; those resting rejoin the
 * army once their shields are full. Returns the ids resting, which the waves leave alone. */
export function pullBack(m: Match, p: StewardParams, resting: Set<number>, army: readonly Unit[]): Set<number> {
  for (const id of resting) {
    const u = m.byId.get(id) as Unit | undefined;
    if (!u || u.hp <= 0 || u.shield >= shieldMax(u)) resting.delete(id);
  }
  if (!p.pullBack) return resting;
  for (const u of army) {
    if (resting.has(u.id) || u.shield > 0 || u.hp >= UNITS[u.kind].hp / 2 || UNITS[u.kind].air || litAt(m, u.x, u.y)) continue;
    const to = nearestLit(m, u);
    if (to && issue(m, SIDE, { type: 'move', ids: [u.id], x: to.x, y: to.y }) === null) resting.add(u.id);
  }
  return resting;
}

/** While a wave attacks, the first caller near the front with its rift charged opens one (one rift at a time). */
export function riftAtFront(m: Match, p: StewardParams, army: readonly Unit[]): void {
  if (!p.rifts || m.buildings.some((b) => b.kind === 'rift' && b.side === SIDE && b.hp > 0)) return;
  const foes = [...m.units.filter((u) => u.side === 0 && u.hp > 0), ...m.buildings.filter((b) => b.side === 0)];
  for (const c of army) {
    if (c.kind !== 'caller' || c.charge > 0) continue;
    if (foes.some((f) => Math.hypot(f.x - c.x, f.y - c.y) < FRONT) && issue(m, SIDE, { type: 'rift', id: c.id }) === null) return;
  }
}
