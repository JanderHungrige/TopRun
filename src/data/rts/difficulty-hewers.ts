import type { Difficulty, WaveParams } from './difficulty';
import { NEVER_SHARE, type Share } from './difficulty-packs';
import { GUARDS } from './guards';

// The Ice Hewers on each difficulty (doc 275): the shared wave steps (doc 141) and their own — cutters, lodges and the yard, deep
// frost, the mix, whether their waves wait for the snow and blow for it, and how often snuffers come for a fire. Times in match seconds.

/** The kinds the brain trains by a share of what it measures (hewer-mix.ts). */
export type HewerShare = 'damper' | 'driftstalker' | 'sledge' | 'stormbird' | 'shagback' | 'glacier';
export type HewerMix = Readonly<Record<HewerShare, Share>>;
export const HEWER_SHARES: readonly HewerShare[] = ['damper', 'driftstalker', 'sledge', 'stormbird', 'shagback', 'glacier'];

/** A mix that keeps only `kinds` (a campaign mission's lesson, doc 271). */
export function onlyHewers(mix: HewerMix, kinds: readonly HewerShare[]): HewerMix {
  const out = { ...mix };
  for (const k of HEWER_SHARES) if (!kinds.includes(k)) out[k] = NEVER_SHARE;
  return out;
}

export interface HewerParams extends WaveParams {
  cutters: number;
  firstLodgeCutters: number;
  secondLodgeAt: number;
  /** Match times from which it researches deep frost 1 and 2. */
  frostAt: readonly number[];
  /** Axe squads for each squad of block throwers (half as many against tanks and fliers). */
  axersPer: number;
  /** One storm caller for this many squads, at most callersMax. */
  callerEvery: number;
  callersMax: number;
  /** A wave that is nearly due goes as soon as a blizzard begins. */
  withSnow: boolean;
  /** Its storm callers blow for a blizzard at the front. */
  horn: boolean;
  mix: HewerMix;
  /** Snuffers sent at the commander's outermost fire: squads, and the seconds between two such raids (0: they go with the waves). */
  snuff: { readonly size: number; readonly every: number };
  /** Minerals a second that reach it from elsewhere (the last stove's band, which mines nothing; 0 for everybody else). */
  stipend: number;
}

const s = (per: number, max: number): Share => ({ per, max });

const NORMAL: HewerParams = {
  cutters: 16, firstLodgeCutters: 8, secondLodgeAt: 330, frostAt: [340, 690], axersPer: 1.5, callerEvery: 5, callersMax: 1, withSnow: true, horn: true,
  mix: { damper: s(2, 2), driftstalker: s(5, 2), sledge: s(2, 3), stormbird: s(5, 2), shagback: s(5, 3), glacier: s(4, 2) },
  snuff: { size: 1, every: 150 }, stipend: 0,
  firstWave: 360, waveEvery: 165, minWave: 4, waveGrow: 2, jitter: 20, dare: 0.9, defend: 14, expandAt: 720, scoutAt: 90, scoutEvery: 180,
  glideScout: false, eager: false, afterEvolve: true, raid: 0, raidEvery: 0, income: 0.9, sees: false, patience: 120, guards: GUARDS.normal,
};
const HARD_MIX: HewerMix = {
  damper: s(1, 3), driftstalker: s(4, 3), sledge: s(2, 4), stormbird: s(4, 4), shagback: s(4, 4), glacier: s(3, 3),
};

export const HEWERS: Readonly<Record<Difficulty, HewerParams>> = {
  easy: {
    ...NORMAL, cutters: 9, secondLodgeAt: 600, frostAt: [720], callerEvery: 7, withSnow: false, horn: false, snuff: { size: 0, every: 0 },
    firstWave: 450, waveEvery: 200, minWave: 3, waveGrow: 1, jitter: 30, dare: 0, defend: 12, expandAt: null, scoutAt: 0, scoutEvery: 0,
    afterEvolve: false, guards: GUARDS.easy,
    mix: { damper: s(3, 1), driftstalker: NEVER_SHARE, sledge: s(3, 1), stormbird: s(8, 1), shagback: NEVER_SHARE, glacier: NEVER_SHARE },
  },
  normal: NORMAL,
  hard: {
    ...NORMAL, cutters: 19, secondLodgeAt: 300, frostAt: [270, 510], callerEvery: 4, callersMax: 2, mix: HARD_MIX, snuff: { size: 2, every: 110 },
    firstWave: 300, waveEvery: 130, minWave: 5, waveGrow: 2, jitter: 15, dare: 0.8, expandAt: 420, scoutEvery: 120, glideScout: true, raid: 3,
    raidEvery: 120, income: 1.25, patience: 180, guards: GUARDS.hard,
  },
  brutal: {
    ...NORMAL, cutters: 22, secondLodgeAt: 270, frostAt: [240, 480], callerEvery: 4, callersMax: 2, mix: HARD_MIX, snuff: { size: 2, every: 90 },
    firstWave: 210, waveEvery: 120, minWave: 6, waveGrow: 3, jitter: 10, dare: 0.7, expandAt: 360, scoutEvery: 120, glideScout: true, eager: true,
    raid: 4, raidEvery: 120, income: 1.8, sees: true, patience: null, guards: GUARDS.brutal,
  },
};
