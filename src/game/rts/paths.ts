import { BUILDINGS, UNITS, type Side, type UnitKind } from '../../data/rts/match-kinds';
import type { Grid } from './flow';
import type { Match } from './match';

// Paths per lane (docs 140, 170): the shared grid blocks rocks, patches, vents and every solid building, gates included;
// each side moves on its own copy in which its own gates are open, and a striding unit (the Stomper) on one in which
// low cover (sandbags, either side's) is open too. Lanes: the side, and side + 2 for striding units. Each grid is made
// when first asked for after the grid changed (setCells forgets them); a lane with nothing open uses the shared grid.

/** A unit's lane: its side, plus 2 when it strides over low cover. */
export const laneOf = (u: { side: Side; kind: UnitKind }): number => u.side + (UNITS[u.kind].stride ? 2 : 0);

export function pathGrid(m: Match, lane: number): Grid {
  const have = m.paths[lane];
  if (have) return have;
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
