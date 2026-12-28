import { describe, expect, it } from 'vitest';
import { BANDS } from '../../src/data/rts/counters';
import { UNITS } from '../../src/data/rts/match-kinds';
import { armyOf, fight, FIGHT_MAX, matrix, valueOf } from '../../src/game/rts/fight-lab';
import { estimateExchange } from '../../src/game/rts/counter-check';
import { effective, lanchester, strength } from '../../src/game/rts/lanchester';

// The balance kit (doc 153): the fight lab on the real simulation, and Lanchester's square law as a quick check.

describe('Fight lab (doc 153)', () => {
  it('runs a fight to its end, and the values add up', () => {
    const r = fight(armyOf('tank', 900), armyOf('warrior', 900), 1);
    expect(r.time).toBeLessThan(FIGHT_MAX);
    expect(r.winner).toBe(0);
    expect([r.leftA > 0, r.leftB]).toEqual([true, 0]);
    expect(r.valueA).toBe(3 * valueOf('tank'));
    expect(r.valueB).toBe(18 * valueOf('warrior'));
    expect(r.lostB).toBeCloseTo(r.valueB);
    expect(r.lostA).toBeLessThan(r.valueA);
    expect(r.exchangeA).toBeCloseTo(r.lostB / r.lostA);
  });

  it('gives the same result for the same seed', () => {
    const a = fight(armyOf('rifleman', 600), armyOf('spitter', 600), 7);
    const b = fight(armyOf('rifleman', 600), armyOf('spitter', 600), 7);
    expect(a).toEqual(b);
  });

  it('buys whole units within the budget, at least one', () => {
    expect(valueOf('rocket')).toBe(UNITS.rocket.cost + 2 * UNITS.rocket.fuel);
    expect(armyOf('rifleman', 900)).toEqual([{ kind: 'rifleman', n: 4 }]);
    expect(armyOf('gunship', 100)).toEqual([{ kind: 'gunship', n: 1 }]);
  });

  it('keeps a mirror fight even', () => {
    for (const k of ['rifleman', 'tank', 'warrior'] as const) {
      const [r] = matrix([k], [k]);
      expect(r?.exchange, k).toBeGreaterThanOrEqual(BANDS.mirror[0]);
      expect(r?.exchange, k).toBeLessThanOrEqual(BANDS.mirror[1]);
    }
  });
});

describe('Lanchester check (doc 153)', () => {
  it('calls equal armies a draw', () => {
    expect(lanchester({ n: 10, dps: 5, hp: 50 }, { n: 10, dps: 5, hp: 50 })).toEqual({ winner: null, left: 0 });
  });

  it('leaves 12 against 10 with about 6.6 men', () => {
    const r = lanchester({ n: 12, dps: 5, hp: 50 }, { n: 10, dps: 5, hp: 50 });
    expect(r.winner).toBe('a');
    expect(r.left * 12).toBeCloseTo(6.63, 1);
  });

  it('needs four times dps × hp for a unit that costs twice as much', () => {
    const cheap = { n: 20, dps: 4, hp: 40 };
    expect(strength({ n: 10, dps: 8, hp: 80 })).toBe(strength(cheap));
    expect(lanchester({ n: 10, dps: 8, hp: 80 }, cheap).winner).toBeNull();
  });

  it('estimates the exchange at equal value: a flier against guns that cannot reach it loses nothing', () => {
    expect(estimateExchange('tank', 'glider')).toBe(0);
    expect(estimateExchange('glider', 'tank')).toBeGreaterThan(10);
    expect(estimateExchange('rifleman', 'rifleman')).toBe(1);
    expect(estimateExchange('rocket', 'tank')).toBeGreaterThan(1);
  });

  it('counts a squad figure by figure, with armour, bonuses and blasts', () => {
    const r = effective('rifleman', 'warrior', 2);
    expect(r.n).toBe(10);
    expect(r.hp).toBe(45);
    expect(r.dps).toBeCloseTo((UNITS.rifleman.weapon.damage - UNITS.warrior.armour) / UNITS.rifleman.weapon.cooldown);
    const shell = effective('tank', 'rifleman', 1);
    expect(shell.dps).toBeCloseTo((30 * 1.5) / 1.8);
    expect(effective('tank', 'glider', 1).dps).toBe(0);
  });
});
