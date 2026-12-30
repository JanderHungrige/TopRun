import { describe, expect, it } from 'vitest';
import { CRITTERS, CRITTERS_MOST, LIVES_IN, type CritterKind } from '../../src/data/rts/critters';
import { MAPS } from '../../src/data/rts/maps';
import type { MapId } from '../../src/data/rts/match-map';
import { critterAlpha, newWildlife, stepWildlife, type Critter, type View, type Wildlife } from '../../src/game/rts/critters';
import { addUnit, makeMatch, type Match } from '../../src/game/rts/match';

// The land's small life (doc 244): never too many, out of everybody's way, birds up when it bangs — and the match knows
// nothing of it.

const open = (map: MapId): Match => {
  const m = makeMatch(MAPS[map], 7);
  m.fog = false;
  return m;
};
const all = (m: Match): View => ({ x0: 0, y0: 0, x1: m.cells, y1: m.cells });

function run(m: Match, w: Wildlife, v: View, seconds: number, each?: () => void): void {
  for (let t = 0; t < seconds; t += 0.05) {
    m.time += 0.05;
    m.tick += 1;
    stepWildlife(m, w, v, 0.05);
    each?.();
  }
}

const one = (kind: CritterKind, x: number, y: number): Critter => ({ kind, x, y, vx: 0, vy: 0, age: 1, left: 20, turn: 9, moving: false, own: 0.5 });

describe('land life (doc 244)', () => {
  it('fills the view at once and never beyond its limits', () => {
    for (const map of ['dunes', 'delta'] as const) {
      const m = open(map);
      const w = newWildlife(3);
      stepWildlife(m, w, all(m), 0.05);
      expect(w.list.length, map).toBeGreaterThan(6);
      const seen = new Set<CritterKind>();
      run(m, w, all(m), 60, () => {
        expect(w.list.length).toBeLessThanOrEqual(CRITTERS_MOST);
        for (const c of w.list) seen.add(c.kind);
        for (const k of seen) expect(w.list.filter((c) => c.kind === k).length, k).toBeLessThanOrEqual(CRITTERS[k].most);
      });
      for (const k of seen) expect(LIVES_IN[MAPS[map].world ?? 'desert']).toContain(k);
      expect(seen.size, map).toBeGreaterThanOrEqual(4);
    }
  });

  it('keeps walkers off blocked ground, and lets go of what the view has left behind', () => {
    const m = open('dunes');
    const w = newWildlife(5);
    run(m, w, all(m), 40, () => {
      for (const c of w.list) if (CRITTERS[c.kind].walks) expect(m.grid.blocked[Math.floor(c.y) * m.cells + Math.floor(c.x)], c.kind).toBe(0);
    });
    stepWildlife(m, w, { x0: 0, y0: 0, x1: 4, y1: 4 }, 0.05);
    expect(w.list.every((c) => c.x < 10 && c.y < 10)).toBe(true);
  });

  it('runs from a unit and is gone soon after', () => {
    const m = open('dunes');
    m.units = [];
    const u = addUnit(m, 0, 'rifleman', 30.5, 22.5);
    const w = { ...newWildlife(1), next: 99, list: [one('lizard', 31.2, 22.5)] };
    run(m, w, all(m), 0.5);
    const c = w.list[0];
    expect(c && Math.hypot(c.x - u.x, c.y - u.y)).toBeGreaterThan(1.2);
    run(m, w, all(m), 1.5);
    expect(w.list).toHaveLength(0);
  });

  it('sends the birds up at a blast by the green, once', () => {
    const m = open('canopy');
    m.units = [];
    const i = m.ground.brush.findIndex((b, k) => b === 1 && k % m.cells > 6 && k > m.cells * 6);
    const [x, y] = [(i % m.cells) + 0.5, Math.floor(i / m.cells) + 0.5];
    const w = { ...newWildlife(2), next: 999 };
    m.events = [{ type: 'mine', side: 0, x, y }];
    run(m, w, all(m), 0.05);
    const up = w.list.filter((c) => c.kind === 'bird').length;
    expect(up).toBeGreaterThan(1);
    expect(up).toBeLessThanOrEqual(CRITTERS_MOST);
    const blocks = w.up.size;
    m.events = [{ type: 'mine', side: 0, x, y }];
    run(m, w, all(m), 0.05);
    expect(w.up.size).toBeGreaterThanOrEqual(blocks);
    m.events = [];
    run(m, w, all(m), 6);
    expect(w.list).toHaveLength(0);
  });

  it('only reads the match, and fades in and out', () => {
    const m = open('delta');
    const roll = m.rng.next.bind(m.rng);
    let rolled = 0;
    m.rng.next = () => {
      rolled++;
      return roll();
    };
    const state = (): string => JSON.stringify([m.units, m.buildings, m.patches, m.wrecks, m.ground.brush]);
    const before = state();
    run(m, newWildlife(4), all(m), 10);
    expect([state() === before, rolled]).toEqual([true, 0]);
    expect(critterAlpha({ ...one('frog', 1, 1), age: 0.3 })).toBeCloseTo(0.5);
    expect(critterAlpha({ ...one('frog', 1, 1), left: 0 })).toBe(0);
  });
});
