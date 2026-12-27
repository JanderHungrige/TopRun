import { describe, expect, it } from 'vitest';
import { BUILDINGS, UNITS } from '../../src/data/rts/match-kinds';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { addBuilding, addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { issue } from '../../src/game/rts/match-orders';
import { power, supply } from '../../src/game/rts/match-power';
import { stepMatch } from '../../src/game/rts/match-step';

// Supply and power (doc 128).

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20 && !m.result; i++) stepMatch(m);
};

/** Steps until the side trains a unit; returns the seconds it took. */
function trainTime(m: Match): number {
  const from = m.time;
  const before = m.stats.trained[0];
  while (m.stats.trained[0] === before && m.time - from < 120) stepMatch(m);
  return m.time - from;
}

describe('Supply and power (doc 128)', () => {
  it('starts at supply 5/10 on both sides, power 0/5 for the commander and none for the hive', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    expect([supply(m, 0), supply(m, 1)]).toEqual([{ used: 5, cap: 10 }, { used: 5, cap: 10 }]);
    expect(power(m, 0)).toEqual({ made: 5, drawn: 0 });
    expect(power(m, 1)).toEqual({ made: 0, drawn: 0 });
  });

  it('quarters raise supply by 8 and draw 1 power; a generator makes 10 power and no supply', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    addBuilding(m, 0, 'quarters', 20, 44, true);
    expect(supply(m, 0).cap).toBe(18);
    expect(power(m, 0)).toEqual({ made: 5, drawn: 1 });
    addBuilding(m, 0, 'generator', 24, 44, true);
    expect(supply(m, 0).cap).toBe(18);
    expect(power(m, 0)).toEqual({ made: 15, drawn: 1 });
    addBuilding(m, 0, 'generator', 28, 44, false);
    expect(power(m, 0).made).toBe(15);
  });

  it('a building waits while supply is full and says so once', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    const b = addBuilding(m, 0, 'barracks', 20, 44, true);
    addUnit(m, 0, 'rifleman', 30, 40); // 5 engineers and a rifle squad: 9 of 10, no room for another squad
    m.minerals[0] = 500;
    expect(issue(m, 0, { type: 'train', id: b.id, kind: 'rifleman' })).toBeNull();
    run(m, UNITS.rifleman.time + 2);
    expect(m.stats.trained[0]).toBe(0);
    expect(m.events.filter((e) => e.type === 'supply')).toHaveLength(1);
    addBuilding(m, 0, 'quarters', 24, 44, true);
    run(m, UNITS.rifleman.time + 1);
    expect(m.stats.trained[0]).toBe(1);
  });

  it('short power slows training by the share, says so once, and switches the towers off', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    const b = addBuilding(m, 0, 'barracks', 20, 44, true); // −2
    addBuilding(m, 0, 'depot', 24, 44, true); // −3
    const tower = addBuilding(m, 0, 'tower', 30, 36, true); // −3
    addBuilding(m, 0, 'flak', 34, 44, true); // −2: 10 drawn, 5 made
    const w = addUnit(m, 1, 'warrior', 31, 41);
    w.order = { type: 'stop' };
    m.minerals[0] = 500;
    issue(m, 0, { type: 'train', id: b.id, kind: 'rifleman' });
    expect(trainTime(m)).toBeCloseTo(UNITS.rifleman.time * 2, 0);
    expect(m.share[0]).toBeCloseTo(0.5);
    expect(m.events.filter((e) => e.type === 'lowPower')).toHaveLength(1);
    expect(w.hp).toBe(UNITS.warrior.hp);
    expect(tower.target).toBe(0);
    addBuilding(m, 0, 'generator', 40, 44, true);
    addBuilding(m, 0, 'quarters', 20, 50, true); // −1, and room for a second squad
    run(m, 3);
    expect(m.share[0]).toBe(1);
    expect(w.hp).toBeLessThan(UNITS.warrior.hp);
    issue(m, 0, { type: 'train', id: b.id, kind: 'rifleman' });
    expect(trainTime(m)).toBeCloseTo(UNITS.rifleman.time, 0);
    expect(BUILDINGS.tower.powered).toBe(true);
  });
});
