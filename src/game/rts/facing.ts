// Which way a unit faces (doc 122): radians, 0 = north (up the screen), growing clockwise; sprite sheets hold `dirs`
// frames, frame i facing i × 360° / dirs.

import { atan2 } from './det-trig';

export const TAU = Math.PI * 2;

const wrap = (a: number): number => ((a % TAU) + TAU) % TAU;

/** The heading of a move by (dx east, dy south). */
export const angleOf = (dx: number, dy: number): number => wrap(atan2(dx, -dy)); // the same bits everywhere (doc 187)

/** The sprite frame nearest to a heading. */
export const dirIndex = (angle: number, dirs: number): number => Math.round(wrap(angle) / (TAU / dirs)) % dirs;

/** The shortest signed turn from a to b, in (−π, π]. */
export function angleDiff(a: number, b: number): number {
  const d = wrap(b - a);
  return d > Math.PI ? d - TAU : d;
}

/** Turns from a toward b by at most `step`. */
export function turnToward(a: number, b: number, step: number): number {
  const d = angleDiff(a, b);
  return Math.abs(d) <= step ? wrap(b) : wrap(a + Math.sign(d) * step);
}
