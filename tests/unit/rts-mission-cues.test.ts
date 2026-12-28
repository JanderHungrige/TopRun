import { describe, expect, it } from 'vitest';
import { MISSIONS, missionOf } from '../../src/data/rts/missions';
import { addUnit, type Match } from '../../src/game/rts/match';
import { makeMissionMatch } from '../../src/game/rts/mission';
import { dueCues } from '../../src/game/rts/mission-cues';
import { newRun } from '../../src/game/rts/objectives';
import { LINES_DE } from '../../src/i18n/lines-de';
import { LINES_EN } from '../../src/i18n/lines-en';

// The radio in a mission (doc 176): what is said when, and only once.

const setup = (id: Parameters<typeof missionOf>[0]) => {
  const mission = missionOf(id);
  const m = makeMissionMatch(mission, 1);
  return { mission, m, run: newRun(mission, 'normal') };
};
const ids = (m: Match, ...args: Parameters<typeof dueCues> extends [Match, ...infer R] ? R : never): string[] =>
  dueCues(m, ...args).map((c) => c.id);
const hq = (m: Match) => m.buildings.find((b) => b.side === 0 && b.kind === 'hq')!;

describe('mission radio cues (doc 176)', () => {
  it('the go line comes at 1.5 s, from Ortega in a hold mission and Brennan otherwise, once', () => {
    const a = setup('c1m1');
    expect(dueCues(a.m, a.mission, a.run)).toEqual([]);
    a.m.time = 1.5;
    expect(dueCues(a.m, a.mission, a.run)).toEqual([{ id: 'go', speaker: 'major', key: 'cmd.go.c1m1' }]);
    expect(dueCues(a.m, a.mission, a.run)).toEqual([]);
    const b = setup('c1m2');
    b.m.time = 2;
    expect(dueCues(b.m, b.mission, b.run)[0]).toMatchObject({ id: 'go', speaker: 'ortega', key: 'cmd.go.c1m2' });
  });

  it('an objective done is called while goals are left, once each', () => {
    const { m, mission, run } = setup('c1m1');
    m.time = 5;
    dueCues(m, mission, run);
    run.met = [true, false, false, false];
    expect(ids(m, mission, run)).toEqual(['goal:0']);
    expect(ids(m, mission, run)).toEqual([]);
    run.met = [true, true, true, true];
    expect(ids(m, mission, run)).toEqual([]);
  });

  it('the enemy near the HQ and the HQ under half health, once each', () => {
    const { m, mission, run } = setup('c1m3');
    m.time = 5;
    m.tick = 20;
    dueCues(m, mission, run);
    const base = hq(m);
    addUnit(m, 1, 'brawler', base.x + 6, base.y);
    expect(ids(m, mission, run)).toEqual(['contact']);
    m.tick = 30;
    expect(ids(m, mission, run)).toEqual([]);
    base.hp = 100;
    m.tick = 31;
    expect(ids(m, mission, run)).toEqual([]);
    m.tick = 40;
    expect(ids(m, mission, run)).toEqual(['hq']);
  });

  it('a hold mission calls half time and the last minute', () => {
    const { m, mission, run } = setup('c1m2');
    m.time = 2;
    dueCues(m, mission, run);
    m.time = 300;
    expect(dueCues(m, mission, run)).toEqual([{ id: 'half', speaker: 'ortega', key: 'cmd.half', params: { min: 5 } }]);
    m.time = 541;
    expect(ids(m, mission, run)).toEqual(['last']);
    expect(ids(m, mission, run)).toEqual([]);
  });

  it('a ringleader near a player unit is called out', () => {
    const { m, mission, run } = setup('c1m4');
    m.time = 5;
    dueCues(m, mission, run);
    const far = m.units.filter((u) => u.side === 1 && u.kind === 'ringleader');
    for (const u of far) u.hp = 0;
    const me = m.units.find((u) => u.side === 0)!;
    addUnit(m, 1, 'ringleader', me.x + 4, me.y + 4);
    m.tick = 50;
    expect(ids(m, mission, run)).toContain('ringleader');
  });

  it('the end is called by Brennan', () => {
    const { m, mission, run } = setup('c1m1');
    m.result = 'won';
    expect(dueCues(m, mission, run)).toEqual([{ id: 'won', speaker: 'major', key: 'cmd.won' }]);
    const b = setup('c1m5');
    b.m.result = 'lost';
    expect(ids(b.m, b.mission, b.run)).toEqual(['lost']);
  });

  it('every go line exists in both languages', () => {
    for (const mission of MISSIONS) {
      const key = `cmd.go.${mission.id}` as keyof typeof LINES_EN;
      expect(LINES_EN[key]?.length, key).toBeGreaterThan(0);
      expect(LINES_DE[key]?.length, key).toBeGreaterThan(0);
    }
  });
});
