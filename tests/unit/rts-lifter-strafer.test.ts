import { describe, expect, it } from 'vitest';
import { BUILDINGS, UNITS } from '../../src/data/rts/match-kinds';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { aboardOf, landing, LAND_REACH } from '../../src/game/rts/carrier';
import { addBuilding, addUnit, makeMatch, setCells, type Match } from '../../src/game/rts/match';
import { issue } from '../../src/game/rts/match-orders';
import { stepMatch } from '../../src/game/rts/match-step';
import { locked } from '../../src/game/rts/match-tech';
import { circleOffset, CIRCLE_R } from '../../src/render/rts/flight-look';
import { FIRE_LIFE, isFireFx } from '../../src/render/rts/fire-look';
import { soundOf } from '../../src/scenes/rts/match-events';

// The transport helicopter (doc 193) and the ground-attack plane (doc 194): both from the airfield, the plane only with
// a lab; the helicopter carries eight figures over ground nobody can cross, sets them down only where they can stand
// and loses them when it is shot down; the plane's salvo hits armour and buildings hard and never a flier, and it is
// drawn circling while it waits. Set up in the open south of the ridge, workers taken off.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20 && !m.result; i++) stepMatch(m);
};
const arena = (): Match => {
  const m = makeMatch(SKIRMISH_MAP, 1);
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
};

describe('Helicopter and plane: making them (docs 193, 194)', () => {
  it('the airfield makes both; the plane needs a lab', () => {
    expect(BUILDINGS.airfield.trains).toEqual(expect.arrayContaining(['lifter', 'strafer']));
    const m = arena();
    expect(locked(m, 0, 'lifter')).toBe(false);
    expect(locked(m, 0, 'strafer')).toBe(true);
    addBuilding(m, 0, 'lab', 20, 44, true);
    expect(locked(m, 0, 'strafer')).toBe(false);
    expect([UNITS.lifter.air, UNITS.lifter.holds, UNITS.strafer.air]).toEqual([true, 8, true]);
  });
});

describe('Transport helicopter (doc 193)', () => {
  it('takes eight figures: a rifle squad and a medic team board, a flame team finds no room', () => {
    const m = arena();
    const c = addUnit(m, 0, 'lifter', 30, 40);
    const rs = [addUnit(m, 0, 'rifleman', 28, 42), addUnit(m, 0, 'medic', 31, 42.5), addUnit(m, 0, 'flamer', 35, 45)];
    expect(issue(m, 0, { type: 'enter', ids: rs.map((r) => r.id), bunker: c.id })).toBeNull();
    run(m, 5);
    expect(aboardOf(m, c)).toBe(7);
    expect(rs.map((r) => r.inside)).toEqual([c.id, c.id, 0]);
  });

  it('flies its riders over ground nobody can cross and sets them down beyond it, idle', () => {
    const m = arena();
    const c = addUnit(m, 0, 'lifter', 30, 40);
    const r = addUnit(m, 0, 'rifleman', 30, 41.2);
    issue(m, 0, { type: 'enter', ids: [r.id], bunker: c.id });
    run(m, 2);
    expect(r.inside).toBe(c.id);
    setCells(m, 33, 30, 4, true); // a canyon 4 cells wide across the way
    setCells(m, 33, 34, 4, true);
    setCells(m, 33, 38, 4, true);
    setCells(m, 33, 42, 4, true);
    issue(m, 0, { type: 'move', ids: [c.id], x: 40, y: 40 });
    run(m, 5);
    expect([Math.round(r.x), Math.round(r.y)]).toEqual([Math.round(c.x), Math.round(c.y)]);
    expect(issue(m, 0, { type: 'unload', id: c.id })).toBeNull();
    expect([r.inside, r.order.type]).toEqual([0, 'idle']);
    expect(r.x).toBeGreaterThan(37);
    expect(Math.hypot(r.x - c.x, r.y - c.y)).toBeLessThanOrEqual(LAND_REACH + 0.75);
  });

  it('refuses to unload where no figure can stand within two cells, and keeps its riders aboard', () => {
    const m = arena();
    const c = addUnit(m, 0, 'lifter', 30, 40);
    const r = addUnit(m, 0, 'rifleman', 30, 41.2);
    issue(m, 0, { type: 'enter', ids: [r.id], bunker: c.id });
    run(m, 2);
    setCells(m, 26, 36, 9, true);
    Object.assign(c, { x: 30.5, y: 40.5 });
    expect(landing(m, c)).toEqual([]);
    expect(issue(m, 0, { type: 'unload', id: c.id })).toBe('land');
    expect(r.inside).toBe(c.id);
  });

  it('shot down, it takes its riders with it', () => {
    const m = arena();
    const c = addUnit(m, 0, 'lifter', 30, 40);
    const r = addUnit(m, 0, 'rifleman', 30, 41.2);
    issue(m, 0, { type: 'enter', ids: [r.id], bunker: c.id });
    run(m, 2);
    expect(r.inside).toBe(c.id);
    c.hp = 0;
    run(m, 0.1);
    expect(m.units.includes(r)).toBe(false);
  });
});

describe('Ground-attack plane (doc 194)', () => {
  const firstSalvo = (kind: 'tank' | 'rifleman'): number => {
    const m = arena();
    const p = addUnit(m, 0, 'strafer', 30, 40);
    const t = addUnit(m, 1, kind, 30, 43.5);
    const hp = t.hp;
    issue(m, 0, { type: 'attack', ids: [p.id], target: t.id });
    run(m, 1);
    return hp - t.hp;
  };

  it('one salvo hits a tank much harder than a rifle squad, and a building takes its bonus', () => {
    const tank = firstSalvo('tank');
    expect(tank).toBeGreaterThan(60);
    expect(tank).toBeGreaterThan(firstSalvo('rifleman') * 1.5);
    const m = arena();
    const p = addUnit(m, 0, 'strafer', 30, 40);
    const pit = addBuilding(m, 1, 'pit', 29, 42, true);
    const hp = pit.hp;
    issue(m, 0, { type: 'attack', ids: [p.id], target: pit.id });
    run(m, 1);
    expect(hp - pit.hp).toBeGreaterThan(UNITS.strafer.weapon.damage + 10);
  });

  it('takes no order against a glider and does not fire at one', () => {
    const m = arena();
    const p = addUnit(m, 0, 'strafer', 30, 40);
    const g = addUnit(m, 1, 'glider', 31, 41);
    issue(m, 0, { type: 'attack', ids: [p.id], target: g.id });
    expect(p.order.type).not.toBe('attack');
    const hp = g.hp;
    run(m, 0.5);
    expect(g.hp).toBe(hp);
  });

  it('fires a salvo of rockets you can hear and see where the commander sees it', () => {
    const shot = { type: 'shot', side: 0, look: 'salvo', x0: 1, y0: 1, x1: 4, y1: 1, n: 1 } as const;
    expect([soundOf(shot, true), soundOf(shot, false)]).toEqual(['rocket', null]);
    expect(isFireFx('salvo')).toBe(true);
    expect(FIRE_LIFE.salvo).toBeLessThan(2);
  });

  it('is drawn on a circle round its real spot while it waits, and straight while it moves or aims', () => {
    const p = { kind: 'strafer' as const, moving: false, target: 0, id: 7 };
    for (const time of [0, 0.7, 1.9]) {
      const c = circleOffset(p, time);
      expect(c).not.toBeNull();
      expect(Math.hypot(c?.dx ?? 0, c?.dy ?? 0)).toBeCloseTo(CIRCLE_R, 5);
    }
    expect(circleOffset({ ...p, moving: true }, 1)).toBeNull();
    expect(circleOffset({ ...p, target: 3 }, 1)).toBeNull();
    expect(circleOffset({ ...p, kind: 'gunship' }, 1)).toBeNull();
  });
});
