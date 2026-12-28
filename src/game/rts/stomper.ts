import { canHit } from '../../data/rts/match-kinds';
import { seesThing } from './fog';
import { targetOf, type Match, type Target, type Unit } from './match';
import { bodyOf, isAir, lookFor, shoot } from './match-combat';
import { edgeDist } from './match-sites';
import { podsOf } from './match-tech';
import type { Buckets } from './spatial';

// The Stomper's rocket pods (doc 170), pure: a second gun with its own cooldown that aims on its own — at the nearest
// flier the side sees in range, else at the autocannon's target when that is in the pods' range.

/** What the pods fire at now: a flier first, else the main gun's target in their range; null for nothing. */
export function podTarget(m: Match, u: Unit, buckets: Buckets): Target | null {
  const w = podsOf(m, u.side, u.kind);
  if (!w) return null;
  const flier = lookFor(m, u.side, bodyOf(u), { ...w, hits: 'air' }, w.range, buckets);
  if (flier) return flier;
  const main = u.target ? targetOf(m, u.target) : null;
  if (!main || main.side === u.side || main.hp <= 0 || !canHit(w, isAir(main)) || !seesThing(m, u.side, main)) return null;
  return edgeDist(u, main) <= w.range ? main : null;
}

/** One tick of a unit's pods: they count down and fire when ready and there is something to fire at. */
export function stepPods(m: Match, u: Unit, dt: number, buckets: Buckets): void {
  const w = podsOf(m, u.side, u.kind);
  if (!w) return;
  u.cooldown2 -= dt;
  if (u.cooldown2 > 0 || u.order.type === 'retreat') return;
  const t = podTarget(m, u, buckets);
  if (!t) return;
  shoot(m, u, w, t, buckets);
  u.cooldown2 = w.cooldown;
}
