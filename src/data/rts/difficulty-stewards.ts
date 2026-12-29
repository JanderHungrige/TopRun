import type { Difficulty, WaveParams } from './difficulty';
import { GUARDS } from './guards';
import { NEVER_SHARE, type Share } from './difficulty-packs';

// The Stewards on each difficulty (doc 164): the shared wave steps of the Swarm (doc 141), and the steward brain's own —
// gleaners, chambers, ascension, how far it spreads its glow, its mix, whether it pulls hurt units back and opens
// rifts. Times in match seconds. Their waves count units, and a Steward is dear: fewer than a family of packs. Wave 17's
// eleven come by their shares (doc 206), as the Warpacks' do (doc 201).

/** The new kinds the brain trains by a share (doc 206). */
export type StewardMixKind =
  | 'duelist' | 'glint' | 'piercer' | 'binder' | 'weaver' | 'shroud' | 'glimmer' | 'dart' | 'ferry' | 'sail' | 'luminary';

export const STEWARD_MIX_KINDS: readonly StewardMixKind[] = [
  'duelist', 'glint', 'piercer', 'binder', 'weaver', 'shroud', 'glimmer', 'dart', 'ferry', 'sail', 'luminary',
];

export type StewardMix = Readonly<Record<StewardMixKind, Share>>;

/** A mix that keeps only `kinds` (a campaign mission's lesson, doc 206). */
export function onlyStewards(mix: StewardMix, kinds: readonly StewardMixKind[]): StewardMix {
  const out = { ...mix };
  for (const k of STEWARD_MIX_KINDS) if (!kinds.includes(k)) out[k] = NEVER_SHARE;
  return out;
}

const s = (per: number, max: number): Share => ({ per, max });

export interface StewardParams extends WaveParams {
  /** Gleaners mining minerals. */
  gleaners: number;
  firstChamberGleaners: number;
  secondChamberAt: number;
  /** Match times from which it ascends to level 1 and 2. */
  ascendAt: readonly number[];
  /** Light a second it wants from its glow; it raises spires until then, at most spiresMax. */
  lightWant: number;
  spiresMax: number;
  /** One seer for this many lancers. */
  seersPer: number;
  /** Callers at ascension 1 and 2. */
  callers: readonly number[];
  /** One skimmer for this many lancers (and one for each of the commander's gunships). */
  skimmersPer: number;
  /** One bulwark for this many lancers, from ascension 2. */
  bulwarksPer: number;
  /** Hurt fighters walk back onto the glow until their shields are full. */
  pullBack: boolean;
  /** Callers open rifts at the front during a wave. */
  rifts: boolean;
  /** It builds a renewal gate after ascension 1. */
  renewal: boolean;
  /** Wave 17's eleven by their shares of what each answers (doc 206). */
  mix: StewardMix;
}

const NORMAL_MIX: StewardMix = {
  duelist: s(2, 4), glint: s(1, 3), piercer: s(2, 3), binder: s(3, 2), weaver: s(4, 2), shroud: s(8, 1), glimmer: s(1, 1),
  dart: s(1, 2), ferry: s(8, 1), sail: s(6, 1), luminary: s(10, 1),
};

const NORMAL: StewardParams = {
  gleaners: 14, firstChamberGleaners: 8, secondChamberAt: 360, ascendAt: [330, 690], lightWant: 1.8, spiresMax: 5,
  seersPer: 3, callers: [1, 2], skimmersPer: 6, bulwarksPer: 4, pullBack: true, rifts: true, renewal: true,
  firstWave: 420, waveEvery: 160, minWave: 7, waveGrow: 2, jitter: 20, dare: 0.9, defend: 14, expandAt: 720,
  scoutAt: 90, scoutEvery: 180, glideScout: false, eager: false, afterEvolve: true, raid: 0, raidEvery: 0, income: 0.9,
  sees: false, patience: 120, guards: GUARDS.normal, mix: NORMAL_MIX,
};

export const STEWARDS: Readonly<Record<Difficulty, StewardParams>> = {
  easy: {
    ...NORMAL, gleaners: 8, secondChamberAt: 600, ascendAt: [720], lightWant: 1.4, spiresMax: 3, callers: [1, 1],
    skimmersPer: 99, bulwarksPer: 99, pullBack: false, rifts: false, renewal: false, firstWave: 480, waveEvery: 210,
    minWave: 4, waveGrow: 1, jitter: 30, dare: 0, defend: 12, expandAt: null, scoutAt: 0, scoutEvery: 0, afterEvolve: false,
    guards: GUARDS.easy,
    mix: {
      ...NORMAL_MIX, duelist: s(3, 2), glint: s(1, 1), piercer: s(3, 1), binder: NEVER_SHARE, weaver: s(6, 1), shroud: NEVER_SHARE,
      glimmer: NEVER_SHARE, dart: NEVER_SHARE, ferry: NEVER_SHARE, sail: NEVER_SHARE, luminary: NEVER_SHARE,
    },
  },
  normal: NORMAL,
  hard: {
    ...NORMAL, gleaners: 18, secondChamberAt: 300, ascendAt: [270, 540], lightWant: 2, spiresMax: 6, seersPer: 3,
    skimmersPer: 4, bulwarksPer: 3, firstWave: 330, waveEvery: 140, minWave: 6, waveGrow: 3, jitter: 15, dare: 0.8, expandAt: 480,
    scoutEvery: 120, glideScout: true, raid: 3, raidEvery: 120, income: 1.35, patience: 180, guards: GUARDS.hard,
    mix: { ...NORMAL_MIX, duelist: s(2, 6), glint: s(1, 4), piercer: s(2, 4), binder: s(2, 3), weaver: s(3, 3), shroud: s(6, 1),
      glimmer: s(1, 2), dart: s(1, 3), ferry: s(6, 2), sail: s(5, 2), luminary: s(8, 1) },
  },
  brutal: {
    ...NORMAL, gleaners: 20, secondChamberAt: 270, ascendAt: [240, 480], lightWant: 2.2, spiresMax: 7, skimmersPer: 4,
    bulwarksPer: 3, firstWave: 240, waveEvery: 130, minWave: 8, jitter: 10, dare: 0.7, expandAt: 420, scoutEvery: 120,
    glideScout: true, eager: true, raid: 4, raidEvery: 120, income: 1.6, waveGrow: 3, sees: true, patience: null, guards: GUARDS.brutal,
    mix: { ...NORMAL_MIX, duelist: s(2, 6), glint: s(1, 4), piercer: s(2, 4), binder: s(2, 3), weaver: s(3, 3), shroud: s(6, 2),
      glimmer: s(1, 2), dart: s(1, 3), ferry: s(6, 2), sail: s(5, 2), luminary: s(8, 2) },
  },
};
