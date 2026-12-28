import { describe, expect, it } from 'vitest';
import { BUILDINGS, canHit, UNITS } from '../../src/data/rts/match-kinds';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { isOpen } from '../../src/game/rts/flow';
import { addBuilding, addUnit, makeMatch, type Building, type Match } from '../../src/game/rts/match';
import { issue } from '../../src/game/rts/match-orders';
import { stepMatch } from '../../src/game/rts/match-step';
import { missing } from '../../src/game/rts/match-tech';
import { laneOf, pathGrid } from '../../src/game/rts/paths';

// The Stomper (doc 170): walking over low cover on its own lane, the rocket pods beside the autocannon, the lab it needs.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20 && !m.result; i++) stepMatch(m);
};
function arena(): Match {
  const m = makeMatch(SKIRMISH_MAP, 1, { fog: false });
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
}

/** A ring of sandbags round cells 41–43 × 41–43 with one wall piece in its north-west corner. */
function pen(m: Match): Building[] {
  const pieces: Building[] = [];
  for (let y = 40; y <= 44; y++) {
    for (let x = 40; x <= 44; x++) {
      if (x > 40 && x < 44 && y > 40 && y < 44) continue;
      pieces.push(addBuilding(m, 0, x === 40 && y === 40 ? 'wall' : 'sandbags', x, y, true));
    }
  }
  return pieces;
}

describe('Stomper: striding (doc 170)', () => {
  it('its lane opens sandbags of either side, not walls; other units keep them shut', () => {
    const m = arena();
    pen(m);
    const s = addUnit(m, 0, 'stomper', 30, 50);
    const foe = addUnit(m, 1, 'stomper', 30, 52);
    expect([laneOf(s), laneOf(foe), laneOf(addUnit(m, 0, 'tank', 33, 50))]).toEqual([2, 3, 0]);
    expect(isOpen(pathGrid(m, 2), 42, 44)).toBe(true);
    expect(isOpen(pathGrid(m, 3), 42, 44)).toBe(true);
    expect(isOpen(pathGrid(m, 2), 40, 40)).toBe(false);
    expect(isOpen(pathGrid(m, 0), 42, 44)).toBe(false);
    expect(isOpen(pathGrid(m, 1), 42, 44)).toBe(false);
  });

  it('walks out of a ring of sandbags that keeps a tank in, without breaking it', () => {
    const m = arena();
    const pieces = pen(m);
    const s = addUnit(m, 0, 'stomper', 42.5, 42.5);
    issue(m, 0, { type: 'move', ids: [s.id], x: 42.5, y: 50 });
    run(m, 8);
    expect(s.y).toBeGreaterThan(47);
    const t = addUnit(m, 0, 'tank', 42.5, 42.5);
    issue(m, 0, { type: 'move', ids: [t.id], x: 42.5, y: 50 });
    run(m, 8);
    expect(t.y).toBeLessThan(44);
    expect(pieces.every((p) => p.hp === BUILDINGS[p.kind].hp)).toBe(true);
  });
});

describe('Stomper: guns (doc 170)', () => {
  it('its rocket pods shoot down a flier while the autocannon fights a tank; the autocannon never aims at fliers', () => {
    expect(canHit(UNITS.stomper.weapon, true)).toBe(false);
    const m = arena();
    const s = addUnit(m, 0, 'stomper', 30, 46);
    const tank = addUnit(m, 1, 'tank', 30, 41);
    const glider = addUnit(m, 1, 'glider', 34, 46);
    [s.order, tank.order, glider.order] = [{ type: 'stop' }, { type: 'stop' }, { type: 'stop' }];
    run(m, 6);
    expect(glider.hp).toBeLessThan(UNITS.glider.hp - 3 * 13);
    expect(tank.hp).toBeLessThan(UNITS.tank.hp - 60);
    const cannon = m.events.filter((e) => e.type === 'shot' && e.side === 0 && e.look === 'cannon'); // stepMatch keeps events
    expect(cannon.length).toBeGreaterThan(3);
    expect(cannon.every((e) => e.type === 'shot' && e.x1 === tank.x && e.y1 === tank.y)).toBe(true);
  });

  it('with no flier the pods hold their fire: they are made for fliers', () => {
    const m = arena();
    const s = addUnit(m, 0, 'stomper', 30, 46);
    const tank = addUnit(m, 1, 'tank', 30, 41);
    [s.order, tank.order] = [{ type: 'stop' }, { type: 'stop' }];
    run(m, 3);
    const ours = m.events.filter((e) => e.type === 'shot' && e.side === 0);
    expect(ours.length).toBeGreaterThan(2);
    expect(ours.every((e) => e.type === 'shot' && e.look === 'cannon')).toBe(true);
  });

  it('needs the lab', () => {
    const m = arena();
    expect(missing(m, 0, 'stomper')).toEqual({ building: 'lab' });
    addBuilding(m, 0, 'lab', 20, 50, true);
    expect(missing(m, 0, 'stomper')).toBeNull();
  });
});
