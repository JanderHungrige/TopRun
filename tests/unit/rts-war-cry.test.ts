import { describe, expect, it } from 'vitest';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { AURA_DAMAGE, cryDamage, CRY_MAX, STORM_DAMAGE, STORM_TIME, stormPace, STORM_SPEED } from '../../src/game/rts/cry-state';
import { issue } from '../../src/game/rts/match-orders';
import { stepMatch } from '../../src/game/rts/match-step';

// The war cry (doc 156): the meter, the storm, a ringleader's aura and the pack breaking at its fall.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20 && !m.result; i++) stepMatch(m);
};
const arena = (): Match => {
  const m = makeMatch(SKIRMISH_MAP, 1, { family: 'warpack', fog: false });
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
};
/** A Warpack unit and a far-off commander target that cannot fight back (they only stand at the front). */
function front(m: Match, kind: 'brawler' | 'lobber' = 'brawler'): void {
  const b = addUnit(m, 1, kind, 40, 26);
  b.order = { type: 'stop' };
  const r = addUnit(m, 0, 'engineer', 40, 31);
  r.order = { type: 'stop' };
}

describe('War cry (doc 156)', () => {
  it('fills slowly at rest and faster with figures at the front', () => {
    const rest = arena();
    run(rest, 10);
    const front5 = arena();
    front(front5);
    run(front5, 10);
    expect(rest.cry.level).toBeGreaterThan(0.5);
    expect(rest.cry.level).toBeLessThan(1.2);
    expect(front5.cry.level).toBeGreaterThan(rest.cry.level + 2);
  });

  it('kills raise it, losses drain it, a Swarm match has none', () => {
    const m = arena();
    addUnit(m, 0, 'tank', 10, 50).hp = 0;
    stepMatch(m);
    const up = m.cry.level;
    expect(up).toBeGreaterThan(12);
    addUnit(m, 1, 'brawler', 50, 10).hp = 0;
    stepMatch(m);
    expect(m.cry.level).toBeLessThan(up - 3);
    const s = makeMatch(SKIRMISH_MAP, 1);
    addUnit(s, 0, 'tank', 10, 50).hp = 0;
    run(s, 2);
    expect(s.cry.level).toBe(0);
  });

  it('a storm is refused below full, then lasts 15 s with more speed and damage', () => {
    const m = arena();
    expect(issue(m, 1, { type: 'storm' })).toBe('locked');
    m.cry.level = CRY_MAX;
    expect(issue(m, 0, { type: 'storm' })).toBe('kind');
    expect(issue(m, 1, { type: 'storm' })).toBeNull();
    expect(m.cry.level).toBe(0);
    const b = addUnit(m, 1, 'brawler', 50, 10);
    expect(stormPace(m, b)).toBe(STORM_SPEED);
    expect(cryDamage(m, b)).toBe(STORM_DAMAGE);
    run(m, STORM_TIME + 0.5);
    expect(m.cry.storm).toBe(0);
    expect(stormPace(m, b)).toBe(1);
  });

  it('an aura adds a fifth to squad damage within 5 cells, not at 6', () => {
    const m = arena();
    addUnit(m, 1, 'ringleader', 20, 20).order = { type: 'stop' };
    const near = addUnit(m, 1, 'brawler', 24, 20);
    const far = addUnit(m, 1, 'brawler', 26, 20);
    stepMatch(m);
    expect(cryDamage(m, near)).toBeCloseTo(AURA_DAMAGE);
    expect(cryDamage(m, far)).toBe(1);
  });

  it('a fallen ringleader breaks the squads within 7 cells for 4 s; a storm holds them', () => {
    const m = arena();
    const leader = addUnit(m, 1, 'ringleader', 30, 20);
    const near = addUnit(m, 1, 'brawler', 33, 20);
    const far = addUnit(m, 1, 'brawler', 40, 20);
    leader.hp = 0;
    stepMatch(m);
    expect(near.fear).toBeGreaterThan(3.5);
    expect(far.fear).toBe(0);
    const x0 = near.x;
    run(m, 2);
    expect(near.x).toBeGreaterThan(x0 + 1); // it runs away from where the leader fell
    run(m, 2.5);
    expect(near.fear).toBe(0);
    const s = arena();
    s.cry.level = CRY_MAX;
    issue(s, 1, { type: 'storm' });
    const l2 = addUnit(s, 1, 'ringleader', 30, 20);
    const n2 = addUnit(s, 1, 'brawler', 33, 20);
    l2.hp = 0;
    stepMatch(s);
    expect(n2.fear).toBe(0);
  });
});
