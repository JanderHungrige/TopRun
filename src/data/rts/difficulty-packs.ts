import type { Difficulty, WaveParams } from './difficulty';
import { GUARDS } from './guards';

// The Warpacks on each difficulty (doc 158): the shared wave steps of the Swarm (doc 141), and the pack brain's own —
// scavs, the loot crew, pits and the yard, renown, the mix, when it storms; wave 16's eleven by their shares (doc 201).
// Times in match seconds.

/** The new kinds the brain trains by a share (doc 201). */
export type MixKind =
  | 'gunner' | 'patcher' | 'drummer' | 'harpooner' | 'torch' | 'skulker' | 'rattler' | 'hauler' | 'racer' | 'hurler'
  | 'blimp';

export const MIX_KINDS: readonly MixKind[] = [
  'gunner', 'patcher', 'drummer', 'harpooner', 'torch', 'skulker', 'rattler', 'hauler', 'racer', 'hurler', 'blimp',
];

/** One for every `per` of the kind's measure, at most `max`; `per` 0 = never. */
export interface Share {
  per: number;
  max: number;
}

export type Mix = Readonly<Record<MixKind, Share>>;

/** A mix that keeps only `kinds` of `mix` (a campaign mission's lesson, doc 201). */
export function onlyMix(mix: Mix, kinds: readonly MixKind[]): Mix {
  const out = { ...mix };
  for (const k of MIX_KINDS) if (!kinds.includes(k)) out[k] = { per: 0, max: 0 };
  return out;
}

const s = (per: number, max: number): Share => ({ per, max });
export const NEVER_SHARE: Share = s(0, 0);

export interface PackParams extends WaveParams {
  /** Scavs mining minerals; the loot crew comes on top. */
  scavs: number;
  firstPitScavs: number;
  secondPitAt: number;
  /** Match times from which it researches renown 1 and 2. */
  renownAt: readonly number[];
  /** Scavs looting scrap at renown 0, 1 and 2. */
  lootCrew: readonly number[];
  /** Sends two scavs out to loot fresh battle wrecks in the field. */
  fieldLoot: boolean;
  /** A full war cry starts a wave. */
  cryWave: boolean;
  /** Brawler packs for each lobber squad (one when the commander leans on tanks). */
  lobbersPer: number;
  /** One ringleader for this many packs, at most leadersMax. */
  leaderEvery: number;
  leadersMax: number;
  /** One barrel runner for this many of the commander's walls and armed buildings, at most sappersMax. */
  sapperPer: number;
  sappersMax: number;
  /** One kite for this many packs (and one for each of the commander's gunships). */
  kitesPer: number;
  /** One walker for this many packs. */
  walkersPer: number;
  /** Figures at the front it wants before it calls the storm. */
  stormFront: number;
  /** Times the storm (at the front, near the HQ); without it the storm goes off as soon as the meter is full. */
  smartStorm: boolean;
  /** Wave 16's kinds by share (doc 201). */
  mix: Mix;
  /** Seconds between dust racer raids on the miners (0 = the racers go with the waves). */
  racerRaid: number;
}

const NORMAL_MIX: Mix = {
  gunner: s(2, 6), patcher: s(5, 2), drummer: s(6, 1), harpooner: s(2, 4), torch: s(4, 3), skulker: s(6, 2), rattler: s(1, 3),
  hauler: s(8, 1), racer: s(6, 2), hurler: s(4, 2), blimp: s(8, 2),
};
const HARD_MIX: Mix = {
  gunner: s(2, 8), patcher: s(4, 3), drummer: s(5, 2), harpooner: s(2, 5), torch: s(3, 4), skulker: s(5, 3), rattler: s(1, 4),
  hauler: s(6, 2), racer: s(5, 3), hurler: s(3, 3), blimp: s(6, 3),
};

const NORMAL: PackParams = {
  scavs: 14, firstPitScavs: 8, secondPitAt: 330, renownAt: [340, 690], lootCrew: [3, 5, 7], fieldLoot: true,
  cryWave: true, lobbersPer: 1, leaderEvery: 4, leadersMax: 2, sapperPer: 4, sappersMax: 4, kitesPer: 5, walkersPer: 6,
  stormFront: 8, smartStorm: true, mix: NORMAL_MIX, racerRaid: 150,
  firstWave: 360, waveEvery: 165, minWave: 5, waveGrow: 2, jitter: 20, dare: 0.9, defend: 14, expandAt: 720,
  scoutAt: 90, scoutEvery: 180, glideScout: false, eager: false, afterEvolve: true, raid: 0, raidEvery: 0, income: 0.9,
  sees: false, patience: 120, guards: GUARDS.normal,
};

export const PACKS: Readonly<Record<Difficulty, PackParams>> = {
  easy: {
    ...NORMAL, scavs: 7, secondPitAt: 600, renownAt: [720], lootCrew: [2, 3, 3], fieldLoot: false, cryWave: false,
    leaderEvery: 6, leadersMax: 1, sapperPer: 8, sappersMax: 2, kitesPer: 8, walkersPer: 99, smartStorm: false,
    firstWave: 450, waveEvery: 200, minWave: 4, waveGrow: 1, jitter: 30, dare: 0, defend: 12, expandAt: null, scoutAt: 0,
    scoutEvery: 0, afterEvolve: false, racerRaid: 0, guards: GUARDS.easy,
    mix: {
      ...NORMAL_MIX, gunner: s(3, 3), patcher: s(6, 1), drummer: NEVER_SHARE, harpooner: s(3, 2), torch: s(6, 1),
      skulker: NEVER_SHARE, rattler: s(1, 1), hauler: NEVER_SHARE, racer: s(8, 1), hurler: NEVER_SHARE, blimp: NEVER_SHARE,
    },
  },
  normal: NORMAL,
  hard: {
    ...NORMAL, scavs: 17, secondPitAt: 300, renownAt: [270, 510], lootCrew: [3, 6, 8], leaderEvery: 3, leadersMax: 3,
    sapperPer: 3, sappersMax: 6, kitesPer: 4, walkersPer: 3, firstWave: 300, waveEvery: 130, minWave: 6, waveGrow: 3,
    jitter: 15, dare: 0.8, expandAt: 420, scoutEvery: 120, glideScout: true, raid: 4, raidEvery: 120, income: 1.25, patience: 180,
    mix: HARD_MIX, racerRaid: 120, guards: GUARDS.hard,
  },
  brutal: {
    ...NORMAL, scavs: 20, secondPitAt: 270, renownAt: [240, 480], lootCrew: [4, 6, 9], leaderEvery: 3, leadersMax: 3,
    sapperPer: 3, sappersMax: 6, kitesPer: 4, walkersPer: 4, firstWave: 210, waveEvery: 120, minWave: 8,
    jitter: 10, dare: 0.7, expandAt: 360, scoutEvery: 120, glideScout: true, eager: true, raid: 5, raidEvery: 120,
    income: 1.8, waveGrow: 3, sees: true, patience: null, mix: HARD_MIX, racerRaid: 100, guards: GUARDS.brutal,
  },
};
