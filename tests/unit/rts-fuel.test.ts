import { describe, expect, it } from 'vitest';
import { VENT_FUEL } from '../../src/data/rts/match-kinds';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { addBuilding, addUnit, makeMatch, type Match, type Vent } from '../../src/game/rts/match';
import { issue } from '../../src/game/rts/match-orders';
import { stepMatch } from '../../src/game/rts/match-step';

// Fuel (doc 133): vents, pumps and taps, pumping, prices in minerals and fuel.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20 && !m.result; i++) stepMatch(m);
};

const blocked = (m: Match, x: number, y: number): boolean => m.grid.blocked[y * m.cells + x] === 1;

function homeVent(m: Match, side: 0 | 1): Vent {
  const main = m.buildings.find((b) => b.side === side && (b.kind === 'hq' || b.kind === 'hive'));
  if (!main) throw new Error('setup');
  const [v] = [...m.vents].sort((a, b) => Math.hypot(a.x - main.x, a.y - main.y) - Math.hypot(b.x - main.x, b.y - main.y));
  if (!v) throw new Error('setup');
  return v;
}

describe('Fuel (doc 133)', () => {
  it('has three blocked vents a side, 2500 fuel each, two near home', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    expect(m.vents).toHaveLength(6);
    for (const v of m.vents) {
      expect(v.amount).toBe(VENT_FUEL);
      expect(blocked(m, v.cx, v.cy) && blocked(m, v.cx + 1, v.cy + 1)).toBe(true);
    }
    const hq = m.buildings[0];
    if (!hq) throw new Error('setup');
    expect(m.vents.filter((v) => Math.hypot(v.x - hq.x, v.y - hq.y) < 7)).toHaveLength(2);
    expect(m.fuel).toEqual([0, 0]);
  });

  it('puts a pump only on a free vent', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    m.minerals[0] = 1000;
    const v = homeVent(m, 0);
    const a = m.units.find((u) => u.side === 0 && u.kind === 'engineer'); // pioneers build (doc 167)
    const b = addUnit(m, 0, 'engineer', (a?.x ?? 0) + 1, a?.y ?? 0);
    if (!a) throw new Error('setup');
    expect(issue(m, 0, { type: 'build', id: a.id, kind: 'pump', cx: 20, cy: 44 })).toBe('place');
    expect(issue(m, 0, { type: 'build', id: a.id, kind: 'pump', cx: v.cx, cy: v.cy })).toBeNull();
    run(m, 14);
    expect(issue(m, 0, { type: 'build', id: b.id, kind: 'pump', cx: v.cx, cy: v.cy })).toBe('place');
  });

  it('three engineers on a pump bring about 100 fuel a minute, one at the pump at a time', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    const v = homeVent(m, 0);
    addBuilding(m, 0, 'pump', v.cx, v.cy, true);
    const crew = m.units.filter((u) => u.side === 0).slice(0, 3);
    expect(issue(m, 0, { type: 'gather', ids: crew.map((u) => u.id), patch: v.id })).toBeNull();
    let most = 0;
    for (let i = 0; i < 60 * 20; i++) {
      stepMatch(m);
      most = Math.max(most, crew.filter((u) => u.order.type === 'gather' && u.order.phase === 'mine').length);
    }
    expect(most).toBe(1);
    expect(m.fuel[0]).toBeGreaterThanOrEqual(80);
    expect(m.fuel[0]).toBeLessThanOrEqual(120);
    expect(v.amount).toBe(VENT_FUEL - m.fuel[0] - crew.reduce((n, u) => n + (u.carryFuel ? u.carry : 0), 0));
  });

  it('prices a tank in minerals and fuel: refused for fuel, paid and paid back with both', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    const depot = addBuilding(m, 0, 'depot', 20, 44, true);
    m.minerals[0] = 500;
    expect(issue(m, 0, { type: 'train', id: depot.id, kind: 'tank' })).toBe('fuel');
    m.fuel[0] = 60;
    expect(issue(m, 0, { type: 'train', id: depot.id, kind: 'tank' })).toBeNull();
    expect([m.minerals[0], m.fuel[0]]).toEqual([350, 10]);
    expect(issue(m, 0, { type: 'cancel', id: depot.id })).toBeNull();
    expect([m.minerals[0], m.fuel[0]]).toEqual([500, 60]);
    m.minerals[0] = 100;
    expect(issue(m, 0, { type: 'train', id: depot.id, kind: 'tank' })).toBe('cost');
  });

  it('keeps the vent blocked when the pump dies, and it takes a new one', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    const v = homeVent(m, 0);
    const pump = addBuilding(m, 0, 'pump', v.cx, v.cy, true);
    pump.hp = 0;
    run(m, 0.1);
    expect(m.buildings.includes(pump)).toBe(false);
    expect(blocked(m, v.cx, v.cy)).toBe(true);
    const a = m.units.find((u) => u.side === 0 && u.kind === 'engineer');
    if (!a) throw new Error('setup');
    m.minerals[0] = 100;
    expect(issue(m, 0, { type: 'build', id: a.id, kind: 'pump', cx: v.cx, cy: v.cy })).toBeNull();
  });

  it('turns a drone into a tap that fills the hive with fuel', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    const v = homeVent(m, 1);
    const drones = m.units.filter((u) => u.side === 1).sort((a, b) => Math.hypot(a.x - v.x, a.y - v.y) - Math.hypot(b.x - v.x, b.y - v.y));
    const [d] = drones;
    if (!d) throw new Error('setup');
    expect(issue(m, 1, { type: 'build', id: d.id, kind: 'tap', cx: v.cx, cy: v.cy })).toBeNull();
    run(m, 30);
    const tap = m.buildings.find((b) => b.kind === 'tap');
    expect(tap?.done).toBe(true);
    const rest = drones.filter((u) => u.hp > 0).slice(0, 3);
    issue(m, 1, { type: 'gather', ids: rest.map((u) => u.id), patch: v.id });
    run(m, 30);
    expect(m.fuel[1]).toBeGreaterThan(30);
  });
});
