import { describe, expect, it } from 'vitest';
import { UNITS } from '../../src/data/rts/match-kinds';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { addBuilding, addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { stepMatch } from '../../src/game/rts/match-step';
import { CALM, FIELD_RATE, GLOW_RATE, RATE } from '../../src/game/rts/shields';

// Shields (doc 161): soak hits first without armour, come back when calm, sooner on their glow, under fire by a spire.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20 && !m.result; i++) {
    m.events.length = 0;
    stepMatch(m);
  }
};
const arena = (): Match => {
  const m = makeMatch(SKIRMISH_MAP, 1, { family: 'steward', fog: false });
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
};

describe('shields (doc 161)', () => {
  it('a hit goes on the shield first, unarmoured, and only the rest on hit points', () => {
    const m = arena();
    const lancer = addUnit(m, 1, 'lancer', 30, 30);
    lancer.order = { type: 'stop' };
    const tank = addUnit(m, 0, 'tank', 30, 36);
    tank.order = { type: 'stop' };
    tank.target = lancer.id;
    tank.chosen = true;
    for (let i = 0; i < 40 && lancer.shield === UNITS.lancer.shield; i++) stepMatch(m);
    // a tank shell (30) on 80 shield: all of it on the shield, none of the lancer's armour taken off
    expect(lancer.shield).toBe((UNITS.lancer.shield ?? 0) - UNITS.tank.weapon.damage);
    expect(lancer.hp).toBe(UNITS.lancer.hp);
    lancer.shield = 10;
    lancer.hp = UNITS.lancer.hp;
    for (let i = 0; i < 60 && lancer.shield === 10; i++) stepMatch(m);
    expect(lancer.shield).toBe(0);
    expect(lancer.hp).toBe(UNITS.lancer.hp - (UNITS.tank.weapon.damage - 10));
  });

  it('a unit without a shield is hurt as before', () => {
    const m = arena();
    const scav = addUnit(m, 1, 'scav', 30, 30);
    expect(scav.shield).toBe(0);
    const rifle = addUnit(m, 0, 'rifleman', 30, 34);
    rifle.target = scav.id;
    rifle.chosen = true;
    for (let i = 0; i < 40 && scav.hp === UNITS.scav.hp; i++) stepMatch(m);
    expect(scav.hp).toBeLessThan(UNITS.scav.hp);
  });

  it('comes back after five calm seconds at 8 % a second, sooner and faster on lit glow', () => {
    const m = arena();
    const max = UNITS.lancer.shield ?? 0;
    const off = addUnit(m, 1, 'lancer', 30, 30);
    const on = addUnit(m, 1, 'lancer', 33, 30);
    for (const u of [off, on]) [u.shield, u.order] = [0, { type: 'stop' }];
    m.glow[30 * m.cells + 33] = 255;
    run(m, CALM - 1);
    expect(off.shield).toBe(0);
    expect(on.shield).toBeCloseTo(max * GLOW_RATE * 2, 5); // calm after 3 s on glow: seconds 3 and 4
    run(m, 2);
    expect(off.shield).toBeCloseTo(max * RATE * 2, 5); // calm at 5 s: seconds 5 and 6
  });

  it('next to a shield spire it comes back under fire; the spire gone, it does not', () => {
    const m = arena();
    const max = UNITS.lancer.shield ?? 0;
    const spire = addBuilding(m, 1, 'spire', 30, 26, true);
    const lancer = addUnit(m, 1, 'lancer', 30.5, 30);
    [lancer.shield, lancer.order] = [0, { type: 'stop' }];
    for (let i = 0; i < 20; i++) {
      lancer.calm = 0; // hit every tick
      stepMatch(m);
    }
    expect(lancer.shield).toBeCloseTo(max * FIELD_RATE, 5);
    spire.hp = 0;
    run(m, 0.1);
    const before = lancer.shield;
    for (let i = 0; i < 40; i++) {
      lancer.calm = 0;
      stepMatch(m);
    }
    expect(lancer.shield).toBe(before);
  });
});
