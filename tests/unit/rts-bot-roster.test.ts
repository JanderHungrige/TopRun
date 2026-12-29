import { describe, expect, it } from 'vitest';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import type { UnitKind } from '../../src/data/rts/match-kinds';
import { aboardOf } from '../../src/game/rts/carrier';
import { carry, mineTheWayIn, raid } from '../../src/game/rts/bot-carry';
import { airfieldPick, barracksPick, depotPick, newIntel, scout } from '../../src/game/rts/bot-mix';
import { addBuilding, addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { stepMatch } from '../../src/game/rts/match-step';

// The commander bot's whole roster (doc 214): what it has seen, the shares it trains the eight by, and the
// specialists at work. Set up in the open south of the ridge, workers taken off, no fog.

function arena(): Match {
  const m = makeMatch(SKIRMISH_MAP, 1, { fog: false, family: 'swarm' });
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
}
const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20; i++) stepMatch(m);
};
const many = (m: Match, side: 0 | 1, kind: UnitKind, n: number, y = 50): void => {
  for (let i = 0; i < n; i++) addUnit(m, side, kind, 20 + i * 1.2, y);
};
const stand = (m: Match, kind: 'armoury' | 'lab' | 'airfield', x: number): void => void addBuilding(m, 0, kind, x, 58, true);

describe('The commander bot scouts (doc 214)', () => {
  it('keeps the most enemy fliers, infantry and armour it has seen at once', () => {
    const m = arena();
    const intel = newIntel();
    many(m, 1, 'glider', 3, 46);
    many(m, 1, 'warrior', 7, 44);
    many(m, 1, 'brute', 2, 42);
    run(m, 0.3);
    scout(m, intel);
    for (const u of m.units) u.hp = 0;
    run(m, 0.1);
    scout(m, intel);
    expect([intel.fliers, intel.infantry, intel.armour]).toEqual([3, 7, 2]);
  });
});

describe('The shares (doc 214)', () => {
  it('a flamer for three rifle squads once six infantry were seen and the armoury stands; a mortar against defences', () => {
    const m = arena();
    many(m, 0, 'rifleman', 3);
    const intel = { ...newIntel(), infantry: 6 };
    expect(barracksPick(m, intel)).toBeNull();
    stand(m, 'armoury', 20);
    expect(barracksPick(m, intel)).toBe('flamer');
    addUnit(m, 0, 'flamer', 30, 52);
    expect(barracksPick(m, intel)).toBeNull();
    stand(m, 'lab', 26);
    expect(barracksPick(m, { ...intel, defences: 2 })).toBe('mortar');
    expect(barracksPick(m, intel)).toBe('commando');
  });

  it('flak tanks by the fliers seen, then a minelayer and a carrier for six squads', () => {
    const m = arena();
    expect(depotPick(m, { ...newIntel(), fliers: 3 })).toBe('flakTank');
    many(m, 0, 'flakTank', 2, 52);
    expect(depotPick(m, { ...newIntel(), fliers: 3 })).toBeNull();
    stand(m, 'armoury', 20);
    expect(depotPick(m, newIntel())).toBe('minelayer');
    addUnit(m, 0, 'minelayer', 30, 54);
    many(m, 0, 'rifleman', 6);
    expect(depotPick(m, newIntel())).toBe('carrier');
  });

  it('a strafer (two against armour), then a lifter', () => {
    const m = arena();
    expect(airfieldPick(m, newIntel())).toBe('strafer');
    addUnit(m, 0, 'strafer', 30, 50);
    expect(airfieldPick(m, { ...newIntel(), armour: 4 })).toBe('strafer');
    expect(airfieldPick(m, newIntel())).toBe('lifter');
  });
});

describe('The specialists at work (doc 214)', () => {
  it('a carrier at home takes idle rifle squads aboard and, on the attack, lets them out near the enemy', () => {
    const m = arena();
    const c = addUnit(m, 0, 'carrier', 24, 50);
    many(m, 0, 'rifleman', 2, 52);
    carry(m, false);
    run(m, 4);
    expect(aboardOf(m, c)).toBeGreaterThan(0);
    addUnit(m, 1, 'warrior', c.x, c.y - 4);
    carry(m, true);
    run(m, 0.2);
    expect(aboardOf(m, c)).toBe(0);
  });

  it('an idle minelayer goes to mine the top of the home ramp between attacks, not during one', () => {
    const m = arena();
    const l = addUnit(m, 0, 'minelayer', 24, 50);
    mineTheWayIn(m, true);
    expect(l.order.type).toBe('idle');
    mineTheWayIn(m, false);
    expect(l.order.type).toBe('mines');
  });

  it('an idle commando goes for the nearest known enemy production building', () => {
    const m = arena();
    const nest = addBuilding(m, 1, 'nest', 30, 30, true);
    const k = addUnit(m, 0, 'commando', 24, 50);
    run(m, 0.3);
    raid(m);
    expect(k.order).toEqual({ type: 'attack', target: nest.id });
  });
});
