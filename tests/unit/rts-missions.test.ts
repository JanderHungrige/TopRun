import { describe, expect, it } from 'vitest';
import { PACKS } from '../../src/data/rts/difficulty-packs';
import { MAPS } from '../../src/data/rts/maps';
import type { Mission } from '../../src/data/rts/mission-types';
import { allowedIn, MISSIONS, missionOf } from '../../src/data/rts/missions';
import { addBuilding, makeMatch, type Match } from '../../src/game/rts/match';
import { issue } from '../../src/game/rts/match-orders';
import { banned, researchRefusal } from '../../src/game/rts/match-tech';
import { makeMissionMatch, missionBrain, tickMission } from '../../src/game/rts/mission';
import { missionStars, newRun, noteDifficulty, objectiveMet, parSeconds, stepMission } from '../../src/game/rts/objectives';
import { UI_DE_RTS } from '../../src/i18n/ui-de-rts';
import { UI_EN_RTS } from '../../src/i18n/ui-en-rts';

// The COMMAND campaign's missions (doc 173): the table, unlocks, objectives, stars and the tamed enemy.

const say = (m: Match, ...events: Match['events']): void => {
  m.events.length = 0;
  m.events.push(...events);
};
const trained = (kind: 'rifleman' | 'tank', id = 900): Match['events'][number] => ({ type: 'trained', side: 0, kind, id });
const death = (side: 0 | 1, kind: Parameters<typeof banned>[2], building = false): Match['events'][number] =>
  ({ type: 'death', side, kind: kind as never, x: 1, y: 1, building, size: 1 });
const enemyMain = (m: Match): Match['buildings'][number] => m.buildings.find((b) => b.side === 1 && b.size === 3)!;
function razeEnemyMain(m: Match): void {
  const b = enemyMain(m);
  b.hp = 0;
  m.buildings = m.buildings.filter((x) => x !== b);
}

describe('the mission table (doc 173)', () => {
  it('holds six missions a world in order on maps of their family, two bonuses each, texts in both languages', () => {
    const desert = MISSIONS.filter((m) => m.world === 1);
    expect(desert.map((m) => m.id)).toEqual(['c1m1', 'c1m2', 'c1m3', 'c1m4', 'c1m5', 'c1m6']);
    expect(desert.map((m) => m.number)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(desert.map((m) => m.enemy.family)).toEqual(['warpack', 'warpack', 'warpack', 'warpack', 'steward', 'steward']);
    for (const m of MISSIONS) {
      expect(MAPS[m.map].family ?? 'warpack').toBe(m.enemy.family);
      expect(m.bonus).toHaveLength(2);
      for (const key of [m.name, m.brief, ...m.goals.map((g) => g.text), ...m.bonus.map((b) => b.text)]) {
        expect(UI_EN_RTS[key as keyof typeof UI_EN_RTS], key).toBeTruthy();
        expect(UI_DE_RTS[key as keyof typeof UI_DE_RTS], key).toBeTruthy();
      }
    }
  });

  it('unlocks grow mission by mission and always hold the HQ', () => {
    const sets = MISSIONS.filter((m) => m.world === 1).map((m) => allowedIn(m.id));
    for (let i = 1; i < sets.length; i++) for (const k of sets[i - 1]!) expect(sets[i]!.has(k)).toBe(true);
    for (const s of sets) expect(s.has('hq')).toBe(true);
    expect(sets[0]!.has('barracks') && !sets[0]!.has('mg') && !sets[0]!.has('depot')).toBe(true);
    expect(sets[1]!.has('mg') && sets[1]!.has('medic') && !sets[1]!.has('tank')).toBe(true);
    expect(sets[5]!.has('stomper') && sets[5]!.has('fusion')).toBe(true);
  });

  it('builds the start: minerals, buildings standing, units, the unlocks', () => {
    const m = makeMissionMatch(missionOf('c1m2'), 1);
    expect(m.minerals[0]).toBe(600);
    const barracks = m.buildings.find((b) => b.kind === 'barracks')!;
    expect([barracks.side, barracks.done, barracks.cx, barracks.cy]).toEqual([0, true, 34, 49]);
    expect(m.units.filter((u) => u.side === 0 && u.kind === 'rifleman')).toHaveLength(2);
    expect(m.allowed).toEqual(allowedIn('c1m2'));
    expect(m.map).toBe('pass');
    expect(m.family).toBe('warpack');
  });
});

describe('unlocks in the simulation (doc 173)', () => {
  it('a kind not unlocked yet is refused as locked; the next mission allows it; the enemy is never banned', () => {
    const m1 = makeMissionMatch(missionOf('c1m1'), 1);
    const barracks = addBuilding(m1, 0, 'barracks', 14, 40, true);
    expect(issue(m1, 0, { type: 'train', id: barracks.id, kind: 'medic' })).toBe('locked');
    expect(issue(m1, 0, { type: 'train', id: barracks.id, kind: 'rifleman' })).toBeNull();
    const m2 = makeMissionMatch(missionOf('c1m2'), 1);
    const b2 = m2.buildings.find((b) => b.kind === 'barracks')!;
    expect(issue(m2, 0, { type: 'train', id: b2.id, kind: 'medic' })).toBeNull();
    expect(banned(m2, 1, 'brawler')).toBe(false);
    expect(banned(makeMatch(MAPS.dunes, 1), 0, 'stomper')).toBe(false);
  });

  it('research not unlocked yet is refused as locked', () => {
    const m3 = makeMissionMatch(missionOf('c1m3'), 1);
    const a3 = addBuilding(m3, 0, 'armoury', 14, 40, true);
    expect(researchRefusal(m3, a3, 'infantryWeapons')).toBe('locked');
    const m4 = makeMissionMatch(missionOf('c1m4'), 1);
    const a4 = addBuilding(m4, 0, 'armoury', 14, 40, true);
    expect(researchRefusal(m4, a4, 'infantryWeapons')).not.toBe('locked');
  });
});

describe('objectives and stars (doc 173)', () => {
  const m1 = missionOf('c1m1');

  it('wins once every goal is met, not before; a loss stays a loss', () => {
    const m = makeMissionMatch(m1, 1);
    const run = newRun(m1, 'normal');
    addBuilding(m, 0, 'generator', 14, 30, true);
    addBuilding(m, 0, 'barracks', 14, 40, true);
    say(m, trained('rifleman', 901), trained('rifleman', 902));
    stepMission(m, m1, run);
    expect(run.met).toEqual([true, true, false, false]);
    say(m, trained('rifleman', 903));
    stepMission(m, m1, run);
    expect(run.met).toEqual([true, true, true, false]);
    expect(m.result).toBeNull();
    razeEnemyMain(m);
    say(m);
    stepMission(m, m1, run);
    expect(m.result).toBe('won');
    const lost = makeMissionMatch(m1, 1);
    lost.result = 'lost';
    const r2 = newRun(m1, 'normal');
    r2.met = r2.met.map(() => true);
    stepMission(lost, m1, r2);
    expect(lost.result).toBe('lost');
  });

  it('a hold goal wins at its time', () => {
    const m2 = missionOf('c1m2');
    const m = makeMissionMatch(m2, 1);
    const run = newRun(m2, 'easy');
    m.time = 599;
    stepMission(m, m2, run);
    expect(m.result).toBeNull();
    m.time = 600;
    stepMission(m, m2, run);
    expect(m.result).toBe('won');
  });

  it('counts kills, fallen buildings and losses by kind', () => {
    const m4 = missionOf('c1m4');
    const m = makeMissionMatch(m4, 1);
    const run = newRun(m4, 'normal');
    say(m, death(1, 'ringleader'), death(0, 'crawler'), death(0, 'wall', true), death(0, 'tank'), death(0, 'rifleman'));
    stepMission(m, m4, run);
    expect(objectiveMet(m4.bonus[0], m, run, m4)).toBe(false);
    say(m, death(1, 'ringleader'));
    stepMission(m, m4, run);
    expect(objectiveMet(m4.bonus[0], m, run, m4)).toBe(true);
    expect(run.lost).toEqual({ squads: 1, buildings: 0, vehicles: 1 });
    const m5 = missionOf('c1m5');
    const r5 = newRun(m5, 'normal');
    const s = makeMissionMatch(m5, 1);
    say(s, death(1, 'spire', true), death(1, 'spire', true), death(1, 'spire', true));
    stepMission(s, m5, r5);
    expect(objectiveMet(m5.bonus[0], s, r5, m5)).toBe(true);
  });

  it('stars: none for a loss, one for the win and one per bonus; the par follows the hardest difficulty', () => {
    const m = makeMissionMatch(m1, 1);
    const run = newRun(m1, 'normal');
    expect(missionStars(m, m1, run)).toBe(0);
    m.result = 'won';
    m.time = 10 * 60;
    expect(missionStars(m, m1, run)).toBe(3);
    run.lost.squads = 1;
    expect(missionStars(m, m1, run)).toBe(2);
    m.time = parSeconds(m1, 'normal') + 1;
    expect(missionStars(m, m1, run)).toBe(1);
    noteDifficulty(run, 'brutal');
    noteDifficulty(run, 'easy');
    expect(run.hardest).toBe('brutal');
    expect(parSeconds(m1, 'brutal')).toBe(Math.round((m1.par * 1.5) / 60) * 60);
    expect(missionStars(m, m1, run)).toBe(2);
  });
});

describe('the tamed enemy (doc 173)', () => {
  it('in mission 1 the scavengers never come near the base in 15 minutes', () => {
    const m = makeMissionMatch(m1Of(), 2);
    const run = newRun(m1Of(), 'brutal');
    const brains = [missionBrain(m1Of(), () => 'brutal')];
    const hq = m.buildings[0]!;
    let closest = Infinity;
    while (m.time < 15 * 60 && !m.result) {
      tickMission(m, brains, m1Of(), run);
      for (const u of m.units) if (u.side === 1) closest = Math.min(closest, Math.hypot(u.x - hq.x, u.y - hq.y));
    }
    expect(m.result).toBeNull();
    expect(closest).toBeGreaterThan(18);
  }, 30000);

  it('tunes the table of the difficulty picked now', () => {
    const got: unknown[] = [];
    const probe: Mission = { ...m1Of(), enemy: { family: 'warpack', tune: (p) => (got.push(p), p) } };
    let level: 'easy' | 'hard' = 'easy';
    const brain = missionBrain(probe, () => level);
    const m = makeMissionMatch(probe, 1);
    const run = newRun(probe, 'easy');
    for (let i = 0; i < 60; i++) tickMission(m, [brain], probe, run);
    level = 'hard';
    for (let i = 0; i < 60; i++) tickMission(m, [brain], probe, run);
    expect(got).toContain(PACKS.easy);
    expect(got).toContain(PACKS.hard);
  });

  it('tags what a mission brings in as NEW, from mission 2 on (doc 176)', () => {
    expect(makeMissionMatch(m1Of(), 1).fresh.size).toBe(0); // in mission 1 everything is new
    const m2 = missionOf('c1m2');
    expect([...makeMissionMatch(m2, 1).fresh].sort()).toEqual([...m2.unlocks].sort());
    expect(makeMatch(MAPS.dunes, 1).fresh.size).toBe(0); // the skirmish tags nothing
  });

  it('wins a mission by its goals, not by the enemy HQ falling; losing the own HQ still loses (doc 176)', () => {
    const mission = m1Of();
    const m = makeMissionMatch(mission, 1);
    const run = newRun(mission, 'normal');
    for (const b of m.buildings) if (b.side === 1) b.hp = 0;
    for (let i = 0; i < 40; i++) tickMission(m, [], mission, run);
    expect(m.buildings.some((b) => b.side === 1)).toBe(false);
    expect(m.result).toBeNull(); // the generator, barracks and squads are still to come
    const skirmish = makeMatch(MAPS[mission.map], 1);
    for (const b of skirmish.buildings) if (b.side === 1) b.hp = 0;
    for (let i = 0; i < 40 && !skirmish.result; i++) tickMission(skirmish, [], mission, newRun(mission, 'normal'));
    expect(skirmish.result).toBe('won');
    for (const b of m.buildings) if (b.side === 0) b.hp = 0;
    for (let i = 0; i < 40 && !m.result; i++) tickMission(m, [], mission, run);
    expect(m.result).toBe('lost');
  });
});

function m1Of(): Mission {
  return missionOf('c1m1');
}
