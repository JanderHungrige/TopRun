import { describe, expect, it } from 'vitest';
import { BLOW_WORK, bridgeNear, FUSE, MEND_COST, MEND_WORK } from '../../src/game/rts/bridges';
import { flowField, isOpen } from '../../src/game/rts/flow';
import { addUnit } from '../../src/game/rts/match';
import { issue } from '../../src/game/rts/match-orders';
import { bridgeSpecs } from '../../src/scenes/rts/match-panel-squad';
import { hill, run } from './rts-terrain-kit';

// Bridges (doc 185): pioneers blow a bridge (4 s to set, 3 s fuse) and what stands on it falls; they rebuild it for
// 150 minerals in 20 s of work.

describe('Bridges (doc 185)', () => {
  it('pioneers blow a bridge: its cells close, a squad on it falls, a flier over it does not', () => {
    const m = hill(false);
    const team = addUnit(m, 0, 'engineer', 17.5, 13.5);
    const squad = addUnit(m, 0, 'rifleman', 21.5, 13.5);
    const gun = addUnit(m, 0, 'gunship', 22.5, 13.5);
    squad.order = gun.order = { type: 'stop' };
    const before = flowField(m.grid, 26.5, 13.5).dist[13 * 32 + 17] ?? -1;
    expect(issue(m, 0, { type: 'bridge', ids: [team.id], bridge: 0 })).toBeNull();
    run(m, BLOW_WORK + 1);
    expect(m.ground.bridges[0]?.fuse).toBeGreaterThan(0);
    expect(m.ground.bridges[0]?.up).toBe(true);
    expect(team.order.type).toBe('idle');
    run(m, FUSE);
    expect(m.ground.bridges[0]?.up).toBe(false);
    expect(isOpen(m.grid, 21, 13)).toBe(false);
    expect(squad.hp).toBeLessThanOrEqual(0);
    expect(gun.hp).toBeGreaterThan(0);
    const after = flowField(m.grid, 26.5, 13.5).dist[13 * 32 + 17] ?? -1;
    expect(after).toBeGreaterThan(before + 100);
  });

  it('rebuilding pays 150 at the start and takes 20 s; two teams take about half', () => {
    const time = (teams: number): number => {
      const m = hill(false);
      Object.assign(m.ground.bridges[0] ?? {}, { up: false });
      for (let y = 12; y <= 14; y++) for (let x = 20; x <= 23; x++) m.grid.blocked[y * 32 + x] = 1;
      const ids = Array.from({ length: teams }, (_, i) => addUnit(m, 0, 'engineer', 19, 12.6 + i * 0.6).id);
      const minerals = m.minerals[0];
      expect(issue(m, 0, { type: 'bridge', ids, bridge: 0 })).toBeNull();
      run(m, 1.5);
      expect(m.minerals[0]).toBe(minerals - MEND_COST);
      let t = 1.5;
      while (!m.ground.bridges[0]?.up && t < 40) {
        run(m, 0.25);
        t += 0.25;
      }
      expect(isOpen(m.grid, 21, 13)).toBe(true);
      return t;
    };
    const one = time(1);
    expect(one).toBeGreaterThan(MEND_WORK);
    expect(one).toBeLessThan(MEND_WORK + 3);
    expect(time(2)).toBeLessThan(MEND_WORK / 2 + 3);
  });

  it('rebuilding is refused without the minerals, and only pioneers take the order', () => {
    const m = hill(false);
    Object.assign(m.ground.bridges[0] ?? {}, { up: false });
    const team = addUnit(m, 0, 'engineer', 19, 13);
    const squad = addUnit(m, 0, 'rifleman', 19, 14);
    m.minerals[0] = 100;
    expect(issue(m, 0, { type: 'bridge', ids: [team.id], bridge: 0 })).toBe('cost');
    m.minerals[0] = 1000;
    expect(issue(m, 0, { type: 'bridge', ids: [squad.id], bridge: 0 })).toBe('kind');
  });

  it('offers pioneers, and only them, a Bridge button; a tap finds the bridge it is on', () => {
    const m = hill(false);
    const team = addUnit(m, 0, 'engineer', 17.5, 13.5);
    const squad = addUnit(m, 0, 'rifleman', 21.5, 13.5);
    expect(bridgeSpecs(m, [team, squad], { type: 'normal' }).map((b) => b.id)).toEqual(['bridge']);
    expect(bridgeSpecs(m, [team], { type: 'bridge' })[0]?.primary).toBe(true);
    expect(bridgeSpecs(m, [squad], { type: 'normal' })).toEqual([]);
    expect(bridgeNear(m, 21.5, 13.5)).toBe(0);
    expect(bridgeNear(m, 2, 2)).toBe(-1);
  });
});
