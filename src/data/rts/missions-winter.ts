import type { Difficulty, HiveParams } from './difficulty';
import { onlyMix, type PackParams } from './difficulty-packs';
import type { StewardParams } from './difficulty-stewards';
import { onlySwarm } from './difficulty-swarm';
import type { Mission } from './mission-types';

// World 4 of the COMMAND campaign (doc 271): six missions in the snow — the Warpacks in 1–2, the Swarm in 3 and 5, the
// Stewards in 4 and 6 — and one that nobody has to play, the last stove. What is new is the cold (doc 267): a heat plant in
// mission 1, the field kitchen in mission 2.

const NEVER = 1e9;
/** Easy and Normal, where the lower difficulties are eased (doc 179). */
const low = (d: Difficulty): boolean => d === 'easy' || d === 'normal';

/** Mission 1: a camp on four fifths of its pay whose first wave comes after five minutes; no walkers, no kites, no storm. */
const firstSnow = (p: PackParams, d: Difficulty): PackParams => ({
  ...p, mix: onlyMix(p.mix, ['gunner', 'patcher', 'torch']), firstWave: Math.max(300, p.firstWave + 60), renownAt: p.renownAt.slice(0, 1),
  walkersPer: 99, kitesPer: 99, cryWave: false, eager: false, expandAt: null, raid: 0, raidEvery: 0, income: p.income * (low(d) ? 0.8 : 0.85),
});

/** Mission 2: the camp at the road's end: the first wave a minute later, renown 1 at most, no second camp. */
const road = (p: PackParams, d: Difficulty): PackParams => ({
  ...p, firstWave: p.firstWave + 60, renownAt: p.renownAt.slice(0, 1), walkersPer: 99, expandAt: null, income: p.income * (low(d) ? 0.9 : 1),
});

/** Mission 3: a night of waves at two thirds of the usual gap, growing by two; evolution 1 after five minutes, which brings the
 * brutes the bonus asks for; no fliers, no raids. */
const night = (p: HiveParams, d: Difficulty): HiveParams => ({
  ...p, mix: onlySwarm(p.mix, ['burster', 'quill', 'nurse']), firstWave: low(d) ? 150 : 130, waveEvery: Math.round((p.waveEvery * 2) / 3), dare: 0, waveGrow: 2,
  eager: false, expandAt: null, evolveAt: [300], raid: 0, raidEvery: 0, scoutAt: 0, scoutEvery: 0, glidersPer: 99, bombardsPer: 99, brutesPer: 6,
  afterEvolve: false, income: p.income * (low(d) ? 0.95 : 0.8),
});

/** Missions 4 and 6: the Stewards in full; on Hard and Brutal a minute later and on 85 % of their pay (doc 229). */
const fullLight = (p: StewardParams, d: Difficulty): StewardParams =>
  (low(d) ? p : { ...p, firstWave: p.firstWave + 60, income: p.income * 0.85 });

/** Mission 5: the hive in full; the first wave 90 s later on Hard and Brutal and 15 % less pay (doc 229). */
const broods = (p: HiveParams, d: Difficulty): HiveParams =>
  (low(d) ? p : { ...p, firstWave: p.firstWave + 90, income: p.income * 0.85 });

/** The last stove: a band with a full purse and no mine. It spends what it has in ten minutes, wave by wave. */
const band = (p: PackParams, d: Difficulty): PackParams => ({
  ...p, mix: onlyMix(p.mix, ['gunner', 'torch']), scavs: 0, firstPitScavs: NEVER, secondPitAt: NEVER, lootCrew: [0, 0, 0], fieldLoot: false,
  firstWave: 120, waveEvery: low(d) ? 100 : 85, minWave: 3, waveGrow: 1, dare: 0, renownAt: [], expandAt: null, raid: 0, raidEvery: 0, racerRaid: 0,
  kitesPer: 99, walkersPer: 99, cryWave: false, eager: false, afterEvolve: false, scoutAt: 0, scoutEvery: 0,
});

const WITHIN = { type: 'within', text: 'rts.c.within' } as const;
const NO_BUILDING = { type: 'noLoss', what: 'buildings', text: 'rts.c.c1m2.b1' } as const;
const NO_VEHICLE = { type: 'noLoss', what: 'vehicles', text: 'rts.c.c1m3.b1' } as const;

const FIRST_HALF: readonly Mission[] = [
  {
    id: 'c4m1', world: 4, number: 1, map: 'snowfall', enemy: { family: 'warpack', tune: firstSnow },
    start: {
      minerals: 500, fuel: 40, buildings: [{ kind: 'barracks', cx: 14, cy: 49 }, { kind: 'quarters', cx: 17, cy: 54 }],
      units: [
        { kind: 'rifleman', x: 13.5, y: 46.5 }, { kind: 'rifleman', x: 15.5, y: 46.5 }, { kind: 'flamer', x: 14.5, y: 45 }, { kind: 'buggy', x: 11, y: 46 },
      ],
    },
    guard: {
      minerals: 100, buildings: [{ kind: 'redoubt', cx: 46, cy: 14 }, { kind: 'redoubt', cx: 51, cy: 19 }, { kind: 'pit', cx: 47, cy: 9 }],
      units: [{ kind: 'gunner', x: 49.5, y: 15.5 }, { kind: 'gunner', x: 47.5, y: 17.5 }, { kind: 'gunner', x: 50.5, y: 17.5 }],
    },
    unlocks: [
      'hq', 'generator', 'heater', 'brazier', 'quarters', 'pump', 'barracks', 'depot', 'sandbags', 'fence', 'wall', 'gate', 'trench', 'mg', 'bunker', 'net',
      'crawler', 'engineer', 'rifleman', 'medic', 'flamer', 'sniper', 'mortar', 'minelayer', 'buggy', 'tank',
    ],
    goals: [{ type: 'build', kind: 'heater', count: 1, text: 'rts.c.c4m1.g1' }, { type: 'destroy', kind: 'main', count: 1, text: 'rts.c.camp' }],
    bonus: [NO_BUILDING, WITHIN],
    par: 17 * 60, name: 'rts.c.c4m1.name', brief: 'rts.c.c4m1.brief',
  },
  {
    id: 'c4m2', world: 4, number: 2, map: 'firelight', enemy: { family: 'warpack', tune: road },
    start: {
      minerals: 550, fuel: 60, buildings: [{ kind: 'barracks', cx: 14, cy: 37 }, { kind: 'quarters', cx: 15, cy: 42 }, { kind: 'heater', cx: 12, cy: 34 }],
      units: [
        { kind: 'rifleman', x: 18.5, y: 37.5 }, { kind: 'rifleman', x: 18.5, y: 40.5 }, { kind: 'buggy', x: 19, y: 43 }, { kind: 'kitchen', x: 18, y: 39 },
      ],
    },
    outpost: {
      core: { kind: 'hq', cx: 67, cy: 39 }, quiet: true, by: 'kitchen',
      buildings: [
        { kind: 'generator', cx: 71, cy: 41 }, { kind: 'quarters', cx: 66, cy: 43 }, { kind: 'heater', cx: 70, cy: 36 }, { kind: 'mg', cx: 67, cy: 34 }, { kind: 'bunker', cx: 62, cy: 42 },
        { kind: 'sandbags', cx: 60, cy: 38 }, { kind: 'sandbags', cx: 60, cy: 39 }, { kind: 'sandbags', cx: 60, cy: 42 }, { kind: 'sandbags', cx: 60, cy: 43 },
      ],
      units: [{ kind: 'rifleman', x: 65, y: 40 }, { kind: 'rifleman', x: 65, y: 42 }, { kind: 'medic', x: 70.5, y: 39.5 }],
      minerals: 350, fuel: 0,
    },
    guard: {
      minerals: 200, buildings: [{ kind: 'redoubt', cx: 62, cy: 17 }, { kind: 'redoubt', cx: 68, cy: 19 }, { kind: 'pit', cx: 62, cy: 10 }],
      units: [
        { kind: 'gunner', x: 64.5, y: 17.5 }, { kind: 'gunner', x: 66.5, y: 18.5 }, { kind: 'gunner', x: 44.5, y: 40 }, { kind: 'gunner', x: 46.5, y: 39 }, { kind: 'brawler', x: 45.5, y: 41 },
      ],
    },
    unlocks: ['kitchen', 'ambulance', 'carrier', 'tower'],
    goals: [
      { type: 'reach', text: 'rts.c.c4m2.g1' }, { type: 'keep', text: 'rts.c.keep' }, { type: 'destroy', kind: 'main', count: 1, text: 'rts.c.camp' },
    ],
    bonus: [NO_VEHICLE, WITHIN],
    par: 22 * 60, name: 'rts.c.c4m2.name', brief: 'rts.c.c4m2.brief',
  },
  {
    id: 'c4m3', world: 4, number: 3, map: 'boiler', enemy: { family: 'swarm', tune: night }, cold: { fall: 1 },
    start: {
      minerals: 700, fuel: 100, buildings: [
        { kind: 'heater', cx: 34, cy: 37 }, { kind: 'barracks', cx: 29, cy: 31 }, { kind: 'depot', cx: 37, cy: 41 }, { kind: 'quarters', cx: 24, cy: 40 }, { kind: 'quarters', cx: 29, cy: 44 },
      ],
      units: [
        { kind: 'rifleman', x: 33.5, y: 30.5 }, { kind: 'rifleman', x: 35, y: 31.5 }, { kind: 'rifleman', x: 41.5, y: 38.5 }, { kind: 'flamer', x: 22.5, y: 37.5 },
      ],
    },
    unlocks: [
      'armoury', 'lab', 'flak', 'rocket', 'artillery', 'infantryWeapons', 'infantryArmour', 'vehicleWeapons', 'vehicleArmour', 'ballistics', 'smoke',
    ],
    goals: [{ type: 'hold', seconds: 12 * 60, text: 'rts.c.c4m3.g1' }],
    bonus: [NO_BUILDING, { type: 'kill', kind: 'brute', count: 3, text: 'rts.c.c4m3.b2' }],
    par: 12 * 60, name: 'rts.c.c4m3.name', brief: 'rts.c.c4m3.brief',
  },
];

const SECOND_HALF: readonly Mission[] = [
  {
    id: 'c4m4', world: 4, number: 4, map: 'thinice', enemy: { family: 'steward', tune: fullLight }, start: { minerals: 450, fuel: 50 },
    unlocks: ['airfield', 'gunship', 'lifter', 'flakTank', 'commando'],
    goals: [{ type: 'destroy', kind: 'main', count: 1, text: 'rts.c.beacon' }],
    bonus: [NO_VEHICLE, WITHIN],
    par: 24 * 60, name: 'rts.c.c4m4.name', brief: 'rts.c.c4m4.brief',
  },
  {
    id: 'c4m5', world: 4, number: 5, map: 'hatchery', enemy: { family: 'swarm', tune: broods }, start: { minerals: 450, fuel: 50 },
    unlocks: ['stomper', 'incendiary'],
    goals: [{ type: 'destroy', kind: 'main', count: 1, text: 'rts.c.hive' }],
    bonus: [{ type: 'letSleep', most: 2, text: 'rts.c.c4m5.b1' }, WITHIN],
    par: 24 * 60, name: 'rts.c.c4m5.name', brief: 'rts.c.c4m5.brief',
  },
  {
    id: 'c4m6', world: 4, number: 6, map: 'sunwell', enemy: { family: 'steward', tune: fullLight }, start: { minerals: 600, fuel: 80 },
    guard: { // a light at each gap of the valley
      buildings: [
        { kind: 'spire', cx: 48, cy: 36 }, { kind: 'spire', cx: 38, cy: 41 }, { kind: 'spire', cx: 57, cy: 41 }, { kind: 'spire', cx: 42, cy: 53 }, { kind: 'spire', cx: 53, cy: 53 },
      ],
    },
    unlocks: ['strafer', 'fusion'],
    goals: [{ type: 'lights', count: 5, text: 'rts.c.c4m6.g1' }, { type: 'destroy', kind: 'main', count: 1, text: 'rts.c.beacon' }],
    bonus: [NO_BUILDING, WITHIN],
    par: 30 * 60, name: 'rts.c.c4m6.name', brief: 'rts.c.c4m6.brief',
  },
  {
    id: 'c4x1', world: 4, number: 7, extra: { after: 3 }, map: 'laststove', enemy: { family: 'warpack', tune: band }, cold: { fall: 0.5, boilerOut: true },
    start: {
      minerals: 160, fuel: 30, buildings: [
        { kind: 'heater', cx: 25, cy: 22 }, { kind: 'barracks', cx: 16, cy: 17 }, { kind: 'depot', cx: 27, cy: 27 }, { kind: 'generator', cx: 19, cy: 18 },
        { kind: 'quarters', cx: 16, cy: 23 }, { kind: 'quarters', cx: 16, cy: 26 }, { kind: 'quarters', cx: 19, cy: 28 }, { kind: 'bunker', cx: 29, cy: 22 }, { kind: 'mg', cx: 23, cy: 17 },
      ],
      units: [
        { kind: 'engineer', x: 24, y: 25.5 }, { kind: 'rifleman', x: 24.5, y: 20.5 }, { kind: 'rifleman', x: 26.5, y: 20.5 }, { kind: 'rifleman', x: 28.5, y: 24.5 },
        { kind: 'rifleman', x: 23, y: 30.5 }, { kind: 'flamer', x: 28.5, y: 21.5 }, { kind: 'medic', x: 25.5, y: 25.5 }, { kind: 'mortar', x: 23.5, y: 26.5 },
      ],
    },
    guard: {
      minerals: 1400, buildings: [{ kind: 'pit', cx: 36, cy: 5 }, { kind: 'pit', cx: 42, cy: 9 }],
      units: [{ kind: 'brawler', x: 39.5, y: 9.5 }, { kind: 'brawler', x: 40.5, y: 11 }, { kind: 'gunner', x: 38.5, y: 10.5 }],
    },
    unlocks: ['brazier', 'sandbags'],
    goals: [{ type: 'stove', text: 'rts.c.c4x1.g1' }, { type: 'hold', seconds: 10 * 60, text: 'rts.c.c4x1.g2' }],
    bonus: [{ type: 'burnt', most: 4, text: 'rts.c.c4x1.b1' }, { type: 'noLoss', what: 'squads', most: 2, text: 'rts.c.c4x1.b2' }],
    par: 10 * 60, name: 'rts.c.c4x1.name', brief: 'rts.c.c4x1.brief',
  },
];

export const WINTER_MISSIONS: readonly Mission[] = [...FIRST_HALF, ...SECOND_HALF];
