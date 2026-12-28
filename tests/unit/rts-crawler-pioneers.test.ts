import { describe, expect, it } from 'vitest';
import { builds, CARRY, gathers, haulOf, MINE_TIME, UNITS } from '../../src/data/rts/match-kinds';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { addBuilding, addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { issue } from '../../src/game/rts/match-orders';
import { stepMatch } from '../../src/game/rts/match-step';
import { MEND_REACH } from '../../src/game/rts/match-works';

// The mining crawler and the pioneer team (doc 167): two jobs where the engineer had both.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20 && !m.result; i++) stepMatch(m);
};
function arena(): Match {
  const m = makeMatch(SKIRMISH_MAP, 1, { fog: false });
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
}
const hqOf = (m: Match) => {
  const hq = m.buildings.find((b) => b.side === 0 && b.kind === 'hq');
  if (!hq) throw new Error('setup');
  return hq;
};

describe('Crawler and pioneers: jobs (doc 167)', () => {
  it('crawlers only gather, pioneers only build, enemy workers do both, fighters neither', () => {
    expect([gathers('crawler'), builds('crawler')]).toEqual([true, false]);
    expect([gathers('engineer'), builds('engineer')]).toEqual([false, true]);
    expect([gathers('drone'), builds('drone')]).toEqual([true, true]);
    expect([gathers('rifleman'), builds('rifleman')]).toEqual([false, false]);
  });

  it('a crawler refuses a build order; a pioneer sent to a patch walks there instead of mining', () => {
    const m = arena();
    const hq = hqOf(m);
    const c = addUnit(m, 0, 'crawler', hq.x + 3, hq.y);
    const p = addUnit(m, 0, 'engineer', hq.x + 3, hq.y + 1.5);
    expect(issue(m, 0, { type: 'build', id: c.id, kind: 'barracks', cx: hq.cx + 6, cy: hq.cy })).toBe('kind');
    const patch = m.patches[0];
    if (!patch) throw new Error('setup');
    expect(issue(m, 0, { type: 'gather', ids: [c.id, p.id], patch: patch.id })).toBeNull();
    expect(c.order.type).toBe('gather');
    expect(p.order.type).toBe('move');
  });

  it('a crawler brings 10 minerals a trip after mining 5 s; the match starts with 4 crawlers and a pioneer team', () => {
    expect([CARRY * haulOf('crawler'), MINE_TIME * haulOf('crawler')]).toEqual([10, 5]);
    const full = makeMatch(SKIRMISH_MAP, 1);
    const own = full.units.filter((u) => u.side === 0).map((u) => u.kind).sort();
    expect(own).toEqual(['crawler', 'crawler', 'crawler', 'crawler', 'engineer']);
    const m = arena();
    const hq = hqOf(m);
    const c = addUnit(m, 0, 'crawler', hq.x + 2, hq.y + 2);
    const near = [...m.patches].sort((a, b) => Math.hypot(a.x - hq.x, a.y - hq.y) - Math.hypot(b.x - hq.x, b.y - hq.y))[0];
    if (!near) throw new Error('setup');
    issue(m, 0, { type: 'gather', ids: [c.id], patch: near.id });
    let loaded = 0;
    for (let i = 0; i < 30 * 20 && loaded === 0; i++) {
      stepMatch(m);
      loaded = c.carry;
    }
    expect(loaded).toBe(10);
  });
});

describe('Crawler and pioneers: repairs (doc 167)', () => {
  it('pioneers repair a damaged tank at 8 hp a second and the side pays for it', () => {
    const m = arena();
    m.minerals[0] = 500;
    const tank = addUnit(m, 0, 'tank', 30, 46);
    tank.hp = 100;
    const p = addUnit(m, 0, 'engineer', 31.5, 46);
    expect(issue(m, 0, { type: 'repair', ids: [p.id], target: tank.id })).toBeNull();
    run(m, 5);
    expect(tank.hp).toBeGreaterThan(100 + 8 * 3.5);
    expect(tank.hp).toBeLessThan(100 + 8 * 5.5);
    expect(m.minerals[0]).toBeLessThan(500);
    const r = addUnit(m, 0, 'rifleman', 33, 46);
    r.hp = 50;
    expect(issue(m, 0, { type: 'repair', ids: [p.id], target: r.id })).toBe('kind');
  });

  it('idle pioneers mend a damaged building near them on their own, but not with an enemy close', () => {
    const m = arena();
    m.minerals[0] = 500;
    const depot = addBuilding(m, 0, 'depot', 28, 44, true);
    const full = depot.hp;
    depot.hp = full - 200;
    addUnit(m, 0, 'engineer', depot.x + 2.5, depot.y + 2.5);
    const w = addUnit(m, 1, 'warrior', depot.x - 1, depot.y - MEND_REACH + 2.5);
    w.order = { type: 'stop' };
    const before = depot.hp;
    run(m, 4);
    expect(depot.hp).toBe(before);
    w.hp = 0;
    run(m, 6);
    expect(depot.hp).toBeGreaterThan(before);
    expect(UNITS.engineer.job).toBe('build');
  });
});
