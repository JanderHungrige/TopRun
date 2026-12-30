import { describe, expect, it } from 'vitest';
import { MAPS, MAP_IDS } from '../../src/data/rts/maps';
import { RIM, RIMS } from '../../src/data/rts/rims';
import { inMap, outAt, rimIndex, rimOf } from '../../src/game/rts/rim';
import { beyondOf, LOW_SOUTH } from '../../src/game/rts/rim-growth';
import { addUnit, makeMatch } from '../../src/game/rts/match';
import { issue } from '../../src/game/rts/match-orders';
import { KIND, terrainOf } from '../../src/game/rts/terrain';
import { GREEN_TREES } from '../../src/data/rts/plants';
import { rimDark } from '../../src/render/rts/fog-layer';

// The land beyond the map's edge (doc 254): it carries on what the map has, ends each side its own way, and is looks only.

const TALL_PROPS = ['form_3x2', 'form_2x3', 'form_2x2', 'form_3x1', 'form_2x1'];
const rims = MAP_IDS.map((id) => {
  const g = terrainOf(MAPS[id]);
  return { id, map: MAPS[id], n: MAPS[id].cells, g, r: rimOf(MAPS[id], g, RIMS[id]) };
});

describe('RTS map rims (doc 254)', () => {
  it('keeps the map itself as it is inside the padded grid', () => {
    for (const { id, n, g, r } of rims) {
      expect(r.size, id).toBe(n + 2 * RIM);
      for (let i = 0; i < n * n; i++) {
        const j = rimIndex(n, i % n, Math.floor(i / n));
        if (r.level[j] !== g.level[i] || r.kind[j] !== g.kind[i]) throw new Error(`${id}: cell ${i} changed`);
      }
    }
  });

  it('carries on a plateau, a river and a canyon in its first cells, so nothing stops at the edge', () => {
    for (const { id, n, g, r } of rims) {
      for (let k = 0; k < n; k++) {
        for (const [x, y, ox, oy] of [[k, 0, k, -1], [k, n - 1, k, n], [0, k, -1, k], [n - 1, k, n, k]] as const) {
          const [i, j] = [y * n + x, rimIndex(n, ox, oy)];
          expect(r.level[j], `${id} ${ox},${oy}`).toBe(g.level[i]);
          const water = g.kind[i] === KIND.river || g.kind[i] === KIND.canyon;
          if (water) expect(r.kind[j], `${id} ${ox},${oy}`).toBe(g.kind[i]);
        }
      }
    }
  });

  it('closes every side: a wall, a gorge, water or deep forest all along it, a bank beside running water aside', () => {
    for (const { id, n, r } of rims) {
      const shut = (x: number, y: number): boolean => {
        const j = rimIndex(n, x, y);
        return r.kind[j] !== KIND.open || r.wood[j] === 1 || (r.level[j] ?? 0) === 2;
      };
      const near = (k: number, at: (k: number) => boolean): boolean => at(k) || at(Math.max(0, k - 1)) || at(Math.min(n - 1, k + 1));
      const out = Array.from({ length: RIM }, (_, d) => d + 1);
      for (let k = 0; k < n; k++) {
        expect(near(k, (v) => out.some((d) => shut(v, -d))), `${id} north ${k}`).toBe(true);
        expect(near(k, (v) => out.some((d) => shut(v, n - 1 + d))), `${id} south ${k}`).toBe(true);
        expect(near(k, (v) => out.some((d) => shut(-d, v))), `${id} west ${k}`).toBe(true);
        expect(near(k, (v) => out.some((d) => shut(n - 1 + d, v))), `${id} east ${k}`).toBe(true);
      }
    }
  });

  it('gives a corner to the side it is farther out from', () => {
    const sides = { n: 'mountain', e: 'canyon', s: 'drop', w: 'river' } as const;
    expect(outAt(20, sides, 5, 5)).toBeNull();
    expect(outAt(20, sides, -2, -5)).toMatchObject({ side: 'mountain', far: 4.5 });
    expect(outAt(20, sides, -5, -2)).toMatchObject({ side: 'river', far: 4.5 });
    expect(outAt(20, sides, 21, 25)).toMatchObject({ side: 'drop', south: true });
  });

  it('grows nothing on the map, nothing in water or on a wall, and nothing tall close to the south edge', () => {
    for (const { id, map, n, r } of rims) {
      const things = beyondOf(map, r);
      expect(things.length, id).toBeGreaterThan(30);
      for (const t of things) {
        const [x, y] = [Math.floor(t.x), Math.floor(t.y)];
        expect(inMap(n, x, y), `${id} ${t.frame}`).toBe(false);
        expect(r.kind[rimIndex(n, x, y)], `${id} ${t.frame} at ${x},${y}`).toBe(KIND.open);
        const tall = t.sheet === 'trees' || GREEN_TREES.includes(t.frame) || TALL_PROPS.some((p) => t.frame.startsWith(p));
        if (tall && t.x > 0 && t.x < n && t.y > n) expect(t.y - n, `${id} ${t.frame}`).toBeGreaterThan(LOW_SOUTH - 1);
      }
    }
  });

  it('is the same every time, and darkens outward from nothing at the edge', () => {
    const [one] = rims;
    if (!one) throw new Error('no maps');
    expect(beyondOf(one.map, one.r)).toEqual(beyondOf(one.map, rimOf(one.map, one.g, RIMS[one.id])));
    expect(rimDark(64, 30, -1)).toBe(0);
    expect(rimDark(64, 30, 30)).toBe(0);
    expect(rimDark(64, 30, -5)).toBeGreaterThan(rimDark(64, 30, -3));
    expect(rimDark(64, 30, -8)).toBeCloseTo(0.9);
  });

  it('brings an order aimed beyond the edge back onto the map', () => {
    const m = makeMatch(MAPS.dunes, 1);
    const u = addUnit(m, 0, 'gunship', 10, 40);
    expect(issue(m, 0, { type: 'move', ids: [u.id], x: -6, y: m.cells + 5 })).toBeNull();
    if (u.order.type !== 'move') throw new Error('it does not go');
    expect(m.groups.get(u.order.group)).toMatchObject({ x: 0.5, y: m.cells - 0.5 });
  });
});
