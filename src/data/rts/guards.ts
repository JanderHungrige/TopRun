import type { Difficulty } from './difficulty';

// How many defences an enemy family's brain builds on each difficulty (doc 218), each family with its own two kinds
// (`FAMILY[f].guards`). Easy builds none, so a beginner's first push still breaks a base.

export interface GuardParams {
  /** Ground guns at the main. */
  ground: number;
  /** Anti-air at the main from the start, and how many more once a commander flier has been seen. */
  air: number;
  airOnFliers: number;
  /** Ground guns and anti-air at each base past the first. */
  outpost: readonly [ground: number, air: number];
  /** Not before this match time (null: it builds none). */
  from: number | null;
}

export const GUARDS: Readonly<Record<Difficulty, GuardParams>> = {
  easy: { ground: 0, air: 0, airOnFliers: 0, outpost: [0, 0], from: null },
  normal: { ground: 1, air: 0, airOnFliers: 1, outpost: [0, 0], from: 360 },
  hard: { ground: 2, air: 1, airOnFliers: 1, outpost: [1, 0], from: 240 },
  brutal: { ground: 3, air: 2, airOnFliers: 1, outpost: [1, 1], from: 300 },
};

/** The Swarm's: fewer and later on Hard and Brutal, because each one costs it a drone (a drone becomes the building) and
 * its early waves are its strength — with `GUARDS` the steady bot won 71 % of Hard and 76 % of Brutal (doc 218). */
export const SWARM_GUARDS: Readonly<Record<Difficulty, GuardParams>> = {
  ...GUARDS,
  hard: { ground: 1, air: 0, airOnFliers: 1, outpost: [1, 0], from: 300 },
  brutal: { ground: 2, air: 1, airOnFliers: 1, outpost: [1, 0], from: 360 },
};
