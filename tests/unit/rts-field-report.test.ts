import { describe, expect, it } from 'vitest';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { BUILDINGS, UNITS } from '../../src/data/rts/match-kinds';
import { ASSAULT_FROM, newAssault, watchAssault } from '../../src/game/rts/assault';
import { CURVE_EVERY } from '../../src/game/rts/field-report';
import { addBuilding, addUnit, makeMatch, type Match, type MatchEvent } from '../../src/game/rts/match';
import { issue } from '../../src/game/rts/match-orders';
import { tickMatch } from '../../src/game/rts/match-step';

// The battle's record and attacks beaten off (doc 232).

const arena = (): Match => {
  const m = makeMatch(SKIRMISH_MAP, 1);
  m.units = [];
  for (const [id, t] of m.byId) if (t.cat === 'unit') m.byId.delete(id);
  return m;
};
const run = (m: Match, seconds: number): MatchEvent[] => {
  const all: MatchEvent[] = [];
  for (let i = 0; i < seconds * 20 && !m.result; i++) {
    tickMatch(m, []);
    all.push(...m.events);
  }
  return all;
};

describe('Field report (doc 232)', () => {
  it('adds up what both sides lost, with value, and names the best unit even after it fell', () => {
    const m = arena();
    const r = addUnit(m, 0, 'rifleman', 30, 40);
    r.hp = 5000;
    for (let i = 0; i < 3; i++) addUnit(m, 1, 'warrior', 33 + i, 40);
    run(m, 25);
    expect(m.stats.lost[1]).toBe(3);
    expect(m.report.value[1]).toBe(3 * UNITS.warrior.cost);
    expect(r.kills).toBe(3);
    r.hp = 0.5;
    addUnit(m, 1, 'warrior', r.x + 1, r.y);
    addUnit(m, 1, 'warrior', r.x - 1, r.y);
    run(m, 5);
    expect(m.report.best).toMatchObject({ id: r.id, kind: 'rifleman', alive: false });
    expect(m.report.best?.kills).toBeGreaterThanOrEqual(3);
    expect(m.report.value[0]).toBe(UNITS.rifleman.cost + UNITS.rifleman.fuel);
  });

  it('draws a point of the army curve every ten seconds', () => {
    const m = arena();
    addUnit(m, 0, 'tank', 30, 40);
    run(m, 35);
    expect(m.report.curve[0]).toHaveLength(Math.floor(35 / CURVE_EVERY));
    expect(m.report.curve[0][0]).toBe(UNITS.tank.cost + UNITS.tank.fuel);
    expect(m.report.curve[1][0]).toBe(0);
  });

  it('counts razed buildings, but no sandbags and no sites', () => {
    const m = arena();
    const nest = addBuilding(m, 1, 'nest', 34, 40, true);
    const bags = addBuilding(m, 0, 'sandbags', 28, 44, true);
    const site = addBuilding(m, 0, 'quarters', 24, 44, false);
    for (const b of [nest, bags, site]) b.hp = 0;
    run(m, 0.1);
    expect(m.report.razed).toEqual([0, 1]);
    expect(m.report.value[1]).toBe(BUILDINGS.nest.cost + BUILDINGS.nest.fuel);
  });

  it('tells of a squad that reaches a rank, once a rank', () => {
    const m = arena();
    const r = addUnit(m, 0, 'rifleman', 30, 40);
    const nest = addBuilding(m, 1, 'nest', 34, 40, true);
    nest.hp = 1e6;
    issue(m, 0, { type: 'attack', ids: [r.id], target: nest.id });
    r.dealt = UNITS.rifleman.hp * 1.5 - 1;
    const ranked = run(m, 6).filter((e) => e.type === 'ranked');
    expect(ranked).toHaveLength(1);
    expect(ranked[0]).toMatchObject({ side: 0, kind: 'rifleman', rank: 1 });
  });
});

describe('An attack beaten off (doc 232)', () => {
  const hqOf = (m: Match) => {
    const hq = m.buildings.find((b) => b.kind === 'hq');
    if (!hq) throw new Error('setup');
    return hq;
  };
  const watch = (m: Match, seconds: number): number[] => {
    const a = newAssault();
    const out: number[] = [];
    for (let i = 0; i < seconds * 20; i++) {
      tickMatch(m, []);
      const n = watchAssault(a, m);
      if (n !== null) out.push(n);
    }
    return out;
  };

  it('is told once, with the enemies that fell', () => {
    const m = arena();
    const hq = hqOf(m);
    for (let i = 0; i < 4; i++) addUnit(m, 1, 'warrior', hq.x + 8 + i * 0.7, hq.y - 4).hp = 300;
    for (let i = 0; i < 6; i++) addUnit(m, 0, 'rifleman', hq.x + 3 + (i % 3), hq.y - 3 - Math.floor(i / 3)).hp = 2000;
    expect(watch(m, 30)).toEqual([4]);
  });

  it('is not told of one scout, or of attackers that walk away', () => {
    const m = arena();
    const hq = hqOf(m);
    addUnit(m, 1, 'warrior', hq.x + 6, hq.y - 4);
    addUnit(m, 0, 'rifleman', hq.x + 3, hq.y - 3).hp = 2000;
    expect(watch(m, 20)).toEqual([]);
    const m2 = arena();
    const h2 = hqOf(m2);
    const them = Array.from({ length: ASSAULT_FROM }, (_, i) => addUnit(m2, 1, 'warrior', h2.x + 12 + i, h2.y - 2));
    issue(m2, 1, { type: 'move', ids: them.map((u) => u.id), x: 32, y: 20 });
    expect(watch(m2, 30)).toEqual([]);
  });
});
