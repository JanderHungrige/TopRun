import { describe, expect, it } from 'vitest';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { UNITS } from '../../src/data/rts/match-kinds';
import { addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { issue } from '../../src/game/rts/match-orders';
import { stepMatch } from '../../src/game/rts/match-step';
import { BANKED, closeStats, newStats, recordTick, type MatchStats } from '../../src/game/rts/match-stats';

// What a bot playtest measures (doc 215): set up in the open south of the ridge, workers taken off.

const arena = (): Match => {
  const m = makeMatch(SKIRMISH_MAP, 1, { fog: false });
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
};
const run = (m: Match, s: MatchStats, seconds: number): void => {
  for (let i = 0; i < seconds * 20; i++) {
    m.events.length = 0;
    stepMatch(m);
    recordTick(s, m);
  }
};

describe('Match statistics (doc 215)', () => {
  it('records the first shot, the fighting seconds, a loss by kind and value, and the side that was hit', () => {
    const m = arena();
    const s = newStats();
    run(m, s, 2);
    expect(s.firstShot).toBeNull();
    addUnit(m, 0, 'tank', 30, 40);
    const r = addUnit(m, 1, 'warrior', 30, 44);
    r.hp = 5;
    run(m, s, 4);
    closeStats(s, m);
    expect(s.firstShot).toBeGreaterThan(2);
    expect(s.fighting).toBeGreaterThanOrEqual(1);
    expect(s.sides[1].lost.warrior).toBe(1);
    expect(s.sides[1].valueLost).toBe(UNITS.warrior.cost + UNITS.warrior.fuel);
    expect(s.sides[0].firstHit).toBeNull();
    expect(s.sides[1].firstHit).not.toBeNull();
  });

  it('counts the peak army without workers and the seconds money lies banked', () => {
    const m = arena();
    const s = newStats();
    addUnit(m, 0, 'tank', 30, 40);
    addUnit(m, 0, 'crawler', 32, 40);
    m.minerals[0] = BANKED;
    run(m, s, 3);
    expect(s.sides[0].peakArmy).toBe(UNITS.tank.supply);
    expect(s.sides[0].armyAt).toEqual([null, null, null, null]);
    expect(s.sides[0].banked).toBeGreaterThanOrEqual(2);
    expect(s.sides[1].banked).toBe(0);
  });

  it('reads the army value of each side at minutes 3, 6, 10 and 15', () => {
    const m = arena();
    const s = newStats();
    addUnit(m, 0, 'tank', 30, 40);
    addUnit(m, 1, 'warrior', 60, 70);
    m.tick = 3 * 60 * 20 - 1;
    run(m, s, 0.05);
    expect(s.sides[0].armyAt[0]).toBe(UNITS.tank.cost + UNITS.tank.fuel);
    expect(s.sides[1].armyAt[0]).toBe(UNITS.warrior.cost + UNITS.warrior.fuel);
    expect(s.sides[0].armyAt[1]).toBeNull();
  });

  it('counts a unit stuck on a move order once, and not one that walks', () => {
    const m = arena();
    const s = newStats();
    const walker = addUnit(m, 0, 'rifleman', 20, 45); // a row apart: the boxed one must not block it
    const boxed = addUnit(m, 0, 'rifleman', 24, 40);
    issue(m, 0, { type: 'move', ids: [walker.id], x: 50, y: 45 });
    issue(m, 0, { type: 'move', ids: [boxed.id], x: 50, y: 40 });
    for (let i = 0; i < 30 * 20; i++) {
      [boxed.x, boxed.y] = [24, 40]; // held in place: as if walled in
      m.events.length = 0;
      stepMatch(m);
      if (boxed.order.type !== 'move') issue(m, 0, { type: 'move', ids: [boxed.id], x: 50, y: 40 });
      recordTick(s, m);
    }
    expect(s.stuck.rifleman).toBe(1);
    expect(s.stuckIds.has(boxed.id)).toBe(true);
    expect(s.stuckIds.has(walker.id)).toBe(false);
  });
});
