import { describe, expect, it } from 'vitest';
import { BUILDINGS, UNITS, type BuildingKind } from '../../src/data/rts/match-kinds';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { isOpen } from '../../src/game/rts/flow';
import { addBuilding, addUnit, makeMatch, targetOf, type Match } from '../../src/game/rts/match';
import { aboard, inside, refreshCover } from '../../src/game/rts/match-defence';
import { issue } from '../../src/game/rts/match-orders';
import { lineCells } from '../../src/game/rts/match-sites';
import { stepMatch } from '../../src/game/rts/match-step';

// Defences (doc 129): lines, cover, armed buildings, bunkers, repairs, breaking through. Set up in the open south of
// the ridge, with the starting workers taken off.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20 && !m.result; i++) stepMatch(m);
};
const arena = (): Match => {
  const m = makeMatch(SKIRMISH_MAP, 1);
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
};
const ring = (m: Match, kind: BuildingKind, cx: number, cy: number, size: number, gap = false): void => {
  for (let x = cx - 1; x <= cx + size; x++) {
    for (let y = cy - 1; y <= cy + size; y++) {
      const edge = x === cx - 1 || y === cy - 1 || x === cx + size || y === cy + size;
      if (edge && !(gap && y === cy + size && x === cx + 1)) addBuilding(m, 0, kind, x, y, true);
    }
  }
};

describe('Defences: lines and cover (doc 129)', () => {
  it('a line from (2, 2) to (6, 4) is five cells, end to end', () => {
    const cells = lineCells(2, 2, 6, 4);
    expect(cells).toHaveLength(5);
    expect(cells[0]).toEqual([2, 2]);
    expect(cells[4]).toEqual([6, 4]);
  });

  it('a wall line is paid and placed at once as far as the minerals go, and built cell after cell', () => {
    const m = arena();
    const e = addUnit(m, 0, 'engineer', 30, 38);
    m.minerals[0] = BUILDINGS.wall.cost * 4 + 10;
    const cells = lineCells(28, 40, 35, 40);
    expect(issue(m, 0, { type: 'buildLine', ids: [e.id], kind: 'wall', cells })).toBeNull();
    const walls = m.buildings.filter((b) => b.kind === 'wall');
    expect(walls).toHaveLength(4);
    expect(m.minerals[0]).toBe(10);
    run(m, BUILDINGS.wall.time * 4 + 12);
    expect(walls.every((b) => b.done)).toBe(true);
    expect(issue(m, 0, { type: 'buildLine', ids: [e.id], kind: 'wall', cells })).toBe('cost');
  });

  it('a trench neither blocks the way nor can be shot, and halves the ranged damage to a rifleman in it', () => {
    const m = arena();
    const t = addBuilding(m, 0, 'trench', 30, 40, true);
    refreshCover(m);
    expect(isOpen(m.grid, 30, 40)).toBe(true);
    expect(targetOf(m, t.id)).toBeNull();
    const r = addUnit(m, 0, 'rifleman', 30.5, 40.5);
    const open = addUnit(m, 0, 'rifleman', 30.5, 44.5);
    for (const u of [r, open]) [u.hp, u.order] = [1000, { type: 'stop' }];
    const s1 = addUnit(m, 1, 'spitter', 36.5, 40.5);
    const s2 = addUnit(m, 1, 'spitter', 36.5, 44.5);
    issue(m, 1, { type: 'attack', ids: [s1.id], target: r.id });
    issue(m, 1, { type: 'attack', ids: [s2.id], target: open.id });
    run(m, 0.1);
    expect(1000 - r.hp).toBeCloseTo((1000 - open.hp) / 2);
    expect(1000 - open.hp).toBe(UNITS.spitter.weapon.damage);
  });
});

describe('Defences: guns and bunkers (doc 129)', () => {
  it('an MG nest mows down warriors that walk into range', () => {
    const m = arena();
    addBuilding(m, 0, 'mg', 30, 40, true);
    const ws = [0, 1, 2].map((i) => addUnit(m, 1, 'warrior', 40 + i, 41));
    issue(m, 1, { type: 'move', ids: ws.map((w) => w.id), x: 25, y: 41 });
    run(m, 25);
    expect(ws.filter((w) => w.hp > 0)).toHaveLength(0);
  });

  it('a rifle squad and a rocket squad fill a bunker, cannot be hit there, shoot out of it, and come out when it falls', () => {
    const m = arena();
    const b = addBuilding(m, 0, 'bunker', 30, 40, true);
    const rs = [addUnit(m, 0, 'rifleman', 28, 44), addUnit(m, 0, 'rocket', 29.5, 44), addUnit(m, 0, 'rifleman', 31, 44)];
    issue(m, 0, { type: 'enter', ids: rs.map((r) => r.id), bunker: b.id });
    run(m, 4);
    expect(inside(m, b)).toHaveLength(2); // 5 + 3 figures of 8: the second rifle squad finds no room
    expect(aboard(m, b)).toBe(8);
    const ins = rs.filter((r) => r.inside === b.id);
    expect(targetOf(m, ins[0]?.id ?? 0)).toBeNull();
    const w = addUnit(m, 1, 'warrior', 36.5, 41);
    w.order = { type: 'stop' };
    w.hp = 1000;
    run(m, 2);
    expect(w.hp).toBeLessThan(1000);
    b.hp = 0;
    run(m, 0.1);
    expect(ins.every((r) => r.inside === 0 && r.hp === UNITS[r.kind].hp)).toBe(true);
  });

  it('engineers mend a wall back to full and pay a quarter of its price for a full repair', () => {
    const m = arena();
    const wall = addBuilding(m, 0, 'wall', 30, 40, true);
    wall.hp = 100;
    const e = addUnit(m, 0, 'engineer', 30.5, 42);
    m.minerals[0] = 100;
    expect(issue(m, 0, { type: 'repair', ids: [e.id], target: wall.id })).toBeNull();
    run(m, 20);
    expect(wall.hp).toBe(BUILDINGS.wall.hp);
    const paid = 100 - m.minerals[0];
    expect(paid).toBeCloseTo((BUILDINGS.wall.cost * 0.25 * 500) / BUILDINGS.wall.hp, 1);
    expect(e.order.type).toBe('idle');
  });
});

describe('Defences: breaking through (doc 129)', () => {
  it('warriors sent at a walled-in generator break a fence and reach it; with a gap they walk round', () => {
    for (const gap of [false, true]) {
      const m = arena();
      const g = addBuilding(m, 0, 'generator', 30, 40, true);
      ring(m, 'fence', 30, 40, 2, gap);
      const ws = [0, 1, 2].map((i) => addUnit(m, 1, 'warrior', 30 + i, 33));
      issue(m, 1, { type: 'attack', ids: ws.map((w) => w.id), target: g.id });
      for (let i = 0; i < 40 * 20 && g.hp === BUILDINGS.generator.hp; i++) stepMatch(m);
      const fences = m.buildings.filter((b) => b.kind === 'fence').length;
      expect(g.hp).toBeLessThan(BUILDINGS.generator.hp);
      if (gap) expect(fences).toBe(11);
      else expect(fences).toBeLessThan(12);
    }
  });
});
