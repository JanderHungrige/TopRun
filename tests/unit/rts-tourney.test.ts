import { describe, expect, it } from 'vitest';
import { playEntry, summarize, type Played } from '../../src/game/rts/tourney';
import { newStats } from '../../src/game/rts/match-stats';

// The full test's tournament (doc 215): a match plays the same every time, and the summary reads it right.

const fake = (result: Played['result'], minutes: number, made: Played['stats']['sides'][0]['made']): Played => {
  const stats = newStats();
  stats.sides[0].made = made;
  stats.sides[0].valueLost = 100;
  stats.sides[1].valueLost = 300;
  stats.firstShot = 120;
  stats.sides[0].armyAt = [300, 600, null, null];
  stats.sides[1].armyAt = [100, 600, null, null];
  return { map: 'dunes', family: 'swarm', level: 'normal', seed: 1, result, minutes, stats };
};

describe('The full-test tournament (doc 215)', () => {
  it('plays an entry the same way twice', () => {
    const a = playEntry({ map: 'dunes', family: 'warpack', level: 'normal', seed: 2 }, undefined, 4 * 60);
    const b = playEntry({ map: 'dunes', family: 'warpack', level: 'normal', seed: 2 }, undefined, 4 * 60);
    expect(a.stats.sides[1].made).toEqual(b.stats.sides[1].made);
    expect([a.result, a.minutes]).toEqual([b.result, b.minutes]);
    expect(a.stats.sides[0].made.crawler).toBeGreaterThan(0);
  }, 30_000);

  it('sums shares, lengths, kinds made and never made, and the trade', () => {
    const s = summarize([fake('won', 10, { tank: 3 }), fake('lost', 20, { tank: 1, rocket: 2 }), fake(null, 40, {})],
      [['tank', 'rocket', 'flamer', 'crawler'], ['warrior']]);
    expect([s.n, s.won, s.lost, s.open]).toEqual([3, 1 / 3, 1 / 3, 1 / 3]);
    expect(s.length).toEqual([10, 20, 40]);
    expect(s.made[0]).toEqual({ tank: 4, rocket: 2 });
    expect(s.unused).toEqual([['flamer'], ['warrior']]);
    expect(s.firstShot).toBe(2);
    expect(s.exchange).toBe(3);
    expect(s.windows.slice(0, 2)).toEqual([3, 1]);
    expect(s.windows.slice(2).every(Number.isNaN)).toBe(true);
  });
});
