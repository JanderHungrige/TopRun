import { BUILDINGS, builds, type Side } from '../../data/rts/match-kinds';
import { isUnit, type Building, type Match, type Unit } from './match';
import { rectDist } from './match-sites';

// Sites left standing (doc 251), pure: whether anyone works on one, who goes on with it when the player asks for it, and
// the unfinished site a tap means while builders are selected.

const RISE = 1; // cells of a site drawn north of its footprint

/** Somebody has the order to build this site. */
export const attended = (m: Match, site: Building): boolean =>
  m.units.some((u) => u.hp > 0 && u.order.type === 'build' && u.order.site === site.id);

/** Who goes on with a site: the nearest builder with nothing to do, else the nearest one mending or mining, else none;
 * one that builds something else is left to it. */
export function builderFor(m: Match, side: Side, site: Building): Unit | null {
  let best: Unit | null = null;
  let bestD = Infinity;
  for (const u of m.units) {
    if (u.side !== side || u.hp <= 0 || u.inside !== 0 || !builds(u.kind) || u.order.type === 'build') continue;
    const busy = u.order.type === 'idle' || u.order.type === 'stop' ? 0 : 1000;
    const d = rectDist(u.x, u.y, site) + busy;
    if (d < bestD) [best, bestD] = [u, d];
  }
  return best;
}

/** The own unfinished site at a world point: one whose footprint holds it, else one drawn up to it. */
export function siteUnder(m: Match, side: Side, x: number, y: number): Building | null {
  const open = m.buildings.filter((b) => b.side === side && !b.done && b.hp > 0 && x >= b.cx && x <= b.cx + b.size);
  const on = open.find((b) => y >= b.cy && y <= b.cy + b.size);
  return on ?? open.find((b) => BUILDINGS[b.kind].solid && y >= b.cy - RISE && y < b.cy) ?? null;
}

/** The nearest unfinished own site within `reach` cells of a unit. */
export function siteNear(m: Match, u: Unit, reach: number): Building | null {
  let best: Building | null = null;
  let bestD = reach;
  for (const b of m.buildings) {
    if (b.side !== u.side || b.done || b.hp <= 0) continue;
    const d = rectDist(u.x, u.y, b);
    if (d < bestD) [best, bestD] = [b, d];
  }
  return best;
}

/** The builders among the selected things. */
export const buildersOf = (m: Match, side: Side, ids: readonly number[]): number[] =>
  ids.filter((id) => {
    const u = m.byId.get(id);
    return isUnit(u) && u.side === side && u.hp > 0 && u.inside === 0 && builds(u.kind);
  });
