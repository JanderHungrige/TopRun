import { describe, expect, it } from 'vitest';
import { MIX_KINDS, PACKS, type PackParams } from '../../src/data/rts/difficulty-packs';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { missionOf } from '../../src/data/rts/missions';
import type { MissionId } from '../../src/data/rts/mission-types';
import { aboardOf } from '../../src/game/rts/carrier';
import { newWaves } from '../../src/game/rts/hive-war';
import { addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { stepMatch } from '../../src/game/rts/match-step';
import { FOLLOW, support } from '../../src/game/rts/pack-support';
import { pitKind, yardKind } from '../../src/game/rts/pack-tiers';

// The Warpack brain's wave 16 (doc 201): what the pit and the yard pick by the shares, the support's patchers and
// haulers, and the campaign's lesson-by-lesson rollout. The bands are rts-pack-balance's and rts-campaign-balance's.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20 && !m.result; i++) stepMatch(m);
};
/** The skirmish map with every unit taken off (the buildings stay). */
const arena = (): Match => {
  const m = makeMatch(SKIRMISH_MAP, 1, { family: 'warpack', fog: false });
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
};
const NORMAL: PackParams = { ...PACKS.normal, leadersMax: 0, sappersMax: 0 };
const packs = (m: Match, n: number, kind: 'brawler' | 'lobber' = 'brawler'): void => {
  for (let i = 0; i < n; i++) addUnit(m, 1, kind, 20 + (i % 6) * 1.5, 12 + Math.floor(i / 6) * 1.5);
};

describe('Warpacks II: what the pit and the yard train (doc 201)', () => {
  it('at renown 0 the pit trains only brawlers, lobbers and gunners, and the yard nothing', () => {
    const m = arena();
    const seen = new Set<string>();
    for (let i = 0; i < 14; i++) {
      const k = pitKind(m, NORMAL);
      seen.add(k);
      addUnit(m, 1, k, 20 + i, 12);
    }
    expect([...seen].every((k) => ['brawler', 'lobber', 'gunner'].includes(k))).toBe(true);
    expect(seen.has('gunner')).toBe(true);
    expect(yardKind(m, NORMAL)).toBeNull();
  });

  it('at renown 1 with eleven packs the pit picks a patcher; with the patchers and drummer made and three tanks, a harpooner', () => {
    const m = arena();
    m.levels[1].renown = 1;
    packs(m, 11);
    expect(pitKind(m, NORMAL)).toBe('patcher');
    for (const k of ['patcher', 'patcher', 'drummer'] as const) addUnit(m, 1, k, 26, 14);
    for (let i = 0; i < 3; i++) addUnit(m, 0, 'tank', 30 + i * 2, 46);
    expect(pitKind(m, NORMAL)).toBe('harpooner');
  });

  it('the yard picks a rattler against a commander gunship, and none without fliers', () => {
    const m = arena();
    m.levels[1].renown = 1;
    packs(m, 4);
    expect(yardKind(m, NORMAL)).not.toBe('rattler');
    addUnit(m, 0, 'gunship', 30, 46);
    expect(yardKind(m, NORMAL)).toBe('rattler');
  });
});

describe('Warpacks II: the support (doc 201)', () => {
  it('a hauler at home takes two idle brawler packs aboard; on the attack it lets them out near the commander', () => {
    const m = arena();
    const waves = newWaves(NORMAL);
    const h = addUnit(m, 1, 'hauler', 24, 14);
    const two = [addUnit(m, 1, 'brawler', 22, 16), addUnit(m, 1, 'brawler', 26, 16)];
    support(m, waves);
    run(m, 4);
    expect(aboardOf(m, h)).toBe(10);
    expect(two.every((p) => p.inside === h.id)).toBe(true);
    waves.phase = 'attack';
    addUnit(m, 0, 'rifleman', h.x, h.y + 4);
    support(m, waves);
    expect(two.every((p) => p.inside === 0)).toBe(true);
  });

  it('a patcher follows the army: it walks to a pack far from it and stays by it', () => {
    const m = arena();
    const waves = newWaves(NORMAL);
    const pack = addUnit(m, 1, 'brawler', 30, 24);
    const p = addUnit(m, 1, 'patcher', 22, 14);
    for (let i = 0; i < 12; i++) {
      support(m, waves);
      run(m, 1);
    }
    expect(Math.hypot(p.x - pack.x, p.y - pack.y)).toBeLessThanOrEqual(FOLLOW + 0.5);
    expect(p.order.type).toBe('idle');
  });
});

describe('Warpacks II: the campaign rollout (doc 201)', () => {
  const tuned = (id: MissionId): PackParams => {
    const e = missionOf(id).enemy;
    if (e.family !== 'warpack') throw new Error(`${id} is not a Warpack mission`);
    return e.tune(PACKS.normal, 'normal');
  };
  const on = (p: PackParams): string[] => MIX_KINDS.filter((k) => p.mix[k].per > 0);

  it('mission 1 brings none of the new kinds, 2 gunners and patchers, 3 harpooners and racers too, 4 all', () => {
    expect(on(tuned('c1m1'))).toEqual([]);
    expect(on(tuned('c1m2')).sort()).toEqual(['gunner', 'patcher']);
    expect(on(tuned('c1m3')).sort()).toEqual(['gunner', 'harpooner', 'patcher', 'racer']);
    expect(on(tuned('c1m4'))).toEqual(on(PACKS.normal));
    expect(on(PACKS.normal)).toEqual([...MIX_KINDS]);
  });
});
