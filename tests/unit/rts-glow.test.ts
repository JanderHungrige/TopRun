import { describe, expect, it } from 'vitest';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { addBuilding, addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { stepMatch } from '../../src/game/rts/match-step';
import { canPlace } from '../../src/game/rts/match-sites';
import { LIGHT_PER_CELL, LIT, litAt } from '../../src/game/rts/glow';

// The Stewards' glowing ground (doc 162): spread, withering, building on it, light, burning.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20 && !m.result; i++) {
    m.events.length = 0;
    stepMatch(m);
  }
};
const stewards = (): Match => {
  const m = makeMatch(SKIRMISH_MAP, 1, { family: 'steward', fog: false });
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
};
const beaconOf = (m: Match) => m.buildings.find((b) => b.kind === 'beacon')!;

describe('glow (doc 162)', () => {
  it('the beacon starts with its round lit and pays light for it', () => {
    const m = stewards();
    const b = beaconOf(m);
    expect(litAt(m, b.x + 8, b.y)).toBe(true);
    expect(litAt(m, b.x + 10, b.y)).toBe(false);
    run(m, 1);
    expect(m.lit).toBeGreaterThan(180);
    const fuel = m.fuel[1];
    run(m, 10);
    expect(m.fuel[1] - fuel).toBeCloseTo(m.lit * LIGHT_PER_CELL * 10, 1);
  });

  it('a spire spreads its own round cell by cell, and it withers when the spire falls', () => {
    const m = stewards();
    const b = beaconOf(m);
    const spire = addBuilding(m, 1, 'spire', Math.floor(b.x) - 8, Math.floor(b.y), true);
    const far = { x: spire.x - 4.5, y: spire.y };
    expect(litAt(m, far.x, far.y)).toBe(false);
    run(m, 10);
    expect(litAt(m, spire.x - 2, spire.y)).toBe(true);
    run(m, 20);
    expect(litAt(m, far.x, far.y)).toBe(true);
    spire.hp = 0;
    run(m, 17);
    expect(litAt(m, far.x, far.y)).toBe(false);
    expect(litAt(m, b.x + 8, b.y)).toBe(true);
  });

  it('Steward buildings stand on lit glow only; the beacon anywhere', () => {
    const m = stewards();
    const b = beaconOf(m);
    const on = { cx: Math.floor(b.x) + 3, cy: Math.floor(b.y) + 3 };
    expect(canPlace(m, 1, 'chamber', on.cx, on.cy)).toBe(true);
    expect(canPlace(m, 1, 'chamber', 30, 30)).toBe(false);
    expect(canPlace(m, 1, 'beacon', 30, 30)).toBe(true);
  });

  it('an idle tank burns the glow it sees in range, and the burnt cells stay dark', () => {
    const m = stewards();
    const b = beaconOf(m);
    const tank = addUnit(m, 0, 'tank', b.x - 14, b.y);
    tank.order = { type: 'stop' };
    run(m, 3);
    const burnt = [...m.scorch].filter((s) => s > 0).length;
    expect(burnt).toBeGreaterThan(0);
    const cell = m.scorch.findIndex((s) => s > 0);
    expect(m.glow[cell]).toBeLessThan(LIT);
    run(m, 10);
    expect(m.glow[cell]).toBe(0);
  });

  it('an idle rifle squad does not shoot at the glow', () => {
    const m = stewards();
    const b = beaconOf(m);
    const squad = addUnit(m, 0, 'rifleman', b.x - 12, b.y);
    squad.order = { type: 'stop' };
    run(m, 3);
    expect([...m.scorch].some((s) => s > 0)).toBe(false);
  });

  it('a match of another family has no glow', () => {
    const m = makeMatch(SKIRMISH_MAP, 1, { family: 'warpack' });
    run(m, 5);
    expect(m.lit).toBe(0);
    expect([...m.glow].some((g) => g > 0)).toBe(false);
  });
});
