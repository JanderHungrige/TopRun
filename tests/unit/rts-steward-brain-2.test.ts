import { describe, expect, it } from 'vitest';
import { STEWARD_MIX_KINDS, STEWARDS, type StewardParams } from '../../src/data/rts/difficulty-stewards';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { missionOf } from '../../src/data/rts/missions';
import type { MissionId } from '../../src/data/rts/mission-types';
import { aboardOf } from '../../src/game/rts/carrier';
import { newWaves } from '../../src/game/rts/hive-war';
import { addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { stepMatch } from '../../src/game/rts/match-step';
import { FOLLOW, STEWARD_KIT, support } from '../../src/game/rts/pack-support';
import { chamberKind, cradleKind, wantsCradle } from '../../src/game/rts/steward-mix';

// The Steward brain's wave 17 (doc 206): what the chamber and the cradle pick by the shares, the support's weavers and
// ferries, and the campaign's lesson. The bands are rts-steward-balance's and rts-campaign-balance's.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20 && !m.result; i++) stepMatch(m);
};
const arena = (): Match => {
  const m = makeMatch(SKIRMISH_MAP, 1, { family: 'steward', fog: false });
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
};
const NORMAL: StewardParams = STEWARDS.normal;
const lancers = (m: Match, n: number): void => {
  for (let i = 0; i < n; i++) addUnit(m, 1, 'lancer', 20 + (i % 6) * 1.5, 12 + Math.floor(i / 6) * 1.5);
};

describe('Stewards II: what the chamber and the cradle train (doc 206)', () => {
  it('at ascension 0 the chamber trains only lancers, duelists and glints', () => {
    const m = arena();
    addUnit(m, 0, 'gunship', 30, 46);
    const seen = new Set<string>();
    for (let i = 0; i < 14; i++) {
      const k = chamberKind(m, NORMAL);
      seen.add(k);
      addUnit(m, 1, k, 20 + i, 12);
    }
    expect([...seen].sort()).toEqual(['duelist', 'glint', 'lancer']);
  });

  it('at ascension 1 against three commander tanks, with its caller made, it picks a piercer before a seer', () => {
    const m = arena();
    m.levels[1].ascension = 1;
    lancers(m, 3);
    addUnit(m, 1, 'caller', 26, 14);
    expect(chamberKind(m, NORMAL)).toBe('seer');
    for (let i = 0; i < 3; i++) addUnit(m, 0, 'tank', 30 + i * 2, 46);
    expect(chamberKind(m, NORMAL)).toBe('piercer');
  });

  it('the cradle picks a dart against a gunship, and one glimmer to go with the army', () => {
    const m = arena();
    m.levels[1].ascension = 1;
    lancers(m, 2);
    expect(cradleKind(m, NORMAL)).toBe('glimmer');
    addUnit(m, 1, 'glimmer', 26, 14);
    expect(cradleKind(m, NORMAL)).not.toBe('dart');
    addUnit(m, 0, 'gunship', 30, 46);
    expect(cradleKind(m, NORMAL)).toBe('dart');
  });

  it('easy builds no cradle; normal and up do', () => {
    expect(wantsCradle(STEWARDS.easy)).toBe(false);
    for (const d of ['normal', 'hard', 'brutal'] as const) expect(wantsCradle(STEWARDS[d]), d).toBe(true);
  });
});

describe('Stewards II: the support (doc 206)', () => {
  it('a ferry at home takes two idle lancers aboard; on the attack it sets them down near the commander', () => {
    const m = arena();
    const waves = newWaves(NORMAL);
    const f = addUnit(m, 1, 'ferry', 24, 14);
    const two = [addUnit(m, 1, 'lancer', 22, 16), addUnit(m, 1, 'lancer', 26, 16)];
    support(m, waves, STEWARD_KIT);
    run(m, 4);
    expect(aboardOf(m, f)).toBe(2);
    waves.phase = 'attack';
    addUnit(m, 0, 'rifleman', f.x, f.y + 4);
    support(m, waves, STEWARD_KIT);
    expect(two.every((l) => l.inside === 0)).toBe(true);
  });

  it('a weaver follows the army: it walks to a lancer far from it and stays by it', () => {
    const m = arena();
    const waves = newWaves(NORMAL);
    const l = addUnit(m, 1, 'lancer', 30, 24);
    const w = addUnit(m, 1, 'weaver', 22, 14);
    for (let i = 0; i < 12; i++) {
      support(m, waves, STEWARD_KIT);
      run(m, 1);
    }
    expect(Math.hypot(w.x - l.x, w.y - l.y)).toBeLessThanOrEqual(FOLLOW + 0.5);
  });
});

describe('Stewards II: the campaign (doc 206)', () => {
  const tuned = (id: MissionId): StewardParams => {
    const e = missionOf(id).enemy;
    if (e.family !== 'steward') throw new Error(`${id} is not a Steward mission`);
    return e.tune(STEWARDS.normal, 'normal');
  };
  const on = (p: StewardParams): string[] => STEWARD_MIX_KINDS.filter((k) => p.mix[k].per > 0);

  it('mission 5 brings duelists and glints only, mission 6 all eleven', () => {
    expect(on(tuned('c1m5')).sort()).toEqual(['duelist', 'glint']);
    expect(on(tuned('c1m6'))).toEqual([...STEWARD_MIX_KINDS]);
  });
});
