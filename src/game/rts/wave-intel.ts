import { BUILDINGS } from '../../data/rts/match-kinds';
import { knownBuildings } from './fog';
import type { Match } from './match';

// What an enemy wave weighs besides the commander's army (doc 216): the defences it has seen — gun nests and towers
// that hit the ground, and bunkers — at a strength point for every 50 minerals they cost (a tank, 200 for 3 supply, is
// about the same). It cannot see into a bunker, so a bunker counts the same full or empty.

const SIDE = 1;
export const DEFENCE_PER = 50;

/** The strength of the commander's finished defences the family has seen (and remembers). */
export function knownDefences(m: Match): number {
  let n = 0;
  for (const b of knownBuildings(m, SIDE)) {
    if (b.side === SIDE || !b.done) continue;
    const st = BUILDINGS[b.kind];
    const ground = st.weapon !== undefined && st.weapon.hits !== 'air';
    if (ground || b.kind === 'bunker') n += st.cost / DEFENCE_PER;
  }
  return n;
}
