import type { Difficulty } from './difficulty';
import { onlyMix, type PackParams } from './difficulty-packs';
import { onlyStewards, type StewardParams } from './difficulty-stewards';
import type { Mission, MissionId, Unlock } from './mission-types';
import { JUNGLE_MISSIONS } from './missions-jungle';
import { STEPPE_MISSIONS } from './missions-steppe';
import { WINTER_MISSIONS } from './missions-winter';

// World 1 of the COMMAND campaign (doc 173): six missions in the desert, the Warpacks in 1–4 and the Stewards in 5–6
// (owner); then world 2's, the jungle's (doc 226, missions-jungle.ts) and world 3's, the steppe's (doc 264, missions-steppe.ts) and
// world 4's, the winter's (doc 271, missions-winter.ts). Each tunes the family's difficulty table to its
// lesson, so the difficulty picked still counts.

/** A wave or a step that never comes. */
const NEVER = 1e9;

/** Mission 1: a few scavengers on half pay that never attack, scout, expand, rise in renown or fly; none of wave 16's
 * kinds (doc 201). */
const sleepy = (p: PackParams): PackParams => ({
  ...p, mix: onlyMix(p.mix, []), scavs: 4, firstPitScavs: 4, secondPitAt: NEVER, lootCrew: [0, 0, 0], income: p.income * 0.5, firstWave: NEVER, raid: 0, raidEvery: 0, scoutAt: 0, scoutEvery: 0, expandAt: null, renownAt: [], kitesPer: 99,
  walkersPer: 99, cryWave: false, fieldLoot: false, eager: false, afterEvolve: false,
});

/** Mission 2: early waves at half the usual gap; renown 1 after six minutes; no expanding, no kites, no walkers; of
 * wave 16's kinds pipe gunners and patchers (doc 201). */
const waves = (p: PackParams): PackParams => ({
  ...p, mix: onlyMix(p.mix, ['gunner', 'patcher']), firstWave: 75, waveEvery: Math.round(p.waveEvery / 2), dare: 0, eager: false, expandAt: null, renownAt: [360],
  kitesPer: 99, walkersPer: 99, raid: 0, raidEvery: 0, scoutAt: 0, scoutEvery: 0,
});

/** Easy and Normal, where the lower difficulties are eased (doc 179). */
const low = (d: Difficulty): boolean => d === 'easy' || d === 'normal';

/** Mission 3: the usual waves a minute later, renown 1 at most (no walkers), no kites; on Easy and Normal the camp
 * mines 5 % less than its table (15 % before doc 229 took a tenth off the table itself), since the player has no
 * armoury, rockets or artillery yet (doc 179); of wave 16's kinds gunners, patchers, harpooners and racers (doc 201). */
const camp = (p: PackParams, d: Difficulty): PackParams => ({
  ...p, mix: onlyMix(p.mix, ['gunner', 'patcher', 'harpooner', 'racer']), firstWave: p.firstWave + 60, renownAt: p.renownAt.slice(0, 1), kitesPer: 99, walkersPer: 99,
  income: low(d) ? p.income * 0.95 : p.income,
});

/** Mission 5: ascension 1 at most, no bulwarks, no renewal gate, no rifts; the first wave 90 s later, time to meet
 * the new enemy with the buggy first (doc 179). */
const firstContact = (p: StewardParams): StewardParams => ({
  ...p, mix: onlyStewards(p.mix, ['duelist', 'glint']), ascendAt: p.ascendAt.slice(0, 1), bulwarksPer: 99, renewal: false,
  rifts: false, firstWave: p.firstWave + 90,
});

/** Missions 4 and 6, the full camps: on Hard and Brutal the first wave comes a minute later and they mine 15 % less —
 * the commander's tech starts from nothing, theirs does not (doc 229). */
const fullCamp = <T extends PackParams | StewardParams>(p: T, d: Difficulty): T =>
  (low(d) ? p : { ...p, firstWave: p.firstWave + 60, income: p.income * 0.85 });

/** The desert's finale: the full camp on Hard; on Brutal its mines are held back by 7 % only (doc 240: on the new ground
 * the steady bot won it with 15 %). */
const lastCamp = (p: StewardParams, d: Difficulty): StewardParams =>
  (d === 'brutal' ? { ...p, firstWave: p.firstWave + 60, income: p.income * 0.93 } : fullCamp(p, d));

const DESERT_MISSIONS: readonly Mission[] = [
  {
    id: 'c1m1', world: 1, number: 1, map: 'landing', enemy: { family: 'warpack', tune: sleepy }, start: {},
    unlocks: ['hq', 'generator', 'quarters', 'barracks', 'sandbags', 'crawler', 'engineer', 'rifleman'],
    goals: [
      { type: 'build', kind: 'generator', count: 1, text: 'rts.c.c1m1.g1' },
      { type: 'build', kind: 'barracks', count: 1, text: 'rts.c.c1m1.g2' },
      { type: 'train', kind: 'rifleman', count: 3, text: 'rts.c.c1m1.g3' },
      { type: 'destroy', kind: 'main', count: 1, text: 'rts.c.c1m1.g4' },
    ],
    bonus: [{ type: 'noLoss', what: 'squads', text: 'rts.c.c1m1.b1' }, { type: 'within', text: 'rts.c.within' }],
    par: 12 * 60, name: 'rts.c.c1m1.name', brief: 'rts.c.c1m1.brief',
  },
  {
    id: 'c1m2', world: 1, number: 2, map: 'pass', enemy: { family: 'warpack', tune: waves },
    start: {
      minerals: 600, buildings: [{ kind: 'barracks', cx: 34, cy: 49 }, { kind: 'quarters', cx: 35, cy: 54 }],
      units: [{ kind: 'rifleman', x: 33, y: 47.5 }, { kind: 'rifleman', x: 35.5, y: 47.5 }],
    },
    unlocks: ['fence', 'wall', 'gate', 'trench', 'mg', 'bunker', 'medic', 'flamer'],
    goals: [{ type: 'hold', seconds: 10 * 60, text: 'rts.c.hold' }],
    bonus: [{ type: 'noLoss', what: 'buildings', text: 'rts.c.c1m2.b1' }, { type: 'build', kind: 'bunker', count: 1, text: 'rts.c.c1m2.b2' }],
    par: 10 * 60, name: 'rts.c.c1m2.name', brief: 'rts.c.c1m2.brief',
  },
  {
    id: 'c1m3', world: 1, number: 3, map: 'vents', enemy: { family: 'warpack', tune: camp },
    start: { buildings: [{ kind: 'barracks', cx: 10, cy: 28 }] },
    unlocks: ['pump', 'depot', 'tank', 'ambulance', 'carrier', 'minelayer'],
    goals: [
      { type: 'build', kind: 'pump', count: 2, text: 'rts.c.c1m3.g1' },
      { type: 'destroy', kind: 'main', count: 1, text: 'rts.c.camp' },
    ],
    bonus: [{ type: 'noLoss', what: 'vehicles', text: 'rts.c.c1m3.b1' }, { type: 'within', text: 'rts.c.within' }],
    par: 17 * 60, name: 'rts.c.c1m3.name', brief: 'rts.c.c1m3.brief',
  },
  {
    id: 'c1m4', world: 1, number: 4, map: 'dunes', enemy: { family: 'warpack', tune: fullCamp }, start: {},
    unlocks: [
      'armoury', 'lab', 'tower', 'flak', 'rocket', 'artillery', 'infantryWeapons', 'infantryArmour', 'vehicleWeapons',
      'vehicleArmour', 'ballistics', 'mortar',
    ],
    goals: [{ type: 'destroy', kind: 'main', count: 1, text: 'rts.c.camp' }],
    bonus: [{ type: 'kill', kind: 'ringleader', count: 2, text: 'rts.c.c1m4.b1' }, { type: 'within', text: 'rts.c.within' }],
    par: 21 * 60, name: 'rts.c.c1m4.name', brief: 'rts.c.c1m4.brief',
  },
  {
    id: 'c1m5', world: 1, number: 5, map: 'flats', enemy: { family: 'steward', tune: firstContact }, start: {},
    unlocks: ['buggy', 'sniper', 'net', 'flakTank', 'commando'],
    goals: [{ type: 'destroy', kind: 'main', count: 1, text: 'rts.c.beacon' }],
    bonus: [{ type: 'destroy', kind: 'spire', count: 3, text: 'rts.c.c1m5.b1' }, { type: 'within', text: 'rts.c.within' }],
    par: 25 * 60, name: 'rts.c.c1m5.name', brief: 'rts.c.c1m5.brief',
  },
  {
    id: 'c1m6', world: 1, number: 6, map: 'saltpan', enemy: { family: 'steward', tune: lastCamp }, start: {},
    unlocks: ['airfield', 'stomper', 'gunship', 'lifter', 'strafer', 'fusion'],
    goals: [{ type: 'destroy', kind: 'main', count: 1, text: 'rts.c.beacon' }],
    bonus: [{ type: 'destroy', kind: 'renewal', count: 1, text: 'rts.c.c1m6.b1' }, { type: 'within', text: 'rts.c.within' }],
    par: 25 * 60, name: 'rts.c.c1m6.name', brief: 'rts.c.c1m6.brief',
  },
];

export const MISSIONS: readonly Mission[] = [...DESERT_MISSIONS, ...JUNGLE_MISSIONS, ...STEPPE_MISSIONS, ...WINTER_MISSIONS];

export const MISSION_IDS: readonly MissionId[] = MISSIONS.map((m) => m.id);

/** A world's numbered missions: what wins it and what the next ones count on from; not those nobody has to play (doc 271). */
export const campaignOf = (world: number): Mission[] => MISSIONS.filter((m) => m.world === world && !m.extra);

export function missionOf(id: MissionId): Mission {
  const m = MISSIONS.find((x) => x.id === id);
  if (!m) throw new Error(`no mission ${id}`);
  return m;
}

/** What side 0 may make in a mission: its unlocks and those of every mission before it in its world; an extra one's are its own. */
export function allowedIn(id: MissionId): ReadonlySet<Unlock> {
  const mission = missionOf(id);
  if (mission.extra) return new Set(mission.unlocks);
  const out = new Set<Unlock>(['hq']);
  for (const m of campaignOf(mission.world)) if (m.number <= mission.number) for (const k of m.unlocks) out.add(k);
  return out;
}

/** The kinds a mission adds (shown NEW). */
export const newIn = (id: MissionId): ReadonlySet<Unlock> => new Set(missionOf(id).unlocks);
