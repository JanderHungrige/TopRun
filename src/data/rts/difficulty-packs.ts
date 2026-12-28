import type { Difficulty, WaveParams } from './difficulty';

// The Warpacks on each difficulty (doc 158): the shared wave steps of the Swarm (doc 141), and the pack brain's own —
// scavs, the loot crew, pits and the yard, renown, the mix, when it storms. Times in match seconds.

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
}

const NORMAL: PackParams = {
  scavs: 14, firstPitScavs: 8, secondPitAt: 330, renownAt: [300, 660], lootCrew: [3, 5, 7], fieldLoot: true,
  cryWave: true, lobbersPer: 1, leaderEvery: 4, leadersMax: 2, sapperPer: 4, sappersMax: 4, kitesPer: 5, walkersPer: 6,
  stormFront: 8, smartStorm: true,
  firstWave: 360, waveEvery: 150, minWave: 6, waveGrow: 2, jitter: 20, dare: 0.9, defend: 14, expandAt: 720,
  scoutAt: 90, scoutEvery: 180, glideScout: false, eager: false, afterEvolve: true, raid: 0, raidEvery: 0, income: 1,
  sees: false,
};

export const PACKS: Readonly<Record<Difficulty, PackParams>> = {
  easy: {
    ...NORMAL, scavs: 7, secondPitAt: 600, renownAt: [720], lootCrew: [2, 3, 3], fieldLoot: false, cryWave: false,
    leaderEvery: 6, leadersMax: 1, sapperPer: 8, sappersMax: 2, kitesPer: 8, walkersPer: 99, smartStorm: false,
    firstWave: 450, waveEvery: 200, minWave: 4, waveGrow: 1, jitter: 30, dare: 0, defend: 12, expandAt: null, scoutAt: 0,
    scoutEvery: 0, afterEvolve: false,
  },
  normal: NORMAL,
  hard: {
    ...NORMAL, scavs: 18, secondPitAt: 300, renownAt: [270, 510], lootCrew: [3, 6, 8], leaderEvery: 3, leadersMax: 3,
    sapperPer: 3, sappersMax: 6, kitesPer: 4, walkersPer: 3, firstWave: 240, waveEvery: 130, minWave: 8, waveGrow: 2,
    jitter: 15, dare: 0.8, expandAt: 420, scoutEvery: 120, glideScout: true, raid: 4, raidEvery: 120, income: 1.2,
  },
  brutal: {
    ...NORMAL, scavs: 20, secondPitAt: 270, renownAt: [240, 480], lootCrew: [4, 6, 9], leaderEvery: 3, leadersMax: 3,
    sapperPer: 3, sappersMax: 6, kitesPer: 4, walkersPer: 4, firstWave: 210, waveEvery: 120, minWave: 8, waveGrow: 2,
    jitter: 10, dare: 0.7, expandAt: 360, scoutEvery: 120, glideScout: true, eager: true, raid: 5, raidEvery: 120,
    income: 1.45, sees: true,
  },
};
