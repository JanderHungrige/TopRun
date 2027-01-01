import { describe, expect, it } from 'vitest';
import { COLD_WORK, HARDY } from '../../src/data/rts/cold';
import { UNITS } from '../../src/data/rts/match-kinds';
import { makeMatch, addBuilding, setCells } from '../../src/game/rts/match';
import { biteOf, coldPace, coldWork, warmShare, warmthOf } from '../../src/game/rts/cold';
import { issue } from '../../src/game/rts/match-orders';
import { stepMatch } from '../../src/game/rts/match-step';
import { put, run, snow, winter } from './rts-winter-kit';

// The cold (doc 267): warmth is carried, lost to the air and found again at a fire; without any one is slow, never dead.

describe('The cold (doc 267)', () => {
  it('is only in the winter world, and draws no random number anywhere else', () => {
    for (const world of ['desert', 'jungle'] as const) {
      const [m, plain] = [makeMatch({ ...snow(), world }, 7), makeMatch({ ...snow(), world, degrees: undefined }, 7)];
      expect(m.cold).toBeNull();
      expect(m.rng.next()).toBe(plain.rng.next());
      const u = put(m, 0, 'rifleman', 40, 40);
      expect([u.warm, coldPace(m, u), warmShare(m, u), biteOf(m)]).toEqual([0, 1, 1, 0]);
    }
    expect(winter().cold?.degrees).toBe(-10);
  });

  it('gives each its own reserve: on foot, on wheels, in furs; who flies and the Stewards never freeze', () => {
    expect([warmthOf('rifleman'), warmthOf('tank'), warmthOf('warrior'), warmthOf('brute'), warmthOf('brawler'), warmthOf('racer')]).toEqual([40, 80, 60, 90, 120, 120]);
    expect([warmthOf('gunship'), warmthOf('glider'), warmthOf('lancer'), warmthOf('skimmer')]).toEqual([Infinity, Infinity, Infinity, Infinity]);
  });

  it('lets the reserve run out away from a fire, then slows, and never hurts', () => {
    const m = winter();
    const u = put(m, 0, 'rifleman', 40, 40);
    run(m, 39);
    expect([coldPace(m, u), u.warm > 0]).toEqual([1, true]);
    run(m, 2);
    expect([u.warm, coldPace(m, u)]).toEqual([0, HARDY.ours!.pace]);
    run(m, 60);
    expect(u.hp).toBe(UNITS.rifleman.hp);
  });

  it('walks two thirds as far once cold', () => {
    const far = (cold: boolean): number => {
      const m = winter();
      const u = put(m, 0, 'rifleman', 20, 40);
      if (cold) u.warm = 0;
      issue(m, 0, { type: 'move', ids: [u.id], x: 60, y: 40 });
      run(m, 5);
      return u.x - 20;
    };
    expect(far(true) / far(false)).toBeCloseTo(0.65, 1);
  });

  it('is warm again after four seconds by the command post', () => {
    const m = winter();
    const u = put(m, 0, 'rifleman', 6, 2.5);
    u.warm = 0;
    run(m, 2);
    expect(warmShare(m, u)).toBeCloseTo(0.5, 1);
    run(m, 2.2);
    expect(warmShare(m, u)).toBe(1);
  });

  it('keeps who rides or sits in a bunker warm', () => {
    const m = winter();
    const b = addBuilding(m, 0, 'bunker', 40, 40, true);
    const u = put(m, 0, 'rifleman', 41, 43);
    u.warm = 0;
    u.inside = b.id;
    run(m, 5);
    expect(warmShare(m, u)).toBe(1);
  });

  it('bites harder the colder it is', () => {
    const lasts = (degrees: number): number => {
      const m = winter(snow({}, { degrees }));
      const u = put(m, 0, 'rifleman', 40, 40);
      while (u.warm > 0) stepMatch(m);
      return m.time;
    };
    expect(lasts(-10)).toBeCloseTo(40, 0);
    expect(lasts(-30)).toBeCloseTo(40 / 1.5, 0);
    expect(lasts(-5)).toBeCloseTo(40, 0);
  });

  it('bites half as hard among the young spruces', () => {
    const m = winter(snow({ thickets: [[30, 30, 50, 50]] }));
    const u = put(m, 0, 'rifleman', 40.5, 40.5);
    run(m, 41);
    expect(u.warm).toBeGreaterThan(15);
  });

  it('makes a cold barracks train more slowly, and a warm one not', () => {
    const left = (cx: number): number => {
      const m = winter();
      const b = addBuilding(m, 0, 'barracks', cx, 2, true);
      addBuilding(m, 0, 'generator', 1, 10, true);
      addBuilding(m, 0, 'quarters', 1, 14, true);
      setCells(m, cx, 2, 0, false);
      issue(m, 0, { type: 'train', id: b.id, kind: 'rifleman' });
      run(m, 5);
      expect(coldWork(m, b)).toBe(cx < 10 ? 1 : COLD_WORK);
      return b.trainLeft;
    };
    const [warm, cold] = [left(5), left(30)];
    expect(cold - warm).toBeGreaterThan(1.5);
  });

  it('plays the same match from the same seed', () => {
    const play = (): string => {
      const m = winter(snow({ lakes: [[20, 20, 40, 40]] }, { sleepers: [{ cx: 44, cy: 44, brood: 'pack' }] }), 5);
      const ids = [put(m, 0, 'rifleman', 10, 30).id, put(m, 0, 'tank', 10, 33).id, put(m, 0, 'kitchen', 9, 31).id];
      issue(m, 0, { type: 'move', ids, x: 45, y: 42 });
      run(m, 60);
      return JSON.stringify(m.units.map((u) => [u.kind, u.x, u.y, u.warm, u.hp]));
    };
    expect(play()).toBe(play());
  });
});
