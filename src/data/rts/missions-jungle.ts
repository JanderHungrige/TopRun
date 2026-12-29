import type { Difficulty, HiveParams } from './difficulty';
import type { PackParams } from './difficulty-packs';
import { onlySwarm } from './difficulty-swarm';
import type { Mission } from './mission-types';

// World 2 of the COMMAND campaign (doc 226): six missions in the jungle, the Swarm in 1–4 (the jungle is its home) and
// the Warpacks in 5–6. A new landing with a larger first kit than the desert's; the rest comes back over the six.

/** A wave or a step that never comes. */
const NEVER = 1e9;

/** Easy and Normal, where the lower difficulties are eased (doc 179). */
const low = (d: Difficulty): boolean => d === 'easy' || d === 'normal';

/** Mission 1: a hive on four fifths of the plain pay (half until doc 229: the mission was over in under five minutes)
 * that never attacks, scouts, raids, expands, evolves or flies; none of wave 18's kinds. */
const sleepy = (p: HiveParams, d: Difficulty): HiveParams => ({
  ...p, mix: onlySwarm(p.mix, []), drones: 8, firstNestDrones: 8, secondNestAt: NEVER, firstWave: NEVER, raid: 0,
  raidEvery: 0, scoutAt: 0, scoutEvery: 0, expandAt: null, evolveAt: [], tapsAt: [], income: low(d) ? 0.8 : p.income * 0.8,
  glidersPer: 99, brutesPer: 99, bombardsPer: 99, eager: false, afterEvolve: false,
});

/** Mission 2: waves from 75 s at half the usual gap, growing; evolution 1 after six minutes; no expanding, raids,
 * scouts or fliers; of wave 18's kinds bursters and borers. The hold stays a lesson on every level: on Easy and Normal
 * the waves grow by two and the hive mines 5 % less (doc 229); on Hard and Brutal, whose table is richer, it gets three
 * quarters of its pay, four drones fewer, the first wave at 120 s and three quarters of its gap (doc 226). */
const waves = (p: HiveParams, d: Difficulty): HiveParams => {
  const t: HiveParams = {
    ...p, mix: onlySwarm(p.mix, ['burster', 'borer']), firstWave: 75, waveEvery: Math.round(p.waveEvery / 2), dare: 0,
    eager: false, expandAt: null, evolveAt: [360], raid: 0, raidEvery: 0, scoutAt: 0, scoutEvery: 0, glidersPer: 99,
    bombardsPer: 99, afterEvolve: false,
  };
  if (low(d)) return { ...t, waveGrow: 2, income: p.income * 0.95 };
  return { ...t, income: p.income * 0.75, drones: p.drones - 4, firstWave: 120, waveEvery: Math.round((p.waveEvery * 3) / 4), waveGrow: 2 };
};

/** Mission 3: the usual waves a minute later, evolution 1 at most, no fliers (the commander has no flak yet); on Easy
 * and Normal it mines 5 % less than its table (doc 229); of wave 18's kinds bursters, quills, borers and nurses. */
const delta = (p: HiveParams, d: Difficulty): HiveParams => ({
  ...p, mix: onlySwarm(p.mix, ['burster', 'quill', 'borer', 'nurse']), firstWave: p.firstWave + 60,
  evolveAt: p.evolveAt.slice(0, 1), glidersPer: 99, raid: 0, raidEvery: 0, income: low(d) ? p.income * 0.95 : p.income,
});

/** Mission 4: on Hard and Brutal the first wave comes 90 s later and the hive mines 15 % less — the commander's tech
 * starts from nothing (doc 229). */
const hollow = (p: HiveParams, d: Difficulty): HiveParams =>
  (low(d) ? p : { ...p, firstWave: p.firstWave + 90, income: p.income * 0.85 });

/** Mission 5: renown 1 at most (no walkers); the first wave a minute later, on Hard and Brutal two (doc 229). */
const stilts = (p: PackParams, d: Difficulty): PackParams =>
  ({ ...p, renownAt: p.renownAt.slice(0, 1), walkersPer: 99, firstWave: p.firstWave + (low(d) ? 60 : 120) });

/** Mission 6: the first wave comes 90 s later, on Easy and Normal two minutes, and there the camp mines a fifth less — it
 * is the first full Warpack camp of this world, with walkers and the storm (doc 229). */
const heart = (p: PackParams, d: Difficulty): PackParams =>
  ({ ...p, firstWave: p.firstWave + (low(d) ? 120 : 90), income: low(d) ? p.income * 0.8 : p.income });

export const JUNGLE_MISSIONS: readonly Mission[] = [
  {
    id: 'c2m1', world: 2, number: 1, map: 'canopy', enemy: { family: 'swarm', tune: sleepy },
    start: {
      minerals: 400, buildings: [{ kind: 'barracks', cx: 11, cy: 36 }, { kind: 'quarters', cx: 12, cy: 40 }],
      units: [
        { kind: 'rifleman', x: 11.5, y: 34.5 }, { kind: 'rifleman', x: 13.5, y: 34.5 }, { kind: 'flamer', x: 12.5, y: 33 },
        { kind: 'buggy', x: 10, y: 33.5 },
      ],
    },
    unlocks: [
      'hq', 'generator', 'quarters', 'pump', 'barracks', 'depot', 'sandbags', 'fence', 'wall', 'gate', 'trench', 'mg',
      'bunker', 'crawler', 'engineer', 'rifleman', 'medic', 'flamer', 'buggy', 'sniper',
    ],
    goals: [{ type: 'burn', count: 12, text: 'rts.c.burn' }, { type: 'destroy', kind: 'main', count: 1, text: 'rts.c.hive' }],
    bonus: [{ type: 'noLoss', what: 'squads', text: 'rts.c.c1m1.b1' }, { type: 'within', text: 'rts.c.within' }],
    par: 13 * 60, name: 'rts.c.c2m1.name', brief: 'rts.c.c2m1.brief',
  },
  {
    id: 'c2m2', world: 2, number: 2, map: 'firebreak', enemy: { family: 'swarm', tune: waves },
    start: {
      minerals: 600, buildings: [{ kind: 'barracks', cx: 34, cy: 49 }, { kind: 'depot', cx: 38, cy: 52 }, { kind: 'quarters', cx: 34, cy: 56 }],
      units: [{ kind: 'rifleman', x: 34.5, y: 47.5 }, { kind: 'rifleman', x: 36.5, y: 47.5 }, { kind: 'flamer', x: 35.5, y: 46 }],
    },
    unlocks: ['net', 'mortar', 'minelayer'],
    goals: [{ type: 'hold', seconds: 10 * 60, text: 'rts.c.hold' }],
    bonus: [{ type: 'burn', count: 40, text: 'rts.c.burn' }, { type: 'noLoss', what: 'buildings', text: 'rts.c.c1m2.b1' }],
    par: 10 * 60, name: 'rts.c.c2m2.name', brief: 'rts.c.c2m2.brief',
  },
  {
    id: 'c2m3', world: 2, number: 3, map: 'delta', enemy: { family: 'swarm', tune: delta }, start: {},
    unlocks: ['tank', 'ambulance', 'carrier'],
    goals: [
      { type: 'destroy', kind: 'nest', count: 2, text: 'rts.c.c2m3.g1' },
      { type: 'destroy', kind: 'main', count: 1, text: 'rts.c.hive' },
    ],
    bonus: [{ type: 'noLoss', what: 'vehicles', text: 'rts.c.c1m3.b1' }, { type: 'within', text: 'rts.c.within' }],
    par: 19 * 60, name: 'rts.c.c2m3.name', brief: 'rts.c.c2m3.brief',
  },
  {
    id: 'c2m4', world: 2, number: 4, map: 'hollow', enemy: { family: 'swarm', tune: hollow }, start: {},
    unlocks: [
      'armoury', 'lab', 'tower', 'flak', 'rocket', 'artillery', 'commando', 'infantryWeapons', 'infantryArmour',
      'vehicleWeapons', 'vehicleArmour', 'ballistics', 'incendiary',
    ],
    goals: [{ type: 'destroy', kind: 'main', count: 1, text: 'rts.c.hive' }],
    bonus: [{ type: 'kill', kind: 'brute', count: 2, text: 'rts.c.c2m4.b1' }, { type: 'within', text: 'rts.c.within' }],
    par: 23 * 60, name: 'rts.c.c2m4.name', brief: 'rts.c.c2m4.brief',
  },
  {
    id: 'c2m5', world: 2, number: 5, map: 'stilts', enemy: { family: 'warpack', tune: stilts }, start: {},
    unlocks: ['airfield', 'gunship', 'lifter', 'flakTank'],
    goals: [{ type: 'destroy', kind: 'main', count: 1, text: 'rts.c.camp' }],
    bonus: [{ type: 'destroy', kind: 'pit', count: 2, text: 'rts.c.c2m5.b1' }, { type: 'within', text: 'rts.c.within' }],
    par: 21 * 60, name: 'rts.c.c2m5.name', brief: 'rts.c.c2m5.brief',
  },
  {
    id: 'c2m6', world: 2, number: 6, map: 'heart', enemy: { family: 'warpack', tune: heart }, start: {},
    unlocks: ['stomper', 'strafer', 'fusion'],
    goals: [{ type: 'destroy', kind: 'main', count: 1, text: 'rts.c.camp' }],
    bonus: [{ type: 'burn', count: 60, text: 'rts.c.burn' }, { type: 'within', text: 'rts.c.within' }],
    par: 21 * 60, name: 'rts.c.c2m6.name', brief: 'rts.c.c2m6.brief',
  },
];
