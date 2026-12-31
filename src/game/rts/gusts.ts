import { WIND_DIRS, type Blow, type Force } from './wind';

// How the steppe's wind shows in what grows (doc 260), pure and for the eyes only: gusts run over the land with the wind,
// a plant bows as one passes and stands up behind it.

/** By the force: how far things lean all the while, how much further a gust bows them, and its speed (cells a second). */
const GUST: Readonly<Record<Force, { lean: number; bow: number; speed: number }>> = {
  0: { lean: 0.04, bow: 0.12, speed: 1.6 }, 1: { lean: 0.35, bow: 0.8, speed: 4 }, 2: { lean: 0.9, bow: 1.5, speed: 7.5 },
};
/** Cells from one gust to the next. */
const APART = 17;

/** How far a spot is in a gust, 0 … 1: long wavering bands that lie across the wind. */
export function crestOf(b: Blow, time: number, x: number, y: number): number {
  const [dx, dy] = WIND_DIRS[b.dir] ?? [0, 0];
  const long = Math.hypot(dx, dy) || 1;
  const along = (x * dx + y * dy) / long;
  const across = (x * dy - y * dx) / long;
  const at = (along - time * GUST[b.force].speed + 1.8 * Math.sin(across * 0.21) + 0.9 * Math.sin(across * 0.53 + 1.3)) / APART;
  return Math.max(0, Math.sin(at * Math.PI * 2)) ** 3 * (0.6 + 0.4 * Math.sin(across * 0.13 + time * 0.2));
}

/** How far a plant leans to the right on the screen, in the same measure as the still worlds' wind (land-life.ts). */
export function leanOf(b: Blow, time: number, x: number, y: number): number {
  const g = GUST[b.force];
  const [dx, dy] = WIND_DIRS[b.dir] ?? [0, 0];
  const side = dx / (Math.hypot(dx, dy) || 1);
  const shiver = Math.sin(time * 3.4 + x * 2.3 + y * 1.7) * (0.1 + 0.09 * b.force);
  return side * (g.lean + g.bow * crestOf(b, time, x, y)) + shiver;
}
