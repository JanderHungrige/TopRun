import { describe, expect, it } from 'vitest';
import type { MatchMap } from '../../src/data/rts/match-map';
import { MAPS, MAP_IDS } from '../../src/data/rts/maps';
import { MISSIONS } from '../../src/data/rts/missions';
import { BUILDINGS } from '../../src/data/rts/match-kinds';
import { buildable, kindAt, terrainOf } from '../../src/game/rts/terrain';
import type { GroundKind } from '../../src/game/rts/terrain-types';
import { fixedThings, sources } from '../../src/game/rts/wild-ground';

// Wandering outlines (doc 240): nothing moves near a fixed thing, a turned map stays turned, no ruled cliffs, nothing
// that ran from edge to edge tears open, and what a mission sets down still stands on open ground.

const straight = (map: MatchMap): MatchMap => {
  const { wild: _, ...terrain } = map.terrain!;
  return { ...map, terrain };
};

/** The longest run of cells of a kind in one row or column with a cell of another kind all along one side. */
function longestEdge(map: MatchMap, kind: GroundKind, off: (x: number, y: number) => boolean): number {
  const g = terrainOf(map);
  const n = map.cells;
  let most = 0;
  for (const along of ['x', 'y'] as const) {
    for (const side of [-1, 1]) {
      for (let a = 1; a < n - 1; a++) {
        let run = 0;
        for (let b = 0; b < n; b++) {
          const [x, y] = along === 'x' ? [b, a] : [a, b];
          const [ox, oy] = along === 'x' ? [b, a + side] : [a + side, b];
          run = kindAt(g, n, x, y) === kind && kindAt(g, n, ox, oy) !== kind && off(x, y) ? run + 1 : 0;
          most = Math.max(most, run);
        }
      }
    }
  }
  return most;
}

describe('Wild ground (doc 240)', () => {
  it('every map wanders, the same way every time', () => {
    for (const id of MAP_IDS) {
      const map = MAPS[id];
      expect(map.terrain?.wild, id).toBeGreaterThan(0);
      const [a, b, plain] = [terrainOf(map), terrainOf(map), terrainOf(straight(map))];
      expect(a.kind).toEqual(b.kind);
      expect(a.brush).toEqual(b.brush);
      const moved = a.kind.reduce((k, v, i) => k + (v !== plain.kind[i] || a.brush[i] !== plain.brush[i] ? 1 : 0), 0);
      expect(moved, id).toBeGreaterThan(id === 'landing' ? 10 : 40); // the landing zone has one small mesa, held by its ramps
    }
  });

  it('nothing moves on or right beside a fixed thing', () => {
    for (const id of MAP_IDS) {
      const map = MAPS[id];
      const n = map.cells;
      const src = sources(map, map.terrain?.wild ?? 0);
      for (const { rect: [x0, y0, x1, y1] } of fixedThings(map)) {
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) expect(src[y * n + x], `${id} ${x},${y}`).toEqual({ x: x + 0.5, y: y + 0.5, wild: 0 });
      }
    }
  });

  it('a turned map stays turned, the green too', () => {
    for (const id of ['dunes', 'saltpan', 'mesas'] as const) {
      const g = terrainOf(MAPS[id]);
      for (let i = 0; i < g.kind.length; i++) expect(g.kind[i], `${id} ${i}`).toBe(g.kind[g.kind.length - 1 - i]);
    }
  });

  it('away from ramps and bridges no cliff or canyon runs ruled for long', () => {
    for (const id of MAP_IDS) {
      const map = MAPS[id];
      const src = sources(map, map.terrain?.wild ?? 0);
      const free = (x: number, y: number): boolean => (src[y * map.cells + x]?.wild ?? 0) > 0.6;
      for (const kind of ['cliff', 'canyon', 'river'] as const) expect(longestEdge(map, kind, free), `${id} ${kind}`).toBeLessThanOrEqual(12);
    }
  });

  it('what the missions set down stands on open ground', () => {
    for (const m of Object.values(MISSIONS)) {
      const map = MAPS[m.map];
      const g = terrainOf(map);
      for (const b of m.start.buildings ?? []) expect(buildable(g, map.cells, b.cx, b.cy, BUILDINGS[b.kind].size), `${m.id} ${b.kind} ${b.cx},${b.cy}`).toBe(true);
      for (const u of m.start.units ?? []) expect(['open', 'ramp', 'ford', 'bridge'], `${m.id} ${u.kind}`).toContain(kindAt(g, map.cells, u.x, u.y));
    }
  });
});
