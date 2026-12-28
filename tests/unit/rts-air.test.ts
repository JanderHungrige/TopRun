import { describe, expect, it } from 'vitest';
import { BUILDINGS, UNITS } from '../../src/data/rts/match-kinds';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { addBuilding, addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { hitFor } from '../../src/game/rts/match-combat';
import { issue } from '../../src/game/rts/match-orders';
import { stepMatch } from '../../src/game/rts/match-step';

// Air (doc 130): the hive's glider flies over walls; only riflemen, spitters and flak can hit it.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20 && !m.result; i++) stepMatch(m);
};
const arena = (): Match => {
  const m = makeMatch(SKIRMISH_MAP, 1);
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
};

describe('Air (doc 130)', () => {
  it('a glider flies straight over a wall line; a warrior has to go round', () => {
    const m = arena();
    for (let x = 24; x <= 38; x++) addBuilding(m, 0, 'wall', x, 40, true);
    const g = addUnit(m, 1, 'glider', 31, 36);
    const w = addUnit(m, 1, 'warrior', 31, 36);
    issue(m, 1, { type: 'move', ids: [g.id, w.id], x: 31, y: 45 });
    let [far, wide, round] = [0, 0, 0];
    for (let i = 0; i < 80; i++) {
      stepMatch(m);
      if (g.order.type === 'move') [far, wide] = [Math.max(far, g.y), Math.max(wide, Math.abs(g.x - 31))];
      round = Math.max(round, Math.abs(w.x - 31));
    }
    expect(far).toBeGreaterThan(44);
    expect(wide).toBeLessThan(0.1);
    expect(round).toBeGreaterThan(7);
  });

  it('tanks and MG nests leave a glider alone; riflemen and flak bring it down', () => {
    const m = arena();
    const g = addUnit(m, 1, 'glider', 31, 40);
    g.order = { type: 'stop' };
    g.hp = 1000;
    const tank = addUnit(m, 0, 'tank', 31, 44);
    addBuilding(m, 0, 'mg', 34, 39, true);
    issue(m, 0, { type: 'attack', ids: [tank.id], target: g.id });
    run(m, 3);
    expect(g.hp).toBe(1000);
    g.hp = UNITS.glider.hp;
    addBuilding(m, 0, 'flak', 26, 40, true);
    addUnit(m, 0, 'rifleman', 31, 43);
    run(m, 8);
    expect(g.hp).toBeLessThanOrEqual(0);
  });

  it('a glider hits a building for 20 and a rifleman for 10', () => {
    const m = arena();
    const b = addBuilding(m, 0, 'generator', 30, 40, true);
    const r = addUnit(m, 0, 'rifleman', 0, 0);
    const w = UNITS.glider.weapon;
    expect(hitFor(m, w, b)).toBe(20 - BUILDINGS.generator.armour);
    expect(hitFor(m, w, r)).toBe(10);
  });
});
