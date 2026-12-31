import { describe, expect, it } from 'vitest';
import { MAPS } from '../../src/data/rts/maps';
import type { CellRect, MatchMap } from '../../src/data/rts/match-map';
import { BANK } from '../../src/data/rts/steppe-maps-2';
import { LONGGRASS_LANES } from '../../src/data/rts/steppe-maps';
import { flowField } from '../../src/game/rts/flow';
import { makeMatch } from '../../src/game/rts/match';
import { kindAt, terrainOf } from '../../src/game/rts/terrain';

// World 3's maps (doc 263): sizes, families, second starts; tall grass on a fifth of the open ground and never on or
// beside a site; every start reaches every other and every field on foot; the sea of grass, the bank and the gully.

const { longgrass, cutoff, granary, deadline, cause, horizon } = MAPS;
const STEPPE: readonly MatchMap[] = [longgrass, cutoff, granary, deadline, cause, horizon];
const each = STEPPE.map((m) => [m.id, m] as const);

const cellsOf = ([x0, y0, x1, y1]: CellRect): [number, number][] => {
  const out: [number, number][] = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.push([x, y]);
  return out;
};
const startsOf = (m: MatchMap): { cx: number; cy: number }[] => [m.starts[0], m.starts[1], ...(m.ally ? [m.ally] : [])];

describe('Steppe maps (doc 263)', () => {
  it('have their sizes, families, world and second starts', () => {
    expect(STEPPE.map((m) => [m.id, m.cells, m.family, m.world, m.ally !== undefined])).toEqual([
      ['longgrass', 64, 'warpack', 'steppe', false], ['cutoff', 80, 'warpack', 'steppe', true], ['granary', 64, 'steward', 'steppe', false],
      ['deadline', 80, 'steward', 'steppe', false], ['cause', 64, 'warpack', 'steppe', true], ['horizon', 96, 'warpack', 'steppe', true],
    ]);
  });

  it.each(each)('%s: grass on a fifth of the open ground, none on or beside a site', (_, map) => {
    const g = terrainOf(map);
    const n = map.cells;
    let [open, green] = [0, 0];
    for (let i = 0; i < n * n; i++) {
      if (kindAt(g, n, i % n, Math.floor(i / n)) === 'open') open++;
      if (g.brush[i] === 1) green++;
    }
    expect(green / open, map.id).toBeGreaterThanOrEqual(0.2);
    const bare = (x: number, y: number, size: number, what: string): void => {
      for (const [a, b] of cellsOf([x - 1, y - 1, x + size, y + size])) {
        if (a >= 0 && b >= 0 && a < n && b < n) expect(g.brush[b * n + a], `${map.id}: grass at ${a},${b} beside ${what}`).toBe(0);
      }
    };
    for (const s of startsOf(map)) bare(s.cx, s.cy, 3, `start ${s.cx},${s.cy}`);
    for (const p of map.patches) bare(p.cx, p.cy, 1, `patch ${p.cx},${p.cy}`);
    for (const v of map.vents) bare(v.cx, v.cy, 2, `vent ${v.cx},${v.cy}`);
    for (const h of map.heaps ?? []) bare(Math.floor(h.x), Math.floor(h.y), 1, `heap ${h.x},${h.y}`);
  });

  it.each(each)('%s: nothing stands in anything else, all of it on the map and on open ground', (_, map) => {
    const g = terrainOf(map);
    const n = map.cells;
    const taken = new Map<string, string>();
    const claim = (r: CellRect, what: string, ground: boolean): void => {
      for (const [x, y] of cellsOf(r)) {
        expect(x >= 0 && y >= 0 && x < n && y < n, `${what} off the map`).toBe(true);
        expect(taken.get(`${x},${y}`), `${what} on ${taken.get(`${x},${y}`)} at ${x},${y}`).toBeUndefined();
        taken.set(`${x},${y}`, what);
        if (ground) expect(kindAt(g, n, x, y), `${map.id}: ${what} at ${x},${y}`).toBe('open');
      }
    };
    for (const r of map.rocks) claim(r, `rock ${r.join()}`, false);
    for (const s of startsOf(map)) claim([s.cx, s.cy, s.cx + 2, s.cy + 2], `start ${s.cx},${s.cy}`, true);
    for (const p of map.patches) claim([p.cx, p.cy, p.cx, p.cy], `patch ${p.cx},${p.cy}`, true);
    for (const v of map.vents) claim([v.cx, v.cy, v.cx + 1, v.cy + 1], `vent ${v.cx},${v.cy}`, true);
  });

  it.each(each)('%s: from our start every other start, field, vent and heap is reached on foot', (_, map) => {
    const m = makeMatch(map, 1);
    const hq = m.buildings[0]!;
    const f = flowField(m.grid, hq.x, hq.y + 2.5);
    const reached = (x: number, y: number, r: number): boolean => {
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if ((f.dist[(Math.floor(y) + dy) * m.cells + Math.floor(x) + dx] ?? -1) >= 0) return true;
      return false;
    };
    for (const s of startsOf(map)) expect(reached(s.cx + 1, s.cy + 1, 2), `start ${s.cx},${s.cy}`).toBe(true);
    for (const p of m.patches) expect(reached(p.x, p.y, 1), `patch ${p.cx},${p.cy}`).toBe(true);
    for (const v of m.vents) expect(reached(v.x, v.y, 2), `vent ${v.cx},${v.cy}`).toBe(true);
    for (const h of map.heaps ?? []) expect(reached(h.x, h.y, 1), `heap ${h.x},${h.y}`).toBe(true);
  });

  it('long grass: a sea of grass from edge to edge, only the three lanes are open', () => {
    const g = terrainOf(longgrass);
    for (const y of [26, 38]) { // the edges wander (doc 240), the three lanes stay three
      const row = Array.from({ length: 64 }, (_, x) => g.brush[y * 64 + x] === 1);
      expect(row.filter((green, x) => !green && row[x - 1] !== false).length, `row ${y}`).toBe(LONGGRASS_LANES.length);
      expect(row.filter(Boolean).length, `row ${y}`).toBeGreaterThan(38);
    }
  });

  it('the dead line: a bank from edge to edge with two ways under it and the line on top', () => {
    const g = terrainOf(deadline);
    const high = (y: number): boolean => Array.from({ length: 12 }, (_, k) => g.level[y * 80 + 34 + k] ?? 0).some((l) => l > 0);
    const gaps = Array.from({ length: 80 }, (_, y) => y).filter((y) => !high(y));
    expect(gaps).toEqual([19, 20, 21, 22, 53, 54, 55, 56]);
    const line = (deadline.terrain?.rail ?? []).flatMap(cellsOf);
    expect(line.every(([x, y]) => (g.level[y * 80 + x] ?? 0) === 1), 'the line runs on the bank').toBe(true);
    expect(BANK).toHaveLength(3);
    expect(deadline.terrain?.rail?.length).toBe(3);
  });

  it('cut off: a gully with two bridges lies before the outpost, open in the west, a ford in the east', () => {
    const g = terrainOf(cutoff);
    const wayDown = (x: number): string => {
      const kinds = Array.from({ length: 14 }, (_, k) => kindAt(g, 80, x, 33 + k));
      return kinds.includes('bridge') ? 'bridge' : kinds.includes('ford') ? 'ford' : kinds.some((k) => k === 'canyon' || k === 'river') ? 'shut' : 'open';
    };
    const ways = Array.from({ length: 80 }, (_, x) => wayDown(x)).filter((w, x, all) => w !== all[x - 1]);
    expect(ways).toEqual(['open', 'shut', 'bridge', 'shut', 'bridge', 'shut', 'ford', 'shut']);
  });
});
