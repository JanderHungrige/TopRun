import { describe, expect, it } from 'vitest';
import type { CellRect, MatchMap } from '../../src/data/rts/match-map';
import { MAPS, MAP_IDS } from '../../src/data/rts/maps';
import { bridgeEnds } from '../../src/game/rts/bridges';
import { makeMatch } from '../../src/game/rts/match';
import { blockGround, buildable, kindAt, terrainOf } from '../../src/game/rts/terrain';

// Every map's height terrain is sound (doc 187): homes, patches and vents on flat open ground, ramps on plateau edges,
// fords in rivers, bridges across a canyon or river with open ground at both ends, the same for both sides on a turned
// map, and every patch and both bases still reachable on foot with every bridge down.

const cellsOf = ([x0, y0, x1, y1]: CellRect): [number, number][] => {
  const out: [number, number][] = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.push([x, y]);
  return out;
};
const inAny = (rs: readonly CellRect[], x: number, y: number): boolean => rs.some((r) => cellsOf(r).some(([a, b]) => a === x && b === y));

/** The open cells reachable on foot (four ways) from the cells round side 0's main, with every bridge down. */
function reach(map: MatchMap): Uint8Array {
  const m = makeMatch(map, 1, { fog: false });
  for (const b of m.ground.bridges) b.up = false;
  blockGround(m.ground, m.grid.blocked, m.cells);
  const n = m.cells;
  const seen = new Uint8Array(n * n);
  const { cx, cy } = map.starts[0];
  const todo: number[] = [];
  for (const [x, y] of cellsOf([cx - 1, cy - 1, cx + 3, cy + 3])) if (!m.grid.blocked[y * n + x]) todo.push(y * n + x);
  for (const i of todo) seen[i] = 1;
  while (todo.length) {
    const i = todo.pop() ?? 0;
    const [x, y] = [i % n, Math.floor(i / n)];
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) {
      const j = ny * n + nx;
      if (nx < 0 || ny < 0 || nx >= n || ny >= n || seen[j] || m.grid.blocked[j]) continue;
      seen[j] = 1;
      todo.push(j);
    }
  }
  return seen;
}

const nextTo = (seen: Uint8Array, n: number, cx: number, cy: number, size: number): boolean =>
  cellsOf([cx - 1, cy - 1, cx + size, cy + size]).some(([x, y]) => x >= 0 && y >= 0 && x < n && y < n && seen[y * n + x] === 1);

describe('Height maps (doc 187)', () => {
  it('every map has height terrain', () => {
    for (const id of MAP_IDS) expect(MAPS[id].terrain, id).toBeDefined();
  });

  for (const id of MAP_IDS) {
    const map = MAPS[id];
    const g = terrainOf(map);
    const n = map.cells;
    it(`${id}: homes, patches, vents and heaps lie on flat open ground`, () => {
      for (const s of [0, 1] as const) expect(buildable(g, n, map.starts[s].cx, map.starts[s].cy, 3), `${id} start ${s}`).toBe(true);
      for (const p of map.patches) expect(kindAt(g, n, p.cx, p.cy), `${id} patch ${p.cx},${p.cy}`).toBe('open');
      for (const v of map.vents) expect(buildable(g, n, v.cx, v.cy, 2), `${id} vent ${v.cx},${v.cy}`).toBe(true);
      for (const h of map.heaps ?? []) expect(kindAt(g, n, h.x, h.y), `${id} heap ${h.x},${h.y}`).toBe('open');
    });

    it(`${id}: ramps sit on plateau edges, fords in rivers, bridges across with open ends`, () => {
      const t = map.terrain;
      for (const r of t?.ramps ?? []) {
        for (const [x, y] of cellsOf(r)) {
          expect(kindAt(g, n, x, y), `${id} ramp ${x},${y}`).toBe('ramp');
          const lv = g.level[y * n + x] ?? 0;
          const low = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].some(([a = 0, b = 0]) => (g.level[b * n + a] ?? lv) < lv);
          expect(low, `${id} ramp ${x},${y} has no low side`).toBe(true);
        }
      }
      for (const f of t?.fords ?? []) for (const [x, y] of cellsOf(f)) expect(inAny(t?.rivers ?? [], x, y), `${id} ford ${x},${y}`).toBe(true);
      for (const b of t?.bridges ?? []) {
        for (const [x, y] of cellsOf(b.rect)) {
          expect(inAny([...(t?.canyons ?? []), ...(t?.rivers ?? [])], x, y), `${id} bridge ${x},${y}`).toBe(true);
        }
        for (const [x, y] of bridgeEnds(b)) expect(kindAt(g, n, x, y), `${id} bridge end ${x},${y}`).toBe('open');
      }
    });

    it(`${id}: both bases and every patch are reachable on foot with every bridge down`, () => {
      const seen = reach(map);
      const s1 = map.starts[1];
      expect(nextTo(seen, n, s1.cx, s1.cy, 3), `${id}: side 1's main cut off`).toBe(true);
      for (const p of map.patches) expect(nextTo(seen, n, p.cx, p.cy, 1), `${id}: patch ${p.cx},${p.cy} cut off`).toBe(true);
      for (const v of map.vents) expect(nextTo(seen, n, v.cx, v.cy, 2), `${id}: vent ${v.cx},${v.cy} cut off`).toBe(true);
    });
  }

  for (const id of ['dunes', 'saltpan', 'mesas'] as const) {
    it(`${id}: the ground is the same for both sides, turned about the middle`, () => {
      const g = terrainOf(MAPS[id]);
      const n = MAPS[id].cells;
      for (let i = 0; i < n * n; i++) {
        expect(g.kind[i], `${id} cell ${i % n},${Math.floor(i / n)}`).toBe(g.kind[n * n - 1 - i]);
        expect(g.level[i]).toBe(g.level[n * n - 1 - i]);
      }
    });
  }
});
