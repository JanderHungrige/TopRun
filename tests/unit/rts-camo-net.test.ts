import { describe, expect, it } from 'vitest';
import { BUILDINGS, DEFENCE_KINDS } from '../../src/data/rts/match-kinds';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { MISSIONS } from '../../src/data/rts/missions';
import { NET_SHAPES, netCovers, netShape, netsOf, underNet } from '../../src/game/rts/camo-net';
import { seesThing } from '../../src/game/rts/fog';
import { addBuilding, addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { issue } from '../../src/game/rts/match-orders';
import { canPlace } from '../../src/game/rts/match-sites';
import { stepMatch } from '../../src/game/rts/match-step';
import { CAMO_AFTER } from '../../src/game/rts/recon';
import { variantOf, variantsOf } from '../../src/render/rts/art-variant';

// The camouflage net (doc 183): a cheap 3 × 3 defence that hides its side's ground units standing still under it.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < Math.max(1, seconds * 20) && !m.result; i++) stepMatch(m);
};
function arena(): Match {
  const m = makeMatch(SKIRMISH_MAP, 1, { fog: false });
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
}

describe('Camo net (doc 183)', () => {
  it('is a cheap 3 × 3 defence that blocks nothing and cannot be shot, open from mission 5', () => {
    const s = BUILDINGS.net;
    expect([s.cost, s.size, s.solid, s.targetable, s.power, s.supply]).toEqual([40, 3, false, false, 0, 0]);
    expect(DEFENCE_KINDS).toContain('net');
    expect(MISSIONS.find((x) => x.number === 5 && x.world === 1)?.unlocks).toContain('net');
  });

  it('hides a tank and a rifle squad standing still under it, never a gunship, and shows them when an enemy comes close', () => {
    const m = arena();
    addBuilding(m, 0, 'net', 29, 45, true);
    const tank = addUnit(m, 0, 'tank', 30.5, 46.5);
    const rifles = addUnit(m, 0, 'rifleman', 29.5, 45.5);
    const ship = addUnit(m, 0, 'gunship', 31.5, 46);
    const out = addUnit(m, 0, 'rifleman', 34, 46.5);
    const bare = addUnit(m, 0, 'rifleman', 29.5, 47.5); // in the net's cells, where its shape leaves the ground open
    const w = addUnit(m, 1, 'warrior', 30, 36);
    for (const u of [tank, rifles, ship, out, bare, w]) u.order = { type: 'stop' };
    run(m, CAMO_AFTER + 0.5);
    expect([tank.hidden, rifles.hidden, ship.hidden, out.hidden, bare.hidden]).toEqual([true, true, false, false, false]);
    expect(seesThing(m, 1, tank)).toBe(false);
    expect(seesThing(m, 0, tank)).toBe(true);
    expect(issue(m, 1, { type: 'attack', ids: [w.id], target: tank.id })).toBe('kind');
    [w.x, w.y, w.px, w.py] = [30.5, 43.8, 30.5, 43.8];
    run(m, 0.25);
    expect(tank.hidden).toBe(false);
  });

  it('shows a unit that moves out, and hides nothing under an unfinished or an enemy net', () => {
    const m = arena();
    addBuilding(m, 0, 'net', 29, 45, true);
    const tank = addUnit(m, 0, 'tank', 30.5, 46.5);
    tank.order = { type: 'stop' };
    run(m, CAMO_AFTER + 0.5);
    expect(tank.hidden).toBe(true);
    issue(m, 0, { type: 'move', ids: [tank.id], x: 30.5, y: 52 });
    run(m, 0.2);
    expect(tank.hidden).toBe(false);
    run(m, CAMO_AFTER + 2);
    expect(underNet(netsOf(m), tank)).toBe(false);
    expect(tank.hidden).toBe(false);
    const site = addBuilding(m, 0, 'net', 40, 45, false);
    const other = addUnit(m, 0, 'tank', 41.5, 46.5);
    other.order = { type: 'stop' };
    addBuilding(m, 1, 'net', 45, 45, true);
    const theirs = addUnit(m, 0, 'tank', 46.5, 46.5);
    theirs.order = { type: 'stop' };
    run(m, CAMO_AFTER + 0.5);
    expect(site.done).toBe(false);
    expect([other.hidden, theirs.hidden]).toEqual([false, false]);
  });

  it('covers half to three quarters of its 3 × 3 in four shapes, the shape the art draws (owner, 2026-12-28)', () => {
    expect(NET_SHAPES).toHaveLength(variantsOf('net'));
    for (const shape of NET_SHAPES) {
      let n = 0;
      for (let y = 0.05; y < 3; y += 0.1) for (let x = 0.05; x < 3; x += 0.1) if (shape(x, y)) n++;
      expect(n / 900).toBeGreaterThanOrEqual(0.5);
      expect(n / 900).toBeLessThanOrEqual(0.8);
    }
    const m = arena();
    for (let cx = 20; cx < 32; cx += 3) {
      const b = addBuilding(m, 0, 'net', cx, 30, true);
      expect(netShape(b)).toBe(variantOf(cx, 30, variantsOf('net')));
      expect([netCovers(b, cx - 0.1, 30.5), netCovers(b, cx + 3.1, 30.5)]).toEqual([false, false]);
    }
  });

  it('takes no building on top of it and stands on no trench', () => {
    const m = arena();
    addBuilding(m, 0, 'net', 29, 45, true);
    expect(canPlace(m, 0, 'mg', 30, 46)).toBe(false);
    expect(canPlace(m, 0, 'net', 30, 45)).toBe(false);
    addBuilding(m, 0, 'trench', 36, 46, true);
    expect(canPlace(m, 0, 'net', 35, 45)).toBe(false);
    expect(canPlace(m, 0, 'net', 40, 50)).toBe(true);
  });
});
