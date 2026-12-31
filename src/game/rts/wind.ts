import type { Rng } from '../../core/rng';
import type { Match } from './match';

// The steppe's wind (doc 260), pure: one of eight directions and a force that hold for a minute or two, then turn a
// little; what comes next is known a while before, so a fire can be planned. Whole numbers only, from the match's seeded
// random — and none drawn in a world without wind.

/** The eight directions the wind may blow to, clockwise from north (y grows southward). */
export const WIND_DIRS: readonly (readonly [number, number])[] = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];

export type Force = 0 | 1 | 2;

export interface Blow {
  /** Index into WIND_DIRS: where it blows to. */
  dir: number;
  /** 0 calm, 1 a breeze, 2 strong. */
  force: Force;
}

export interface Wind extends Blow {
  /** Seconds until it changes. */
  left: number;
  /** What comes then, once it is known. */
  next: Blow | null;
}

const HOLD: readonly [number, number] = [80, 140];
/** Seconds before a change from which the next wind is known. */
export const FORETOLD = 20;
/** The chance a neighbour of a burning cell catches, by the eighths between its direction and the wind's. */
const CATCH: Readonly<Record<1 | 2, readonly number[]>> = { 1: [0.8, 0.55, 0.22, 0.08, 0.04], 2: [0.92, 0.7, 0.18, 0.02, 0] };
/** The chance sparks fly over one cell in a strong wind. */
export const SPARKS = 0.3;

export function startWind(rng: Rng): Wind {
  return { dir: rng.int(0, 7), force: 1, left: rng.range(HOLD[0], HOLD[1]), next: null };
}

const forceOf = (n: number): Force => (n <= 0 ? 0 : n === 1 ? 1 : 2);

/** The wind after this one: at most a quarter round, at most one step of force. */
const nextOf = (w: Blow, rng: Rng): Blow => ({ dir: (w.dir + rng.int(-2, 2) + 8) % 8, force: forceOf(w.force + rng.int(-1, 1)) });

/** One tick of the wind: the next one is settled FORETOLD seconds before it comes. */
export function stepWind(m: Match, dt: number): void {
  const w = m.wind;
  if (!w) return;
  w.left -= dt;
  if (!w.next && w.left <= FORETOLD) w.next = nextOf(w, m.rng);
  if (w.left > 0 || !w.next) return;
  m.wind = { ...w.next, left: m.rng.range(HOLD[0], HOLD[1]), next: null };
  m.events.push({ type: 'wind', side: 0, force: m.wind.force });
}

/** The eighths between two directions, 0 … 4. */
export const between = (a: number, b: number): number => {
  const d = Math.abs(a - b) % 8;
  return Math.min(d, 8 - d);
};

/** The chance the neighbour toward direction `dir` of a burning cell catches: without a wind only the four sides do. */
export function catchChance(wind: Blow | null, dir: number, calm: number): number {
  if (!wind || wind.force === 0) return dir % 2 === 0 ? calm : 0;
  return CATCH[wind.force][between(wind.dir, dir)] ?? 0;
}
