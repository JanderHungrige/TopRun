import { BUILDINGS, UNITS, type Side, type UnitKind } from '../../data/rts/match-kinds';
import type { Grid } from './flow';
import { heavy, shuns } from './ice';
import type { Match, Unit } from './match';
import { KIND } from './terrain';

// Paths per lane (docs 140, 170): the shared grid blocks rocks, patches, vents and every solid building, gates included;
// each side moves on its own copy in which its own gates are open, and a striding unit (the Stomper) on one in which
// low cover (sandbags, either side's) is open too. Lanes: the side, and side + 2 for striding units. Each grid is made
// when first asked for after the grid changed (setCells forgets them); a lane with nothing open uses the shared grid.
// On a map with frozen lakes what is too heavy for the ice plans its way on a lane plus 4, where the lakes are shut (doc
// 268); what it may stand on is still its own lane's grid.

/** A unit's lane: its side, plus 2 when it strides over low cover. */
export const laneOf = (u: { side: Side; kind: UnitKind }): number => u.side + (UNITS[u.kind].stride ? 2 : 0);

/** Added to a lane: the ways that keep off the ice. */
const ASHORE = 4;

/** The lane a unit plans its way on: round the lakes for the heavy, unless it is out on the ice already. */
export const wayOf = (m: Match, u: Unit): number => laneOf(u) + (shuns(m, u) ? ASHORE : 0);

/** The lane a group plans on to a goal: with one heavy member all go round the lakes, but for a goal on the ice itself. */
export function groupWay(m: Match, units: readonly Unit[], cx: number, cy: number): number {
  const lane = (units[0]?.side ?? 0) + (units.every((u) => UNITS[u.kind].stride) ? 2 : 0); // striders alone walk over low cover
  const icy = (m.cold?.lake.length ?? 0) > 0 && m.ground.kind[cy * m.cells + cx] !== KIND.ice;
  return icy && units.some((u) => heavy(u.kind)) ? lane + ASHORE : lane;
}

/** A copy of a lane's grid with the lakes shut. */
function ashore(m: Match, lane: number): Grid {
  const under = pathGrid(m, lane - ASHORE);
  const g = { ...under, blocked: under.blocked.slice() };
  for (const i of m.cold?.lake ?? []) g.blocked[i] = 1;
  return g;
}

export function pathGrid(m: Match, lane: number): Grid {
  const have = m.paths[lane];
  if (have) return have;
  if (lane >= ASHORE) return (m.paths[lane] = ashore(m, lane));
  const side = lane % 2;
  const strides = lane >= 2;
  const open = m.buildings.filter((b) => b.hp > 0 && ((b.side === side && BUILDINGS[b.kind].gate) || (strides && BUILDINGS[b.kind].low)));
  let g = m.grid;
  if (open.length > 0) {
    g = { ...m.grid, blocked: m.grid.blocked.slice() };
    for (const b of open) {
      for (let y = b.cy; y < b.cy + b.size; y++) for (let x = b.cx; x < b.cx + b.size; x++) g.blocked[y * m.cells + x] = 0;
    }
  }
  m.paths[lane] = g;
  return g;
}
