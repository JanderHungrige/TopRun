import { describe, expect, it } from 'vitest';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { addBuilding, addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { issue } from '../../src/game/rts/match-orders';
import { stepMatch } from '../../src/game/rts/match-step';
import { PULL_MAX, RIFT_COOLDOWN, RIFT_LIFE } from '../../src/game/rts/rifts';

// Rifts (doc 163): a caller opens one, fighters step out of it and are pulled through, it closes with its caller or time.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20 && !m.result; i++) {
    m.events.length = 0;
    stepMatch(m);
  }
};
const stewards = (): Match => {
  const m = makeMatch(SKIRMISH_MAP, 1, { family: 'steward', fog: false });
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  m.fuel[1] = 500;
  return m;
};
const beacon = (m: Match) => m.buildings.find((b) => b.kind === 'beacon')!;
const rifts = (m: Match) => m.buildings.filter((b) => b.kind === 'rift');

describe('rifts (doc 163)', () => {
  it('a caller with light opens a rift beside it; without light, or recharging, it is refused', () => {
    const m = stewards();
    const caller = addUnit(m, 1, 'caller', 32, 30);
    m.fuel[1] = 10;
    expect(issue(m, 1, { type: 'rift', id: caller.id })).toBe('fuel');
    m.fuel[1] = 100;
    expect(issue(m, 1, { type: 'rift', id: caller.id })).toBeNull();
    expect(m.fuel[1]).toBe(50);
    expect(rifts(m)).toHaveLength(1);
    expect(Math.hypot(rifts(m)[0]!.x - caller.x, rifts(m)[0]!.y - caller.y)).toBeLessThan(4);
    expect(issue(m, 1, { type: 'rift', id: caller.id })).toBe('locked');
    expect(caller.charge).toBe(RIFT_COOLDOWN);
    const lancer = addUnit(m, 1, 'lancer', 33, 30);
    expect(issue(m, 1, { type: 'rift', id: lancer.id })).toBe('kind');
  });

  it('opens after 3 seconds; a new lancer steps out of it and idle ones at home are pulled through, at most 8', () => {
    const m = stewards();
    const home = beacon(m);
    const caller = addUnit(m, 1, 'caller', 32, 30);
    caller.order = { type: 'stop' };
    issue(m, 1, { type: 'rift', id: caller.id });
    const rift = rifts(m)[0]!;
    run(m, 2.5);
    expect(rift.done).toBe(false);
    run(m, 1);
    expect(rift.done).toBe(true);
    const waiting = Array.from({ length: 10 }, (_, i) => addUnit(m, 1, 'lancer', home.x - 3 + (i % 5), home.y + 3 + Math.floor(i / 5)));
    run(m, 2 * PULL_MAX + 4);
    const through = waiting.filter((u) => Math.hypot(u.x - rift.x, u.y - rift.y) < 4);
    expect(through).toHaveLength(PULL_MAX);
  });

  it('a fighter trained while the rift is open steps out of it; a gleaner still at home', () => {
    const m = stewards();
    const caller = addUnit(m, 1, 'caller', 32, 30);
    caller.order = { type: 'stop' };
    issue(m, 1, { type: 'rift', id: caller.id });
    run(m, 4);
    const rift = rifts(m)[0]!;
    const home = beacon(m);
    const chamber = addBuilding(m, 1, 'chamber', home.cx - 3, home.cy + 4, true);
    m.minerals[1] = 1000;
    expect(issue(m, 1, { type: 'train', id: chamber.id, kind: 'lancer' })).toBeNull();
    expect(issue(m, 1, { type: 'train', id: home.id, kind: 'gleaner' })).toBeNull();
    run(m, 27);
    const lancer = m.units.find((u) => u.kind === 'lancer');
    const gleaner = m.units.find((u) => u.kind === 'gleaner');
    expect(lancer && Math.hypot(lancer.x - rift.x, lancer.y - rift.y)).toBeLessThan(3);
    expect(gleaner && Math.hypot(gleaner.x - home.x, gleaner.y - home.y)).toBeLessThan(4);
  });

  it('closes when its caller dies, and when its time is up', () => {
    const m = stewards();
    const caller = addUnit(m, 1, 'caller', 32, 30);
    caller.order = { type: 'stop' };
    issue(m, 1, { type: 'rift', id: caller.id });
    run(m, 4);
    caller.hp = 0;
    run(m, 0.2);
    expect(rifts(m)).toHaveLength(0);
    const second = addUnit(m, 1, 'caller', 40, 30);
    second.order = { type: 'stop' };
    issue(m, 1, { type: 'rift', id: second.id });
    run(m, 3 + RIFT_LIFE - 1);
    expect(rifts(m)).toHaveLength(1);
    run(m, 2);
    expect(rifts(m)).toHaveLength(0);
  });
});
