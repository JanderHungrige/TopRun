import type { Difficulty, HiveParams } from './difficulty';
import { onlyHewers, type HewerParams } from './difficulty-hewers';
import type { StewardParams } from './difficulty-stewards';
import { onlySwarm } from './difficulty-swarm';
import type { Mission } from './mission-types';

// World 4 of the COMMAND campaign (doc 271): six missions in the snow — the Ice Hewers (doc 274) in 1–2, the Swarm in 3 and 5, the
// Stewards in 4 and 6 — and one that nobody has to play, the last stove. What is new is the cold (doc 267): a heat plant in
// mission 1, the field kitchen in mission 2.

const NEVER = 1e9;
/** Easy and Normal, where the lower difficulties are eased (doc 179). */
const low = (d: Difficulty): boolean => d === 'easy' || d === 'normal';

/** Mission 1: a hall on four fifths of its pay whose first wave comes after five minutes; only its foot, deep frost 1 at most, no horn. */
const firstSnow = (p: HewerParams, d: Difficulty): HewerParams => ({
  ...p, mix: onlyHewers(p.mix, ['damper', 'driftstalker']), firstWave: Math.max(300, p.firstWave + 60), frostAt: p.frostAt.slice(0, 1),
  callersMax: 0, horn: false, eager: false, expandAt: null, raid: 0, raidEvery: 0, income: p.income * (low(d) ? 0.8 : 0.85),
});

/** Mission 2: the hall beyond the road's end: the first wave a minute later, deep frost 1 at most, no second hall; sleds, birds and the horn. */
const road = (p: HewerParams, d: Difficulty): HewerParams => ({
  ...p, firstWave: p.firstWave + 60, frostAt: p.frostAt.slice(0, 1), expandAt: null, income: p.income * (low(d) ? 0.9 : 1),
});

/** Mission 3: a night of waves at two thirds of the usual gap, growing by two; evolution 1 after five minutes, which brings the
 * brutes the bonus asks for; no fliers, no raids. */
const night = (p: HiveParams, d: Difficulty): HiveParams => ({
  ...p, mix: onlySwarm(p.mix, ['burster', 'quill', 'nurse']), firstWave: low(d) ? 190 : 150, waveEvery: Math.round(p.waveEvery * (low(d) ? 0.75 : 0.67)), dare: 0, waveGrow: low(d) ? 1 : 2, minWave: low(d) ? 5 : p.minWave,
  eager: false, expandAt: null, evolveAt: [300], raid: 0, raidEvery: 0, scoutAt: 0, scoutEvery: 0, glidersPer: 99, bombardsPer: 99, brutesPer: 6,
  afterEvolve: false, income: p.income * (low(d) ? 0.85 : 0.8),
});

/** Missions 4 and 6: the Stewards in full, a minute later on Hard and Brutal. Only the commander pays for the cold, so they
 * have three quarters of their pay. */
const fullLight = (p: StewardParams, d: Difficulty): StewardParams =>
  ({ ...p, firstWave: p.firstWave + (low(d) ? 0 : 75), income: p.income * 0.75 });

/** Mission 6: their valley glows from the first second, so they raise chambers instead of spires: a fifth less pay from Hard on. */
const lastLight = (p: StewardParams, d: Difficulty): StewardParams => {
  const q = fullLight(p, d);
  return low(d) ? q : { ...q, income: q.income * 0.8 };
};

/** Mission 5: the hive in full; the first wave 90 s later on Hard and Brutal and 15 % less pay (doc 229). */
const broods = (p: HiveParams, d: Difficulty): HiveParams =>
  (low(d) ? p : { ...p, firstWave: p.firstWave + 90, income: p.income * 0.85 });

/** The last stove: a band that mines nothing; more of them come out of the night all the time, wave by wave, and go for the fire. */
const COMING: Readonly<Record<Difficulty, number>> = { easy: 5, normal: 7.5, hard: 10, brutal: 13 };
const band = (p: HewerParams, d: Difficulty): HewerParams => ({
  ...p, mix: onlyHewers(p.mix, []), cutters: 0, firstLodgeCutters: NEVER, secondLodgeAt: NEVER, callersMax: 0, horn: false,
  stipend: COMING[d], sees: false, defend: 7, firstWave: 100, waveEvery: low(d) ? 90 : 80, jitter: 8, minWave: low(d) ? 4 : 6, waveGrow: 1, patience: 60, dare: 0, frostAt: [], expandAt: null, raid: 0, raidEvery: 0,
  eager: false, afterEvolve: false, scoutAt: 0, scoutEvery: 0, snuff: { size: 1, every: low(d) ? 150 : 110 },
});

const WITHIN = { type: 'within', text: 'rts.c.within' } as const;
const NO_BUILDING = { type: 'noLoss', what: 'buildings', text: 'rts.c.c1m2.b1' } as const;
const NO_VEHICLE = { type: 'noLoss', what: 'vehicles', text: 'rts.c.c1m3.b1' } as const;

const FIRST_HALF: readonly Mission[] = [
  {
    id: 'c4m1', world: 4, number: 1, map: 'snowfall', enemy: { family: 'hewer', tune: firstSnow },
    start: {
      minerals: 500, fuel: 40, buildings: [{ kind: 'barracks', cx: 14, cy: 49 }, { kind: 'quarters', cx: 17, cy: 54 }],
      units: [
        { kind: 'rifleman', x: 13.5, y: 46.5 }, { kind: 'rifleman', x: 15.5, y: 46.5 }, { kind: 'flamer', x: 14.5, y: 45 }, { kind: 'buggy', x: 11, y: 46 },
      ],
    },
    guard: {
      minerals: 100, buildings: [{ kind: 'icesling', cx: 46, cy: 14 }, { kind: 'icesling', cx: 51, cy: 19 }, { kind: 'lodge', cx: 47, cy: 9 }],
      units: [{ kind: 'icethrower', x: 49.5, y: 15.5 }, { kind: 'axer', x: 47.5, y: 17.5 }, { kind: 'icethrower', x: 50.5, y: 17.5 }],
    },
    unlocks: [
      'hq', 'generator', 'heater', 'brazier', 'quarters', 'pump', 'barracks', 'depot', 'sandbags', 'fence', 'wall', 'gate', 'trench', 'mg', 'bunker', 'net',
      'crawler', 'engineer', 'rifleman', 'medic', 'flamer', 'sniper', 'mortar', 'minelayer', 'buggy', 'tank',
    ],
    goals: [{ type: 'build', kind: 'heater', count: 1, text: 'rts.c.c4m1.g1' }, { type: 'destroy', kind: 'main', count: 1, text: 'rts.c.icehall' }],
    bonus: [NO_BUILDING, WITHIN],
    par: 17 * 60, name: 'rts.c.c4m1.name', brief: 'rts.c.c4m1.brief',
  },
  {
    id: 'c4m2', world: 4, number: 2, map: 'firelight', enemy: { family: 'hewer', tune: road },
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
      minerals: 200, buildings: [{ kind: 'icesling', cx: 62, cy: 17 }, { kind: 'icesling', cx: 68, cy: 19 }, { kind: 'lodge', cx: 62, cy: 10 }],
      units: [
        { kind: 'icethrower', x: 64.5, y: 17.5 }, { kind: 'icethrower', x: 66.5, y: 18.5 }, { kind: 'driftstalker', x: 44.5, y: 40 }, { kind: 'icethrower', x: 46.5, y: 39 }, { kind: 'axer', x: 45.5, y: 41 },
      ],
    },
    unlocks: ['kitchen', 'ambulance', 'carrier', 'tower'],
    goals: [
      { type: 'reach', text: 'rts.c.c4m2.g1' }, { type: 'keep', text: 'rts.c.keep' }, { type: 'destroy', kind: 'main', count: 1, text: 'rts.c.icehall' },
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
    guard: {
      minerals: 450, // three hives round the boiler: a single one, near as it is, the starting squads burnt down in a minute and a half
      buildings: [
        { kind: 'hive', cx: 51, cy: 14 }, { kind: 'hive', cx: 8, cy: 47 }, { kind: 'nest', cx: 25, cy: 9 }, { kind: 'nest', cx: 52, cy: 8 }, { kind: 'nest', cx: 9, cy: 52 },
        { kind: 'lasher', cx: 28, cy: 14 }, { kind: 'lasher', cx: 34, cy: 13 }, { kind: 'lasher', cx: 49, cy: 19 }, { kind: 'lasher', cx: 13, cy: 48 },
      ],
      units: [
        { kind: 'brute', x: 29.5, y: 12.5, stays: true }, { kind: 'brute', x: 33.5, y: 11.5, stays: true }, { kind: 'spitter', x: 31.5, y: 11.5, stays: true },
        { kind: 'brute', x: 50.5, y: 18.5, stays: true }, { kind: 'spitter', x: 53, y: 18.5, stays: true },
        { kind: 'brute', x: 12.5, y: 46.5, stays: true }, { kind: 'spitter', x: 12.5, y: 50.5, stays: true },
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
    id: 'c4m6', world: 4, number: 6, map: 'sunwell', enemy: { family: 'steward', tune: lastLight }, start: { minerals: 600, fuel: 80 },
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
    id: 'c4x1', world: 4, number: 7, extra: { after: 3 }, map: 'laststove', enemy: { family: 'hewer', tune: band }, cold: { fall: 0.5, boilerOut: true },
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
      minerals: 300, buildings: [
        { kind: 'lodge', cx: 36, cy: 5 }, { kind: 'lodge', cx: 42, cy: 9 }, { kind: 'icesling', cx: 35, cy: 9 }, { kind: 'icesling', cx: 39, cy: 12 }, { kind: 'icesling', cx: 44, cy: 12 },
      ],
      units: [{ kind: 'axer', x: 39.5, y: 9.5 }, { kind: 'damper', x: 40.5, y: 11 }, { kind: 'icethrower', x: 38.5, y: 10.5 }, { kind: 'damper', x: 41.5, y: 10 }],
    },
    unlocks: ['brazier', 'sandbags'],
    goals: [{ type: 'stove', text: 'rts.c.c4x1.g1' }, { type: 'hold', seconds: 10 * 60, text: 'rts.c.c4x1.g2' }],
    bonus: [{ type: 'burnt', most: 4, text: 'rts.c.c4x1.b1' }, { type: 'noLoss', what: 'squads', most: 2, text: 'rts.c.c4x1.b2' }],
    par: 10 * 60, name: 'rts.c.c4x1.name', brief: 'rts.c.c4x1.brief',
  },
];

export const WINTER_MISSIONS: readonly Mission[] = [...FIRST_HALF, ...SECOND_HALF];
