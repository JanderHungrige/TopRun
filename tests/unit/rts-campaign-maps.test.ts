import { describe, expect, it } from 'vitest';
import { MAPS } from '../../src/data/rts/maps';
import type { MatchMap } from '../../src/data/rts/match-map';
import { flowField } from '../../src/game/rts/flow';
import { makeMatch } from '../../src/game/rts/match';
import { kindAt, terrainOf } from '../../src/game/rts/terrain';
import { saltPatches } from '../../src/render/rts/salt-layer';

// World 1's own maps (doc 174): free starts, nothing on rock, everything reachable, the pass's two gaps.

const { flats: FLATS_MAP, landing: LANDING_MAP, pass: PASS_MAP, vents: VENTS_MAP } = MAPS;
const CAMPAIGN: readonly MatchMap[] = [LANDING_MAP, PASS_MAP, VENTS_MAP, FLATS_MAP];

function rockAt(map: MatchMap, x: number, y: number): boolean {
  return map.rocks.some(([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1);
}

const square = (cx: number, cy: number, n: number): [number, number][] =>
  Array.from({ length: n * n }, (_, i) => [cx + (i % n), cy + Math.floor(i / n)]);

describe('campaign maps (doc 174)', () => {
  it('have their sizes and families, the glass desert salty', () => {
    expect(CAMPAIGN.map((m) => [m.id, m.cells, m.family])).toEqual([
      ['landing', 48, 'warpack'], ['pass', 64, 'warpack'], ['vents', 64, 'warpack'], ['flats', 64, 'steward'],
    ]);
    expect(LANDING_MAP.minerals).toBe(300);
    expect(saltPatches('flats', 64).length).toBeGreaterThan(0);
    expect(saltPatches('pass', 64)).toEqual([]);
  });

  it.each(CAMPAIGN.map((m) => [m.id, m] as const))('%s: starts free, nothing on rock, under a main or doubled', (_, map) => {
    const mains = [map.starts[0], map.starts[1]].flatMap((s) => square(s.cx, s.cy, 3));
    const inside = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < map.cells && y < map.cells;
    for (const [x, y] of mains) expect(inside(x, y) && !rockAt(map, x, y), `main cell ${x},${y}`).toBe(true);
    const under = (x: number, y: number): boolean => mains.some(([a, b]) => a === x && b === y);
    const taken = new Set<string>();
    const put = (x: number, y: number, what: string): void => {
      expect(inside(x, y) && !rockAt(map, x, y) && !under(x, y), `${what} ${x},${y}`).toBe(true);
      expect(taken.has(`${x},${y}`), `${what} ${x},${y} doubled`).toBe(false);
      taken.add(`${x},${y}`);
    };
    for (const p of map.patches) put(p.cx, p.cy, 'patch');
    for (const v of map.vents) for (const [x, y] of square(v.cx, v.cy, 2)) put(x, y, 'vent');
    for (const h of map.heaps ?? []) put(Math.floor(h.x), Math.floor(h.y), 'heap');
  });

  it.each(CAMPAIGN.map((m) => [m.id, m] as const))('%s: both mains reach every patch, vent and each other', (_, map) => {
    const m = makeMatch(map, 1);
    const [hq, main] = [m.buildings[0]!, m.buildings[1]!];
    expect(hq.kind).toBe('hq');
    expect(main.kind).toBe(map.family === 'steward' ? 'beacon' : 'camp');
    for (const home of [hq, main]) {
      const f = flowField(m.grid, home.x, home.y + 2.5);
      const reached = (x: number, y: number): boolean =>
        [[0, -1], [0, 2], [-1, 0], [2, 0], [0, 1], [1, 0]].some(([dx, dy]) => (f.dist[(Math.floor(y) + dy!) * m.cells + Math.floor(x) + dx!] ?? -1) >= 0);
      for (const p of m.patches) expect(reached(p.x, p.y), `${map.id} patch ${p.x},${p.y}`).toBe(true);
      for (const v of m.vents) expect(reached(v.x, v.y), `${map.id} vent ${v.x},${v.y}`).toBe(true);
      const other = home === hq ? main : hq;
      expect(reached(other.x, other.y + 1)).toBe(true);
    }
  });

  it('the pass: the canyon runs from edge to edge but for its west gap and the bridge in the middle (docs 187, 240)', () => {
    const g = terrainOf(PASS_MAP);
    const ways: number[] = [];
    for (let x = 0; x < 64; x++) {
      const column = Array.from({ length: 20 }, (_, k) => kindAt(g, 64, x, 23 + k));
      if (!column.includes('canyon')) ways.push(x);
    }
    expect(ways.filter((x) => x > 20)).toEqual([30, 31, 32]);
    const gap = ways.filter((x) => x <= 20);
    expect(gap.length).toBeGreaterThanOrEqual(3);
    expect(gap.length).toBeLessThanOrEqual(6);
    expect((gap.at(-1) ?? 0) - (gap[0] ?? 0)).toBe(gap.length - 1);
    const n = PASS_MAP.starts;
    expect(n[1].cy).toBeLessThan(32);
    expect(n[0].cy).toBeGreaterThan(34);
  });
});
