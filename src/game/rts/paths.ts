import { BUILDINGS, type Side } from '../../data/rts/match-kinds';
import type { Grid } from './flow';
import type { Match } from './match';

// Paths per side (doc 140): the shared grid blocks rocks, patches, vents and every solid building, gates included;
// each side moves on its own copy in which its own gates are open. Made when first asked for after the grid changed
// (setCells forgets them); a side without gates moves on the shared grid itself.

export function pathGrid(m: Match, side: Side): Grid {
  const have = m.paths[side];
  if (have) return have;
  const gates = m.buildings.filter((b) => b.side === side && b.hp > 0 && BUILDINGS[b.kind].gate);
  let g = m.grid;
  if (gates.length > 0) {
    g = { ...m.grid, blocked: m.grid.blocked.slice() };
    for (const b of gates) {
      for (let y = b.cy; y < b.cy + b.size; y++) for (let x = b.cx; x < b.cx + b.size; x++) g.blocked[y * m.cells + x] = 0;
    }
  }
  m.paths[side] = g;
  return g;
}
