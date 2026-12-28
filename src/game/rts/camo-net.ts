import { UNITS } from '../../data/rts/match-kinds';
import type { Building, Match, Unit } from './match';

// Camouflage nets (doc 183), pure: a finished net hides its own side's ground units that stand under it — the same
// rule as a sniper's camouflage (doc 169): still for a few seconds, holding fire, no enemy close.

/** The finished, standing nets of the match (most matches have none). */
export const netsOf = (m: Match): Building[] =>
  m.buildings.filter((b) => b.kind === 'net' && b.done && b.hp > 0);

/** Whether a ground unit stands under one of its own side's nets (its middle inside the net's cells). */
export function underNet(nets: readonly Building[], u: Unit): boolean {
  if (UNITS[u.kind].air) return false;
  return nets.some((b) => b.side === u.side && u.x >= b.cx && u.x < b.cx + b.size && u.y >= b.cy && u.y < b.cy + b.size);
}
