// The hive on each difficulty (doc 141): when it attacks and with how many, how fast it grows, taps fuel and evolves,
// whether it scouts, expands and raids, and Brutal's open cheats (more from mining, no fog); wave 18's mix (doc 211).
// Times in match seconds.

import { SWARM_MIXES, type SwarmMix } from './difficulty-swarm';
import { GUARDS, SWARM_GUARDS, type GuardParams } from './guards';

export type Difficulty = 'easy' | 'normal' | 'hard' | 'brutal';
export const DIFFICULTIES: readonly Difficulty[] = ['easy', 'normal', 'hard', 'brutal'];

export interface HiveParams {
  drones: number;
  firstNestDrones: number;
  secondNestAt: number;
  firstWave: number;
  waveEvery: number;
  minWave: number;
  /** Each wave waits for this many more units than the last. */
  waveGrow: number;
  /** ± seconds of chance on each wave's time. */
  jitter: number;
  /** It attacks only with at least this share of the commander's army as it knows it (0: always). */
  dare: number;
  defend: number;
  /** Match times from which it wants its first and second tap (doc 136). */
  tapsAt: readonly number[];
  /** Match times from which it evolves to level 1 and 2. */
  evolveAt: readonly number[];
  /** One of each for this many warriors and spitters. */
  glidersPer: number;
  brutesPer: number;
  bombardsPer: number;
  /** When it builds its second hive (null: never). */
  expandAt: number | null;
  /** Its first scout and the time between scouts (0: it never scouts). */
  scoutAt: number;
  scoutEvery: number;
  /** Scouts with a glider once it has one. */
  glideScout: boolean;
  /** Goes as soon as it is big and strong enough (checked once a minute) instead of by the clock. */
  eager: boolean;
  /** Starts a wave right after each evolution. */
  afterEvolve: boolean;
  /** Gliders in a raid on the commander's miners (0: none), and the time between raids. */
  raid: number;
  raidEvery: number;
  /** What its mining brings, as a factor. */
  income: number;
  /** Sees through the fog of war. */
  sees: boolean;
  /** Seconds a due wave waits to be strong enough before it goes anyway (null: it waits, doc 216). */
  patience: number | null;
  /** Its defences (doc 218). */
  guards: GuardParams;
  /** Wave 18's eleven by their shares (doc 211). */
  mix: SwarmMix;
}

/** What every enemy family's brain shares (doc 158): waves, scouting, raids, expanding, the open cheats. */
export type WaveParams = Pick<HiveParams,
  | 'firstWave' | 'waveEvery' | 'minWave' | 'waveGrow' | 'jitter' | 'dare' | 'defend' | 'expandAt' | 'scoutAt'
  | 'scoutEvery' | 'glideScout' | 'eager' | 'afterEvolve' | 'raid' | 'raidEvery' | 'income' | 'sees' | 'patience' | 'guards'>;

const NORMAL: HiveParams = {
  drones: 14, firstNestDrones: 8, secondNestAt: 360, firstWave: 300, waveEvery: 150, minWave: 9, waveGrow: 2,
  jitter: 20, dare: 0.9, defend: 14, tapsAt: [0, 300], evolveAt: [340, 690], glidersPer: 4, brutesPer: 8, bombardsPer: 5,
  expandAt: 720, scoutAt: 90, scoutEvery: 180, glideScout: false, eager: false, afterEvolve: true, raid: 0, raidEvery: 0,
  income: 0.9, sees: false, patience: 120, guards: GUARDS.normal, mix: SWARM_MIXES.normal,
};

export const HIVES: Readonly<Record<Difficulty, HiveParams>> = {
  easy: {
    ...NORMAL, drones: 9, firstNestDrones: 8, secondNestAt: 600, firstWave: 480, waveEvery: 210, minWave: 5,
    waveGrow: 2, income: 0.85, jitter: 30, dare: 0, defend: 12, tapsAt: [240], evolveAt: [720], glidersPer: 6, brutesPer: 12,
    bombardsPer: 99, expandAt: null, scoutAt: 0, scoutEvery: 0, afterEvolve: false, guards: GUARDS.easy, mix: SWARM_MIXES.easy,
  },
  normal: NORMAL,
  hard: {
    ...NORMAL, drones: 17, secondNestAt: 300, firstWave: 285, waveEvery: 130, minWave: 8, waveGrow: 5, jitter: 15,
    dare: 0.8, tapsAt: [0, 240], evolveAt: [270, 570], glidersPer: 3, brutesPer: 7, bombardsPer: 4, expandAt: 420,
    scoutEvery: 120, glideScout: true, eager: false, raid: 4, raidEvery: 120, income: 1.3, patience: 180, guards: SWARM_GUARDS.hard,
    mix: SWARM_MIXES.hard,
  },
  brutal: {
    ...NORMAL, drones: 20, secondNestAt: 270, firstWave: 210, waveEvery: 120, minWave: 8, waveGrow: 4, jitter: 10,
    dare: 0.7, tapsAt: [0, 210], evolveAt: [240, 480], glidersPer: 3, brutesPer: 6, bombardsPer: 4, expandAt: 360,
    scoutEvery: 120, glideScout: true, eager: true, raid: 5, raidEvery: 120, income: 1.6, sees: true, patience: null,
    guards: SWARM_GUARDS.brutal, mix: SWARM_MIXES.brutal,
  },
};
