import { canHit, UNITS, type Weapon } from '../../data/rts/match-kinds';
import type { Match, Unit } from './match';

// The luminary's chain beam (doc 205), pure: a hit leaps on from its target to the nearest enemy unit within
// CHAIN_REACH of the last one hit that this shot has not hit yet, `w.chain` times at most, for CHAIN_SHARE of the damage.

export const CHAIN_REACH = 2.5;
export const CHAIN_SHARE = 0.5;

/** The units a chain shot leaps on to after `first`, in order. */
export function chainHits(m: Match, side: number, w: Weapon, first: Unit): Unit[] {
  const hit = new Set<number>([first.id]);
  const out: Unit[] = [];
  let last = first;
  for (let i = 0; i < (w.chain ?? 0); i++) {
    let best: Unit | null = null;
    let bestD = CHAIN_REACH;
    for (const o of m.units) {
      if (o.side === side || o.hp <= 0 || o.inside !== 0 || hit.has(o.id) || !canHit(w, UNITS[o.kind].air)) continue;
      const d = Math.hypot(o.x - last.x, o.y - last.y) - UNITS[o.kind].radius;
      if (d <= bestD) [best, bestD] = [o, d];
    }
    if (!best) break;
    hit.add(best.id);
    out.push(best);
    last = best;
  }
  return out;
}
