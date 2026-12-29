import { UNITS, type Weapon } from '../../data/rts/match-kinds';
import type { Match, Unit } from './match';

// The harpooners' snare (doc 199), pure: a hit by a weapon with `snare` on a vehicle or a large unit on the ground
// holds it at SNARE_PACE of its speed for that many seconds; a new hit renews it to its full length (snares do not
// stack). The shooter is kept so the chain can be drawn to it (doc 202).

export const SNARE_PACE = 0.5;

/** Whether a unit can be snared: a vehicle or a large body, not a flier. */
export const snareable = (u: Unit): boolean => !UNITS[u.kind].air && (UNITS[u.kind].vehicle || UNITS[u.kind].large);

/** A hit of `w` from `by` on `t`: snares it when the weapon snares and the target can be held. */
export function snareHit(w: Weapon, by: Unit, t: Unit): void {
  if (!w.snare || !snareable(t)) return;
  [t.snared, t.snaredBy] = [Math.max(t.snared, w.snare), by.id];
}

/** One tick of snares running out. */
export function stepSnares(m: Match, dt: number): void {
  for (const u of m.units) if (u.snared > 0) u.snared = Math.max(0, u.snared - dt);
}

/** What a unit's speed is multiplied by: the snare's pace while it holds. */
export const snarePace = (u: Pick<Unit, 'snared'>): number => (u.snared > 0 ? SNARE_PACE : 1);
