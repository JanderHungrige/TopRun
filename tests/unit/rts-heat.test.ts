import { describe, expect, it } from 'vitest';
import { BRAZIER_LIFE, HEATER_BURNS, WARMS } from '../../src/data/rts/cold';
import { BUILDINGS } from '../../src/data/rts/match-kinds';
import { addBuilding, makeMatch, type Match } from '../../src/game/rts/match';
import { brightest, burns, heatAt, stampHeat } from '../../src/game/rts/heat';
import { preyOf } from '../../src/game/rts/hive-war';
import { issue } from '../../src/game/rts/match-orders';
import { banned } from '../../src/game/rts/match-tech';
import { put, run, snow, winter } from './rts-winter-kit';

// Heat (doc 267): every fire's circle, the heat plant's fuel, drums that burn down, our own buildings as firewood.

/** How far east of a point it is warm, in cells. */
const reach = (m: Match, x: number, y: number): number => {
  let d = 0;
  while (d < 20 && heatAt(m, x + d + 0.25, y) !== 0) d += 0.25;
  return d;
};

describe('Heat (doc 267)', () => {
  it('draws a circle round every source, as wide as its table says', () => {
    for (const kind of ['generator', 'heater', 'brazier', 'camp', 'pit', 'hive', 'nest'] as const) {
      const m = winter();
      m.fuel[0] = 100;
      const b = addBuilding(m, kind === 'camp' || kind === 'pit' || kind === 'hive' || kind === 'nest' ? 1 : 0, kind, 30, 30, true);
      stampHeat(m);
      expect(Math.abs(reach(m, b.x, b.y) - (WARMS[kind] ?? 0)), kind).toBeLessThanOrEqual(0.75);
    }
  });

  it('warms far round a parked kitchen, little round a driving one, two cells round a flame team', () => {
    const m = winter();
    const k = put(m, 0, 'kitchen', 30.5, 30.5);
    const f = put(m, 0, 'flamer', 30.5, 50.5);
    stampHeat(m);
    expect([reach(m, 30.5, 30.5), reach(m, 30.5, 50.5)]).toEqual([2.25, 2.25]); // the cells whose middle lies inside
    run(m, 3);
    expect(Math.round(reach(m, k.x, k.y))).toBe(5);
    run(m, 60);
    expect(f.warm).toBeGreaterThan(39);
  });

  it('takes a quarter of fuel a second for a heat plant; without any it goes out, and is lit again with a little', () => {
    const m = winter();
    m.fuel[0] = 10;
    const b = addBuilding(m, 0, 'heater', 30, 30, true);
    run(m, 20);
    expect(m.fuel[0]).toBeCloseTo(10 - 20 * HEATER_BURNS, 1);
    expect(burns(b)).toBe(true);
    run(m, 22);
    expect([m.fuel[0], burns(b)]).toEqual([0, false]);
    expect(heatAt(m, 31, 31)).toBe(0);
    m.fuel[0] = 3;
    run(m, 1);
    expect(burns(b)).toBe(false);
    m.fuel[0] = 20;
    run(m, 1);
    expect(burns(b)).toBe(true);
  });

  it('is put out and lit by hand, and takes nothing while it is out', () => {
    const m = winter();
    m.fuel[0] = 50;
    const b = addBuilding(m, 0, 'heater', 30, 30, true);
    expect(issue(m, 0, { type: 'stoke', id: b.id })).toBeNull();
    run(m, 10);
    expect([m.fuel[0], burns(b)]).toEqual([50, false]);
    issue(m, 0, { type: 'stoke', id: b.id });
    run(m, 1);
    expect(burns(b)).toBe(true);
    expect(issue(m, 0, { type: 'stoke', id: m.buildings[0]!.id })).toBe('kind');
  });

  it('burns a fire drum for three minutes, then it is gone, and nobody counts it as lost', () => {
    const m = winter();
    const b = addBuilding(m, 0, 'brazier', 30, 30, true);
    run(m, BRAZIER_LIFE - 2);
    expect(b.hp).toBeGreaterThan(0);
    run(m, 4);
    expect(m.buildings).not.toContain(b);
    expect(m.wrecks).toHaveLength(0);
  });

  it('pays a part of its price in fuel for a building burnt down, whose fire warms for a while', () => {
    const m = winter();
    const b = addBuilding(m, 0, 'barracks', 30, 30, true);
    expect(issue(m, 0, { type: 'burnDown', id: b.id })).toBeNull();
    expect(m.fuel[0]).toBe(Math.round(BUILDINGS.barracks.cost * 0.3));
    expect(m.cold?.burnt).toBe(1);
    run(m, 2);
    expect(heatAt(m, b.x, b.y)).not.toBe(0);
    run(m, 40);
    expect(heatAt(m, b.x, b.y)).toBe(0);
    expect(issue(m, 0, { type: 'burnDown', id: m.buildings.find((x) => x.kind === 'hq' && x.side === 0)!.id })).toBe('kind');
  });

  it('warms a while where a vehicle or a camp of the enemy burns', () => {
    const m = winter();
    const t = put(m, 1, 'racer', 30.5, 30.5);
    t.hp = 0;
    run(m, 1);
    expect(heatAt(m, 30.5, 30.5)).not.toBe(0);
    run(m, 22);
    expect(heatAt(m, 30.5, 30.5)).toBe(0);
  });

  it('keeps the winter\'s own things in the winter', () => {
    const [hot, cold] = [makeMatch({ ...snow(), world: 'desert' }, 1), winter()];
    for (const k of ['heater', 'brazier', 'kitchen'] as const) expect([banned(hot, 0, k), banned(cold, 0, k)]).toEqual([true, false]);
    const hq = hot.buildings.find((b) => b.kind === 'hq')!;
    expect(issue(hot, 0, { type: 'train', id: hq.id, kind: 'kitchen' })).not.toBeNull();
    expect(issue(hot, 0, { type: 'burnDown', id: addBuilding(hot, 0, 'barracks', 30, 30, true).id })).toBe('kind');
  });

  it('is mild on the Stewards\' lit ground, and the whole map colder when a light of theirs falls', () => {
    const m = winter(snow(), 1, { family: 'steward' });
    run(m, 30);
    const beacon = m.buildings.find((b) => b.kind === 'beacon')!;
    expect(heatAt(m, beacon.x, beacon.y + 3)).not.toBe(0);
    const spire = addBuilding(m, 1, 'spire', 50, 10, true);
    const was = m.cold!.degrees;
    spire.hp = 0;
    run(m, 0.1);
    expect(m.cold!.degrees).toBe(was - 2);
  });

  it('draws raids and every third wave to the outermost fire', () => {
    const m = winter();
    m.fuel[0] = 100;
    const [near, far] = [addBuilding(m, 0, 'heater', 8, 20, true), addBuilding(m, 0, 'heater', 30, 8, true)];
    const home = { x: 61, y: 2 };
    expect(brightest(m, home, true)).toBe(far);
    const k = put(m, 0, 'kitchen', 45, 10);
    k.still = 5;
    expect(brightest(m, home, false)).toBe(k);
    far.off = true;
    run(m, 0.2);
    expect(brightest(m, home, true)).toBe(near);
    expect(preyOf(m, { phase: 'home', sent: 2 })).toBe(near);
    expect(preyOf(m, { phase: 'home', sent: 0 })?.kind).toBe('hq');
  });
});
