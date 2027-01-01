import { describe, expect, it } from 'vitest';
import { MAPS } from '../../src/data/rts/maps';
import type { CellRect, MatchMap } from '../../src/data/rts/match-map';
import { LAST_LAMP_AT } from '../../src/data/rts/winter-maps';
import { flowField } from '../../src/game/rts/flow';
import { makeMatch, type Match } from '../../src/game/rts/match';
import { KIND, kindAt, terrainOf } from '../../src/game/rts/terrain';

// World 4's maps (doc 270): sizes, degrees and families; everything of a side is reached without touching the ice; the
// nests sleep away from the starts; the lake is the short way; the boiler house has its three ramps.

const { snowfall, firelight, boiler, thinice, hatchery, sunwell, laststove } = MAPS;
const WINTER: readonly MatchMap[] = [snowfall, firelight, boiler, thinice, hatchery, sunwell, laststove];
const each = WINTER.map((m) => [m.id, m] as const);

const cellsOf = ([x0, y0, x1, y1]: CellRect): [number, number][] => {
  const out: [number, number][] = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.push([x, y]);
  return out;
};
const startsOf = (m: MatchMap): { cx: number; cy: number }[] => [m.starts[0], m.starts[1], ...(m.ally ? [m.ally] : [])];

/** Ways from our start over the ground; `dry`: the lakes count as blocked. */
function ways(map: MatchMap, dry: boolean): { m: Match; to: (x: number, y: number, r: number) => number } {
  const m = makeMatch(map, 1);
  const hq = m.buildings.find((b) => b.kind === 'hq' && b.side === 0)!;
  if (dry) for (const i of m.cold?.lake ?? []) m.grid.blocked[i] = 1;
  const f = flowField(m.grid, hq.x, hq.y + 2.5);
  const to = (x: number, y: number, r: number): number => {
    let best = Infinity;
    for (const [a, b] of cellsOf([Math.floor(x) - r, Math.floor(y) - r, Math.floor(x) + r, Math.floor(y) + r])) {
      const d = a < 0 || b < 0 || a >= m.cells || b >= m.cells ? -1 : (f.dist[b * m.cells + a] ?? -1);
      if (d >= 0) best = Math.min(best, d);
    }
    return best;
  };
  return { m, to };
}

describe('Winter maps (doc 270)', () => {
  it('have their sizes, degrees, families, lakes and second starts', () => {
    expect(WINTER.map((m) => [m.id, m.cells, m.degrees, m.family, m.world, m.ally !== undefined])).toEqual([
      ['snowfall', 64, -12, 'warpack', 'winter', false], ['firelight', 80, -22, 'warpack', 'winter', true], ['boiler', 64, -18, 'swarm', 'winter', false],
      ['thinice', 80, -20, 'steward', 'winter', false], ['hatchery', 72, -25, 'swarm', 'winter', false], ['sunwell', 96, -8, 'steward', 'winter', true],
      ['laststove', 48, -24, 'warpack', 'winter', false],
    ]);
    for (const m of WINTER) expect(makeMatch(m, 1).cold!.lake.length > 60, m.id).toBe(m.id !== 'laststove');
  });

  it.each(each)('%s: nothing stands in anything else, no green and no ice on or beside a site', (_, map) => {
    const g = terrainOf(map);
    const n = map.cells;
    const taken = new Map<string, string>();
    const claim = (r: CellRect, what: string, site: boolean): void => {
      for (const [x, y] of cellsOf(r)) {
        expect(x >= 0 && y >= 0 && x < n && y < n, `${what} off the map`).toBe(true);
        expect(taken.get(`${x},${y}`), `${what} on ${taken.get(`${x},${y}`)} at ${x},${y}`).toBeUndefined();
        taken.set(`${x},${y}`, what);
        if (site) expect(kindAt(g, n, x, y), `${map.id}: ${what} at ${x},${y}`).toBe('open');
      }
      if (!site) return;
      for (const [x, y] of cellsOf([r[0] - 1, r[1] - 1, r[2] + 1, r[3] + 1])) {
        if (x >= 0 && y >= 0 && x < n && y < n) expect(g.brush[y * n + x], `${map.id}: green at ${x},${y} beside ${what}`).toBe(0);
      }
    };
    for (const r of map.rocks) claim(r, `rock ${r.join()}`, false);
    for (const s of startsOf(map)) claim([s.cx, s.cy, s.cx + 2, s.cy + 2], `start ${s.cx},${s.cy}`, true);
    for (const p of map.patches) claim([p.cx, p.cy, p.cx, p.cy], `patch ${p.cx},${p.cy}`, true);
    for (const v of map.vents) claim([v.cx, v.cy, v.cx + 1, v.cy + 1], `vent ${v.cx},${v.cy}`, true);
    for (const s of map.sleepers ?? []) claim([s.cx, s.cy, s.cx + 1, s.cy + 1], `nest ${s.cx},${s.cy}`, false);
  });

  it.each(each)('%s: every start, field and vent is reached without touching the ice', (_, map) => {
    const { m, to } = ways(map, true);
    for (const s of startsOf(map)) expect(to(s.cx + 1, s.cy + 1, 2), `start ${s.cx},${s.cy}`).toBeLessThan(Infinity);
    for (const p of m.patches) expect(to(p.x, p.y, 1), `patch ${p.cx},${p.cy}`).toBeLessThan(Infinity);
    for (const v of m.vents) expect(to(v.x, v.y, 2), `vent ${v.cx},${v.cy}`).toBeLessThan(Infinity);
    const over = ways(map, false); // a heap may lie on an island: the ice is worth a walk
    for (const h of map.heaps ?? []) expect(over.to(h.x, h.y, 1), `heap ${h.x},${h.y}`).toBeLessThan(Infinity);
  });

  it('let them sleep: sixteen nests on free ground, none within six cells of a start', () => {
    const g = terrainOf(hatchery);
    const nests = hatchery.sleepers ?? [];
    expect(nests).toHaveLength(16);
    for (const s of nests) {
      for (const [x, y] of cellsOf([s.cx, s.cy, s.cx + 1, s.cy + 1])) expect(kindAt(g, 72, x, y), `nest ${s.cx},${s.cy}`).toBe('open');
      for (const h of startsOf(hatchery)) expect(Math.hypot(s.cx - h.cx, s.cy - h.cy), `nest ${s.cx},${s.cy}`).toBeGreaterThan(8);
    }
    for (const map of WINTER) if (map !== hatchery) expect(map.sleepers ?? []).toHaveLength(0);
  });

  it('thin ice: on foot over the lake is at least a quarter shorter than round it', () => {
    const s = thinice.starts[1];
    const [wet, dry] = [ways(thinice, false).to(s.cx + 1, s.cy + 1, 2), ways(thinice, true).to(s.cx + 1, s.cy + 1, 2)];
    expect(dry).toBeLessThan(Infinity);
    expect(wet / dry).toBeLessThan(0.75);
  });

  it('first snow: the pond is the short way', () => {
    const s = snowfall.starts[1];
    expect(ways(snowfall, false).to(s.cx + 1, s.cy + 1, 2)).toBeLessThan(ways(snowfall, true).to(s.cx + 1, s.cy + 1, 2));
  });

  it('the boiler house: three ramps, the fuel outside the walls', () => {
    const g = terrainOf(boiler);
    expect(boiler.terrain!.ramps).toHaveLength(3);
    for (const v of boiler.vents) expect(g.level[v.cy * 64 + v.cx], `vent ${v.cx},${v.cy}`).toBe(0);
    expect(boiler.patches.filter((p) => g.level[p.cy * 64 + p.cx] === 1)).toHaveLength(8);
  });

  it('from fire to fire: the cut-off post has room at the road\'s far end', () => {
    const [x, y] = LAST_LAMP_AT;
    const g = terrainOf(firelight);
    for (const [a, b] of cellsOf([x, y, x + 2, y + 2])) expect(g.kind[b * 80 + a], `${a},${b}`).toBe(KIND.open);
    expect(ways(firelight, true).to(x + 1, y + 1, 1)).toBeLessThan(Infinity);
  });

  it('the last stove has nothing to mine', () => {
    expect([laststove.patches.length, laststove.vents.length, laststove.minerals]).toEqual([0, 0, 0]);
  });
});
