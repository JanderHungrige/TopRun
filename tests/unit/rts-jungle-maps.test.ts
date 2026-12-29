import { describe, expect, it } from 'vitest';
import { CANOPY_MAP, DELTA_MAP, DELTA_RIVERS, FIREBREAK_MAP, FIREBREAK_RING, greenWith } from '../../src/data/rts/jungle-maps';
import { HEART_MAP, HOLLOW_MAP, STILTS_MAP } from '../../src/data/rts/jungle-maps-2';
import type { CellRect, MatchMap } from '../../src/data/rts/match-map';
import { kindAt, terrainOf } from '../../src/game/rts/terrain';

// World 2's maps (doc 225): their sizes, families and world; the green on open ground, at least a fifth of it, never on
// or beside a main building, a patch, a vent or a heap; the firebreak's ring, the delta's arms, the hollow's low hive.

const JUNGLE: readonly MatchMap[] = [CANOPY_MAP, FIREBREAK_MAP, DELTA_MAP, HOLLOW_MAP, STILTS_MAP, HEART_MAP];

const cellsOf = ([x0, y0, x1, y1]: CellRect): [number, number][] => {
  const out: [number, number][] = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.push([x, y]);
  return out;
};

describe('Jungle maps (doc 225)', () => {
  it('have their sizes, families and world', () => {
    expect(JUNGLE.map((m) => [m.id, m.cells, m.family, m.world])).toEqual([
      ['canopy', 48, 'swarm', 'jungle'], ['firebreak', 64, 'swarm', 'jungle'], ['delta', 64, 'swarm', 'jungle'],
      ['hollow', 64, 'swarm', 'jungle'], ['stilts', 64, 'warpack', 'jungle'], ['heart', 64, 'warpack', 'jungle'],
    ]);
    expect(STILTS_MAP.heaps?.length).toBe(4);
  });

  it.each(JUNGLE.map((m) => [m.id, m] as const))('%s: green on a fifth of the open ground, none on or beside a site', (_, map) => {
    const g = terrainOf(map);
    const n = map.cells;
    let open = 0;
    let green = 0;
    for (let i = 0; i < n * n; i++) {
      if (kindAt(g, n, i % n, Math.floor(i / n)) !== 'open') expect(g.brush[i], `green off the open ground at ${i}`).toBe(0);
      else open++;
      if (g.brush[i] === 1) green++;
    }
    expect(green / open).toBeGreaterThanOrEqual(0.2);
    const near = (x: number, y: number, size: number, what: string): void => {
      for (const [a, b] of cellsOf([x - 1, y - 1, x + size, y + size])) {
        if (a < 0 || b < 0 || a >= n || b >= n) continue;
        expect(g.brush[b * n + a], `${map.id}: green at ${a},${b} beside ${what}`).toBe(0);
      }
    };
    for (const s of [0, 1] as const) near(map.starts[s].cx, map.starts[s].cy, 3, `start ${s}`);
    for (const p of map.patches) near(p.cx, p.cy, 1, `patch ${p.cx},${p.cy}`);
    for (const v of map.vents) near(v.cx, v.cy, 2, `vent ${v.cx},${v.cy}`);
    for (const h of map.heaps ?? []) near(Math.floor(h.x), Math.floor(h.y), 1, `heap ${h.x},${h.y}`);
  });

  it('the firebreak: every way north from the base crosses the ring of green', () => {
    const g = terrainOf(FIREBREAK_MAP);
    const n = FIREBREAK_MAP.cells;
    // The ring's top runs unbroken across the clearing; its sides run to the map's south edge.
    for (let x = 10; x <= 54; x++) for (const y of [28, 33]) expect(g.brush[y * n + x], `${x},${y}`).toBe(1);
    for (const [x0, , x1] of FIREBREAK_RING.slice(0, 2)) for (let y = 28; y < n; y++) for (const x of [x0, x1]) expect(g.brush[y * n + x]).toBe(1);
  });

  it('the delta: three arms from edge to edge, so every way east crosses a river', () => {
    const g = terrainOf(DELTA_MAP);
    const n = DELTA_MAP.cells;
    for (const [x0, , x1] of DELTA_RIVERS) {
      for (let y = 0; y < n; y++) {
        const across = [...Array(x1 - x0 + 1).keys()].map((d) => kindAt(g, n, x0 + d, y));
        expect(across.every((k) => k === 'river' || k === 'ford' || k === 'bridge'), `${x0},${y}: ${across.join()}`).toBe(true);
      }
    }
  });

  it('the hollow: the hive lies lower than the commander\'s plateau', () => {
    const g = terrainOf(HOLLOW_MAP);
    const n = HOLLOW_MAP.cells;
    const at = (s: 0 | 1): number => g.level[HOLLOW_MAP.starts[s].cy * n + HOLLOW_MAP.starts[s].cx] ?? 0;
    expect(at(1)).toBeLessThan(at(0));
  });

  it('cuts clearings out of a rectangle of green, cell for cell', () => {
    const parts = greenWith([0, 0, 9, 9], [2, 2, 4, 4], [8, 0, 12, 1]);
    const set = new Set(parts.flatMap(cellsOf).map(([x, y]) => `${x},${y}`));
    expect(set.size).toBe(100 - 9 - 4);
    expect(parts.flatMap(cellsOf)).toHaveLength(set.size);
    expect(set.has('3,3')).toBe(false);
    expect(set.has('9,0')).toBe(false);
    expect(set.has('9,2')).toBe(true);
  });
});
