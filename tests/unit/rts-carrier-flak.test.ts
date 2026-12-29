import { describe, expect, it } from 'vitest';
import { BUILDINGS, UNITS } from '../../src/data/rts/match-kinds';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { aboardOf, HURT } from '../../src/game/rts/carrier';
import { addBuilding, addUnit, makeMatch, setCells, targetOf, type Match } from '../../src/game/rts/match';
import { boxSelect, intentAt } from '../../src/game/rts/match-intent';
import { issue } from '../../src/game/rts/match-orders';
import { stepMatch } from '../../src/game/rts/match-step';
import { locked } from '../../src/game/rts/match-tech';

// The infantry carrier and the flak tank (doc 189): made at the depot, the flak tank only with an armoury; a carrier
// takes five figures, carries them out of reach, lets them out on UNLOAD and, destroyed, hurt — or loses them where
// nobody can stand; the flak tank shoots only at fliers. Set up in the open south of the ridge, workers taken off.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20 && !m.result; i++) stepMatch(m);
};
const arena = (): Match => {
  const m = makeMatch(SKIRMISH_MAP, 1);
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
};

describe('Carrier and flak tank: making them (doc 189)', () => {
  it('the depot makes both; the flak tank needs an armoury', () => {
    expect(BUILDINGS.depot.trains).toEqual(expect.arrayContaining(['carrier', 'flakTank']));
    const m = arena();
    expect(locked(m, 0, 'carrier')).toBe(false);
    expect(locked(m, 0, 'flakTank')).toBe(true);
    addBuilding(m, 0, 'armoury', 20, 44, true);
    expect(locked(m, 0, 'flakTank')).toBe(false);
  });
});

describe('Infantry carrier (doc 189)', () => {
  it('takes five figures: a rocket team and a flame team board, a rifle squad finds no room', () => {
    const m = arena();
    const c = addUnit(m, 0, 'carrier', 30, 40);
    const rs = [addUnit(m, 0, 'rocket', 28, 42), addUnit(m, 0, 'flamer', 29, 42.5), addUnit(m, 0, 'rifleman', 34, 45)];
    expect(issue(m, 0, { type: 'enter', ids: rs.map((r) => r.id), bunker: c.id })).toBeNull();
    run(m, 4);
    expect(aboardOf(m, c)).toBe(5);
    expect(rs.map((r) => r.inside)).toEqual([c.id, c.id, 0]);
  });

  it('a tap on the own carrier with infantry chosen puts them in; with a tank chosen it picks the carrier', () => {
    const m = arena();
    const c = addUnit(m, 0, 'carrier', 30, 40);
    const r = addUnit(m, 0, 'rocket', 28, 42);
    const t = addUnit(m, 0, 'tank', 33, 42);
    expect(intentAt(m, 0, [r.id], c.x, c.y, { attack: false, command: false })).toEqual({
      type: 'order', command: { type: 'enter', ids: [r.id], bunker: c.id },
    });
    expect(intentAt(m, 0, [t.id], c.x, c.y, { attack: false, command: false })).toEqual({ type: 'select', ids: [c.id] });
  });

  it('riders go where it drives, cannot be shot or picked, and get out on UNLOAD', () => {
    const m = arena();
    const c = addUnit(m, 0, 'carrier', 30, 40);
    const r = addUnit(m, 0, 'rocket', 29, 41);
    issue(m, 0, { type: 'enter', ids: [r.id], bunker: c.id });
    run(m, 2);
    issue(m, 0, { type: 'move', ids: [c.id], x: 40, y: 40 });
    run(m, 6);
    expect(Math.hypot(r.x - c.x, r.y - c.y)).toBeLessThan(0.01);
    expect(c.x).toBeGreaterThan(36);
    expect(targetOf(m, r.id)).toBeNull();
    expect(boxSelect(m, 0, c.x - 2, c.y - 2, c.x + 2, c.y + 2)).toEqual([c.id]);
    expect(issue(m, 0, { type: 'unload', id: c.id })).toBeNull();
    expect(r.inside).toBe(0);
    expect(Math.hypot(r.x - c.x, r.y - c.y)).toBeGreaterThan(0.3);
    expect(r.order.type).toBe('idle');
  });

  it('destroyed, it lets its riders out with a quarter of their health lost', () => {
    const m = arena();
    const c = addUnit(m, 0, 'carrier', 30, 40);
    const r = addUnit(m, 0, 'rocket', 29, 41);
    issue(m, 0, { type: 'enter', ids: [r.id], bunker: c.id });
    run(m, 2);
    c.hp = 0;
    run(m, 0.05);
    expect(m.units.includes(c)).toBe(false);
    expect(r.inside).toBe(0);
    expect(r.hp).toBeCloseTo(UNITS.rocket.hp * (1 - HURT));
  });

  it('destroyed where nobody can stand (a blown bridge), its riders fall with it', () => {
    const m = arena();
    const c = addUnit(m, 0, 'carrier', 30.5, 40.5);
    const r = addUnit(m, 0, 'rocket', 29, 41);
    issue(m, 0, { type: 'enter', ids: [r.id], bunker: c.id });
    run(m, 2);
    setCells(m, Math.floor(c.x), Math.floor(c.y), 1, true);
    c.hp = 0;
    run(m, 0.05);
    expect(m.units.includes(r)).toBe(false);
  });
});

describe('Flak tank (doc 189)', () => {
  it('shoots gliders out of the sky and never at the ground', () => {
    const m = arena();
    const f = addUnit(m, 0, 'flakTank', 30, 40);
    const g = addUnit(m, 1, 'glider', 36, 40);
    const w = addUnit(m, 1, 'warrior', 33, 40);
    [g.order, w.order, w.hp] = [{ type: 'stop' }, { type: 'stop' }, 1000];
    issue(m, 0, { type: 'attack', ids: [f.id], target: w.id }); // a ground target: the flak tank takes no such order
    expect(f.order.type).not.toBe('attack');
    run(m, 6);
    expect(g.hp).toBeLessThanOrEqual(0);
    expect(w.hp).toBe(1000);
  });

  it('its splash catches a second glider beside its target', () => {
    const m = arena();
    const f = addUnit(m, 0, 'flakTank', 30, 40);
    const gs = [addUnit(m, 1, 'glider', 36, 40), addUnit(m, 1, 'glider', 36.4, 40.3)];
    for (const g of gs) [g.order, g.hp] = [{ type: 'stop' }, 1000];
    issue(m, 0, { type: 'attack', ids: [f.id], target: gs[0]?.id ?? 0 });
    run(m, 1);
    expect(gs.every((g) => g.hp < 1000)).toBe(true);
  });
});
