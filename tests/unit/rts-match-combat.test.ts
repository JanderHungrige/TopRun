import { describe, expect, it } from 'vitest';
import { BUILDINGS, UNITS, type Side, type UnitKind } from '../../src/data/rts/match-kinds';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { isOpen } from '../../src/game/rts/flow';
import { addBuilding, addUnit, makeMatch, type Match, type Unit } from '../../src/game/rts/match';
import { issue } from '../../src/game/rts/match-orders';
import { hitFor } from '../../src/game/rts/match-combat';
import { stepMatch } from '../../src/game/rts/match-step';

// Combat (doc 124): damage, targeting, chasing, retaliation, attack-move and the first balance checks. Fights are set
// up in the open south of the ridge, away from both bases.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20 && !m.result; i++) stepMatch(m);
};
const arena = (): Match => {
  const m = makeMatch(SKIRMISH_MAP, 1);
  m.units = m.units.filter((u) => {
    if (u.kind === 'engineer' || u.kind === 'drone') m.byId.delete(u.id);
    return u.kind !== 'engineer' && u.kind !== 'drone';
  });
  return m;
};
const put = (m: Match, side: Side, kind: UnitKind, n: number, x: number, y: number): Unit[] =>
  Array.from({ length: n }, (_, i) => addUnit(m, side, kind, x + (i % 3) * 1.0, y + Math.floor(i / 3) * 1.0));
const alive = (us: readonly Unit[]): number => us.filter((u) => u.hp > 0).length;

describe('Combat: damage (doc 124)', () => {
  it('hits for damage minus armour, never below 0.5', () => {
    const m = arena();
    const [r] = put(m, 0, 'rifleman', 1, 30, 40);
    const [w] = put(m, 1, 'warrior', 1, 34, 40);
    if (!r || !w) throw new Error('setup');
    issue(m, 0, { type: 'attack', ids: [r.id], target: w.id });
    w.order = { type: 'stop' };
    w.hp = 1000;
    run(m, 0.1);
    expect(1000 - w.hp).toBe(UNITS.rifleman.weapon.damage - UNITS.warrior.armour);
    expect(hitFor(addUnit(m, 1, 'spitter', 0, 0), addUnit(m, 0, 'tank', 0, 0))).toBe(UNITS.spitter.weapon.damage + (UNITS.spitter.weapon.vsVehicle ?? 0) - UNITS.tank.armour);
    const e = addUnit(m, 0, 'engineer', 30, 44);
    const nest = addBuilding(m, 1, 'nest', 31, 45, true);
    issue(m, 0, { type: 'attack', ids: [e.id], target: nest.id });
    run(m, 3);
    expect(BUILDINGS.nest.hp - nest.hp).toBeGreaterThan(0);
    expect((BUILDINGS.nest.hp - nest.hp) % 3).toBe(0); // 4 − 1 armour a blow
  });

  it('the dead leave, and a dead building opens its cells', () => {
    const m = arena();
    const nest = addBuilding(m, 1, 'nest', 31, 45, true);
    const tanks = put(m, 0, 'tank', 3, 28, 42);
    issue(m, 0, { type: 'attack', ids: tanks.map((t) => t.id), target: nest.id });
    run(m, 60);
    expect(m.buildings.includes(nest)).toBe(false);
    expect(isOpen(m.grid, 31, 45)).toBe(true);
    expect(m.events.some((e) => e.type === 'death' && e.building)).toBe(true);
  });
});

describe('Combat: targeting (doc 124)', () => {
  it('an idle rifleman shoots a warrior that comes into sight, before a nest', () => {
    const m = arena();
    const [r] = put(m, 0, 'rifleman', 1, 30, 40);
    addBuilding(m, 1, 'nest', 34, 39, true);
    const [w] = put(m, 1, 'warrior', 1, 37, 40);
    if (!r || !w) throw new Error('setup');
    w.order = { type: 'stop' };
    run(m, 1);
    expect(r.target).toBe(w.id);
  });

  it('a plain move does not stop to fight; an attack-move fights on the way and then arrives', () => {
    const m = arena();
    const movers = put(m, 0, 'rifleman', 3, 20, 40);
    const fighters = put(m, 0, 'rifleman', 3, 20, 44);
    const drone = addUnit(m, 1, 'drone', 30, 42);
    drone.order = { type: 'stop' };
    issue(m, 0, { type: 'move', ids: movers.map((u) => u.id), x: 40, y: 40 });
    issue(m, 0, { type: 'attackMove', ids: fighters.map((u) => u.id), x: 40, y: 44 });
    run(m, 3);
    expect(movers.every((u) => u.exp === 0)).toBe(true);
    run(m, 15);
    expect(drone.hp).toBeLessThanOrEqual(0);
    expect(fighters.some((u) => u.exp > 0)).toBe(true);
    expect(fighters.every((u) => Math.hypot(u.x - 40, u.y - 44) < 3)).toBe(true);
  });

  it('a worker hit while idle hits back; a stopped rifleman does not chase out of range', () => {
    const m = arena();
    const e = addUnit(m, 0, 'engineer', 30, 40);
    const d = addUnit(m, 1, 'drone', 30.7, 40);
    issue(m, 1, { type: 'attack', ids: [d.id], target: e.id });
    run(m, 3);
    expect(e.exp).toBeGreaterThan(0);
    const [r] = put(m, 0, 'rifleman', 1, 20, 50);
    const [w] = put(m, 1, 'warrior', 1, 26.2, 50);
    if (!r || !w) throw new Error('setup');
    issue(m, 0, { type: 'stop', ids: [r.id] });
    w.order = { type: 'stop' };
    run(m, 2);
    expect(Math.hypot(r.x - 20, r.y - 50)).toBeLessThan(0.5);
    expect(r.exp).toBe(0);
  });

  it('an ordered attack chases a fleeing drone round a rock', () => {
    const m = arena();
    const [r] = put(m, 0, 'rifleman', 1, 18, 44);
    const d = addUnit(m, 1, 'drone', 23, 46);
    if (!r) throw new Error('setup');
    issue(m, 1, { type: 'move', ids: [d.id], x: 26, y: 56 });
    issue(m, 0, { type: 'attack', ids: [r.id], target: d.id });
    run(m, 20);
    expect(d.hp).toBeLessThanOrEqual(0);
  });
});

describe('Combat: first balance checks (doc 124)', () => {
  const fight = (a: [UnitKind, number], b: [UnitKind, number]): [number, number] => {
    const m = arena();
    const us = put(m, 0, a[0], a[1], 26, 42);
    const them = put(m, 1, b[0], b[1], 34, 42);
    issue(m, 0, { type: 'attackMove', ids: us.map((u) => u.id), x: 36, y: 42 });
    issue(m, 1, { type: 'attackMove', ids: them.map((u) => u.id), x: 24, y: 42 });
    run(m, 60);
    return [alive(us), alive(them)];
  };

  it('four riflemen beat two warriors', () => {
    const [us, them] = fight(['rifleman', 4], ['warrior', 2]);
    expect([us > 0, them]).toEqual([true, 0]);
  });

  it('two warriors beat one rifleman', () => {
    const [us, them] = fight(['rifleman', 1], ['warrior', 2]);
    expect([us, them > 0]).toEqual([0, true]);
  });

  it('for the same minerals: warriors beat riflemen, a tank beats warriors, spitters beat a tank, riflemen beat spitters', () => {
    expect(fight(['rifleman', 3], ['warrior', 3])[0]).toBe(0);
    expect(fight(['tank', 1], ['warrior', 3])).toEqual([1, 0]);
    expect(fight(['tank', 1], ['spitter', 2])[0]).toBe(0);
    expect(fight(['rifleman', 3], ['spitter', 2])[1]).toBe(0);
  });
});
