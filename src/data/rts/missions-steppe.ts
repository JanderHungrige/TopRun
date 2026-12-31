import type { Difficulty } from './difficulty';
import { onlyMix, type PackParams } from './difficulty-packs';
import type { StewardParams } from './difficulty-stewards';
import type { Mission } from './mission-types';

// World 3 of the COMMAND campaign (doc 264): six missions in the steppe — the Warpacks in 1–2, the Stewards in 3–4 and both,
// allied against us, in 5–6 (doc 261). The kit comes back quicker than in the jungle; mission 2 is a rescue (doc 262).

/** Easy and Normal, where the lower difficulties are eased (doc 179). */
const low = (d: Difficulty): boolean => d === 'easy' || d === 'normal';

/** Mission 1: a camp on four fifths of its pay whose first wave comes after five minutes; no walkers, no kites, no storm. */
const grass = (p: PackParams, d: Difficulty): PackParams => ({
  ...p, mix: onlyMix(p.mix, ['gunner', 'patcher', 'torch']), firstWave: Math.max(300, p.firstWave + 60), renownAt: p.renownAt.slice(0, 1),
  walkersPer: 99, kitesPer: 99, cryWave: false, eager: false, expandAt: null, raid: 0, raidEvery: 0, income: p.income * (low(d) ? 0.8 : 0.85),
});

/** When the siege's first wave comes, by the difficulty: the column has to be at the gate about then. */
const SIEGE_AT: Readonly<Record<Difficulty, number>> = { easy: 330, normal: 290, hard: 260, brutal: 240 };

/** Mission 2: the camp that starves the outpost out: waves from four to five minutes, every second one for the outpost
 * (doc 262), renown 1 at most. */
const siege = (p: PackParams, d: Difficulty): PackParams => ({
  ...p, firstWave: SIEGE_AT[d], renownAt: p.renownAt.slice(0, 1), walkersPer: 99, expandAt: null,
  income: p.income * (low(d) ? 1 : 1.05),
});

/** Mission 3: ascension 1 at most, no rifts, no renewal gate; the first wave a minute later. */
const farm = (p: StewardParams): StewardParams => ({
  ...p, ascendAt: p.ascendAt.slice(0, 1), renewal: false, rifts: false, firstWave: p.firstWave + 60,
});

/** Mission 4: the Stewards in full; on Hard and Brutal a minute later and on 85 % of their pay (doc 229). */
const fullLight = (p: StewardParams, d: Difficulty): StewardParams =>
  (low(d) ? p : { ...p, firstWave: p.firstWave + 60, income: p.income * 0.85 });

/** One of two allies (doc 261): on a share of its table's pay (`hard`: on Hard and Brutal), its first wave later, so the two come in turns at first. */
const alliedPack = (share: number, later: number, walkers: boolean, hard = share) => (p: PackParams, d: Difficulty): PackParams => ({
  ...p, income: p.income * (low(d) ? share : hard), firstWave: p.firstWave + later, expandAt: null, ...(walkers ? {} : { renownAt: p.renownAt.slice(0, 1), walkersPer: 99 }),
});
const alliedLight = (share: number, later: number, full: boolean, hard = share) => (p: StewardParams, d: Difficulty): StewardParams => ({
  ...p, income: p.income * (low(d) ? share : hard), firstWave: p.firstWave + later, expandAt: null, ...(full ? {} : { ascendAt: p.ascendAt.slice(0, 1), renewal: false }),
});

export const STEPPE_MISSIONS: readonly Mission[] = [
  {
    id: 'c3m1', world: 3, number: 1, map: 'longgrass', enemy: { family: 'warpack', tune: grass },
    start: {
      minerals: 450, buildings: [{ kind: 'barracks', cx: 14, cy: 49 }, { kind: 'quarters', cx: 17, cy: 53 }],
      units: [
        { kind: 'rifleman', x: 13.5, y: 46.5 }, { kind: 'rifleman', x: 15.5, y: 46.5 }, { kind: 'flamer', x: 14.5, y: 45 },
        { kind: 'buggy', x: 11, y: 46 },
      ],
    },
    guard: {
      minerals: 100, buildings: [{ kind: 'redoubt', cx: 46, cy: 13 }, { kind: 'redoubt', cx: 50, cy: 19 }, { kind: 'pit', cx: 47, cy: 9 }],
      units: [{ kind: 'gunner', x: 49.5, y: 14.5 }, { kind: 'gunner', x: 47.5, y: 17.5 }, { kind: 'gunner', x: 52.5, y: 17.5 }, { kind: 'gunner', x: 50.5, y: 12.5 }],
    },
    unlocks: [
      'hq', 'generator', 'quarters', 'pump', 'barracks', 'depot', 'sandbags', 'fence', 'wall', 'gate', 'trench', 'mg', 'bunker', 'net',
      'crawler', 'engineer', 'rifleman', 'medic', 'flamer', 'sniper', 'mortar', 'minelayer', 'buggy', 'tank',
    ],
    goals: [{ type: 'burn', count: 60, text: 'rts.c.burnGrass' }, { type: 'destroy', kind: 'main', count: 1, text: 'rts.c.camp' }],
    bonus: [{ type: 'noLoss', what: 'buildings', text: 'rts.c.c1m2.b1' }, { type: 'within', text: 'rts.c.within' }],
    par: 16 * 60, name: 'rts.c.c3m1.name', brief: 'rts.c.c3m1.brief',
  },
  {
    id: 'c3m2', world: 3, number: 2, map: 'cutoff', enemy: { family: 'warpack', tune: siege },
    start: {
      minerals: 500, buildings: [{ kind: 'barracks', cx: 14, cy: 65 }, { kind: 'quarters', cx: 17, cy: 69 }, { kind: 'quarters', cx: 17, cy: 72 }],
      units: [
        { kind: 'rifleman', x: 13.5, y: 62.5 }, { kind: 'rifleman', x: 15.5, y: 62.5 }, { kind: 'rocket', x: 14.5, y: 61 },
        { kind: 'buggy', x: 11, y: 62 }, { kind: 'tank', x: 17.5, y: 62 },
      ],
    },
    outpost: {
      core: { kind: 'hq', cx: 36, cy: 19 },
      buildings: [
        { kind: 'generator', cx: 33, cy: 18 }, { kind: 'quarters', cx: 33, cy: 23 }, { kind: 'barracks', cx: 40, cy: 22 },
        { kind: 'mg', cx: 41, cy: 17 }, { kind: 'mg', cx: 38, cy: 26 }, { kind: 'mg', cx: 43, cy: 23 }, { kind: 'bunker', cx: 43, cy: 19 },
        { kind: 'sandbags', cx: 44, cy: 17 }, { kind: 'sandbags', cx: 44, cy: 18 }, { kind: 'sandbags', cx: 44, cy: 21 }, { kind: 'sandbags', cx: 44, cy: 22 },
        { kind: 'sandbags', cx: 35, cy: 27 }, { kind: 'sandbags', cx: 36, cy: 27 }, { kind: 'sandbags', cx: 40, cy: 27 }, { kind: 'sandbags', cx: 41, cy: 27 },
      ],
      units: [
        { kind: 'rifleman', x: 42.5, y: 21.5 }, { kind: 'rifleman', x: 40, y: 17.5 }, { kind: 'rifleman', x: 37.5, y: 24.5 },
        { kind: 'rocket', x: 41, y: 20 }, { kind: 'medic', x: 39.5, y: 20.5 },
      ],
      minerals: 400, fuel: 150,
    },
    guard: { // a picket at each bridge, and the camp's own
      minerals: 700, buildings: [
        { kind: 'pit', cx: 60, cy: 17 }, { kind: 'redoubt', cx: 57, cy: 19 }, { kind: 'redoubt', cx: 61, cy: 23 }, { kind: 'pit', cx: 58, cy: 8 },
        { kind: 'redoubt', cx: 22, cy: 36 }, { kind: 'redoubt', cx: 51, cy: 36 }, { kind: 'redoubt', cx: 59, cy: 13 }, { kind: 'redoubt', cx: 62, cy: 20 },
      ],
      units: [
        { kind: 'gunner', x: 26.5, y: 35.5 }, { kind: 'gunner', x: 49.5, y: 35.5 }, { kind: 'gunner', x: 62.5, y: 15.5 }, { kind: 'gunner', x: 63.5, y: 17.5 },
        { kind: 'gunner', x: 61.5, y: 11.5 }, { kind: 'brawler', x: 64.5, y: 18.5 }, { kind: 'lobber', x: 63.5, y: 14 },
        { kind: 'scav', x: 70.5, y: 10 }, { kind: 'scav', x: 70.5, y: 13 }, { kind: 'scav', x: 70.5, y: 16 },
      ],
    },
    unlocks: ['rocket', 'ambulance', 'carrier', 'tower'],
    goals: [
      { type: 'reach', text: 'rts.c.reach' }, { type: 'keep', text: 'rts.c.keep' },
      { type: 'destroy', kind: 'main', count: 1, text: 'rts.c.camp' },
    ],
    bonus: [{ type: 'noLoss', what: 'buildings', text: 'rts.c.c1m2.b1' }, { type: 'within', text: 'rts.c.within' }],
    par: 22 * 60, name: 'rts.c.c3m2.name', brief: 'rts.c.c3m2.brief',
  },
  {
    id: 'c3m3', world: 3, number: 3, map: 'granary', enemy: { family: 'steward', tune: farm }, start: { minerals: 400 },
    unlocks: [
      'armoury', 'lab', 'flak', 'artillery', 'infantryWeapons', 'infantryArmour', 'vehicleWeapons', 'vehicleArmour', 'ballistics', 'smoke',
    ],
    goals: [
      { type: 'destroy', kind: 'chamber', count: 2, text: 'rts.c.c3m3.g1' },
      { type: 'destroy', kind: 'main', count: 1, text: 'rts.c.beacon' },
    ],
    bonus: [{ type: 'noLoss', what: 'vehicles', text: 'rts.c.c1m3.b1' }, { type: 'within', text: 'rts.c.within' }],
    par: 23 * 60, name: 'rts.c.c3m3.name', brief: 'rts.c.c3m3.brief',
  },
  {
    id: 'c3m4', world: 3, number: 4, map: 'deadline', enemy: { family: 'steward', tune: fullLight }, start: { minerals: 400 },
    unlocks: ['airfield', 'gunship', 'lifter', 'flakTank', 'commando'],
    goals: [{ type: 'destroy', kind: 'main', count: 1, text: 'rts.c.beacon' }],
    bonus: [{ type: 'destroy', kind: 'spire', count: 2, text: 'rts.c.c3m4.b1' }, { type: 'within', text: 'rts.c.within' }],
    par: 24 * 60, name: 'rts.c.c3m4.name', brief: 'rts.c.c3m4.brief',
  },
  {
    id: 'c3m5', world: 3, number: 5, map: 'cause', enemy: { family: 'warpack', tune: alliedPack(0.9, 15, true, 1.15) },
    ally: { family: 'steward', tune: alliedLight(0.9, 50, false, 1.15) },
    start: {
      minerals: 800, buildings: [
        { kind: 'barracks', cx: 35, cy: 46 }, { kind: 'depot', cx: 37, cy: 51 }, { kind: 'quarters', cx: 30, cy: 56 }, { kind: 'quarters', cx: 41, cy: 55 }, { kind: 'generator', cx: 33, cy: 55 },
      ],
      units: [
        { kind: 'rifleman', x: 27, y: 46.5 }, { kind: 'rifleman', x: 39.5, y: 47 }, { kind: 'rocket', x: 28.5, y: 48 }, { kind: 'rocket', x: 38, y: 48 },
      ],
    },
    unlocks: ['stomper', 'incendiary'],
    goals: [{ type: 'hold', seconds: 12 * 60, text: 'rts.c.hold' }],
    bonus: [{ type: 'noLoss', what: 'buildings', text: 'rts.c.c1m2.b1' }, { type: 'kill', kind: 'walker', count: 3, text: 'rts.c.c3m5.b2' }],
    par: 12 * 60, name: 'rts.c.c3m5.name', brief: 'rts.c.c3m5.brief',
  },
  {
    id: 'c3m6', world: 3, number: 6, map: 'horizon', enemy: { family: 'warpack', tune: alliedPack(0.75, 60, true) },
    ally: { family: 'steward', tune: alliedLight(0.75, 150, true) }, start: { minerals: 600 },
    unlocks: ['strafer', 'fusion'],
    goals: [
      { type: 'destroy', kind: 'camp', count: 1, text: 'rts.c.camp' }, { type: 'destroy', kind: 'beacon', count: 1, text: 'rts.c.beacon' },
    ],
    bonus: [{ type: 'burn', count: 80, text: 'rts.c.burnGrass' }, { type: 'within', text: 'rts.c.within' }],
    par: 32 * 60, name: 'rts.c.c3m6.name', brief: 'rts.c.c3m6.brief',
  },
];
