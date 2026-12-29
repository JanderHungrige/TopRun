import type { Unit } from '../../game/rts/match';

// A ground-attack plane waiting for a target (doc 194) is drawn flying a small circle round where it really is, nose
// along the circle. Drawing only: the rules, the fog and every test see the real spot.

/** The circle's radius in cells, and the seconds of one turn. */
export const CIRCLE_R = 0.6;
export const CIRCLE_TURN = 3;

export interface Circling {
  dx: number;
  dy: number;
  /** The heading along the circle (0 = north, as a unit's hull). */
  hull: number;
}

/** Where a waiting plane is drawn now, from its real spot; null while it moves or aims, and for every other kind. */
export function circleOffset(u: Pick<Unit, 'kind' | 'moving' | 'target' | 'id'>, time: number): Circling | null {
  if (u.kind !== 'strafer' || u.moving || u.target > 0) return null;
  const a = (time / CIRCLE_TURN) * Math.PI * 2 + u.id; // two planes do not fly the same circle in step
  return { dx: Math.cos(a) * CIRCLE_R, dy: Math.sin(a) * CIRCLE_R, hull: a + Math.PI };
}
