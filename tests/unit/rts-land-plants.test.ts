import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { WORLD_ART } from '../../src/data/rts/art';
import { MAP_IDS, MAPS } from '../../src/data/rts/maps';
import type { World } from '../../src/data/rts/match-map';
import { BUSHES, GREEN_TREES, LAND, SMALL, STUMPS } from '../../src/data/rts/plants';
import { GROVE_BESIDE, GROVE_TREES } from '../../src/data/rts/ruins';
import { GroundWear } from '../../src/game/rts/ground-wear';
import { newLand, plantAlpha, stepLand, WITHER } from '../../src/game/rts/land-life';
import { greenTrees, landPieces, smallGrowth } from '../../src/game/rts/land-plants';
import { addBuilding, addUnit, makeMatch } from '../../src/game/rts/match';
import { KIND, terrainOf } from '../../src/game/rts/terrain';
import { sitesOf } from '../../src/game/rts/wild-ground';
import { parseSheet } from '../../src/render/rts/sheet';

// What grows on the land and lies flat on it (docs 242, 243): the same every time, off every site, and it gives way.

const names = (id: string): string[] => parseSheet(JSON.parse(readFileSync(`src/assets/rts/${id}.json`, 'utf8'))).frames.map((f) => f.name ?? '');
const JUNGLE = MAP_IDS.filter((id) => MAPS[id].world === 'jungle');

describe('plant life (doc 242)', () => {
  it('has thirty jungle trees, and every one of them stands somewhere', () => {
    const all = names(WORLD_ART.jungle.trees ?? '');
    expect(new Set(all).size).toBeGreaterThanOrEqual(30);
    const used = new Set([...GREEN_TREES, ...GROVE_TREES, ...GROVE_BESIDE.filter((b) => b.sheet === 'trees').map((b) => b.frame)]);
    expect(all.filter((n) => !used.has(n))).toEqual([]);
  });

  it('has a picture for every bush, stump, plant and flat piece', () => {
    for (const world of ['desert', 'jungle', 'steppe'] as World[]) {
      const plants = names(WORLD_ART[world].plants);
      const land = names(WORLD_ART[world].land);
      expect(SMALL[world].map((k) => k.frame).filter((f) => !plants.includes(f))).toEqual([]);
      expect(LAND[world].map((k) => k.frame).filter((f) => !land.includes(f))).toEqual([]);
    }
    expect([...BUSHES, ...STUMPS].filter((f) => !names(WORLD_ART.jungle.plants).includes(f))).toEqual([]);
  });

  it('raises trees only out of deep green, apart from each other, in many kinds', () => {
    for (const id of JUNGLE) {
      const [map, g] = [MAPS[id], terrainOf(MAPS[id])];
      const n = map.cells;
      const trees = greenTrees(map, g);
      expect(trees.size, id).toBeGreaterThan(8);
      expect(new Set([...trees.values()].map((t) => t.frame)).size, id).toBeGreaterThan(6);
      for (const i of trees.keys()) {
        for (const d of [-n - 1, -n, -n + 1, -1, 0, 1, n - 1, n, n + 1]) expect(g.brush[i + d]).toBe(1);
        for (const j of trees.keys()) if (i !== j) expect(Math.max(Math.abs((i % n) - (j % n)), Math.abs(Math.floor(i / n) - Math.floor(j / n)))).toBeGreaterThan(2);
      }
      expect([...greenTrees(map, g)]).toEqual([...trees]);
    }
  });

  it('grows on open ground only, never on a site, and thicker in the jungle', () => {
    const share: Record<World, number[]> = { desert: [], jungle: [], steppe: [], winter: [] };
    for (const id of MAP_IDS) {
      const [map, g] = [MAPS[id], terrainOf(MAPS[id])];
      const site = sitesOf(map);
      const small = smallGrowth(map, g);
      for (const i of small.keys()) expect([g.kind[i], g.brush[i], site[i]], `${id} ${i}`).toEqual([KIND.open, 0, 0]);
      share[map.world ?? 'desert'].push(small.size / map.cells ** 2);
    }
    expect(Math.min(...share.desert)).toBeGreaterThan(0.02);
    expect(Math.max(...share.desert)).toBeLessThan(0.08);
    expect(Math.min(...share.jungle)).toBeGreaterThan(0.03);
    expect(Math.max(...share.jungle)).toBeLessThan(0.2);
  });
});

describe('dunes and patches (doc 243)', () => {
  it('lays flat pieces on open ground of one level, off every site and off each other', () => {
    for (const id of MAP_IDS) {
      const [map, g] = [MAPS[id], terrainOf(MAPS[id])];
      const [site, taken] = [sitesOf(map), new Set<number>()];
      const pieces = landPieces(map, g);
      expect(pieces.length, id).toBeGreaterThan(25);
      for (const p of pieces) {
        const k = LAND[map.world ?? 'desert'].find((q) => q.frame === p.frame);
        if (!k) throw new Error(p.frame);
        const levels = new Set<number>();
        for (let y = p.y - k.h / 2; y < p.y + k.h / 2; y++) {
          for (let x = p.x - k.w / 2; x < p.x + k.w / 2; x++) {
            const i = y * map.cells + x;
            expect([g.kind[i], site[i], taken.has(i)], `${id} ${p.frame}`).toEqual([KIND.open, 0, false]);
            taken.add(i);
            levels.add(g.level[i] ?? 0);
          }
        }
        expect(levels.size).toBe(1);
      }
    }
  });

  it('never lays the same remembered shape twice in one view (doc 266)', () => {
    for (const id of MAP_IDS.filter((m) => MAPS[m].world === 'steppe')) {
      const pieces = landPieces(MAPS[id], terrainOf(MAPS[id]));
      pieces.forEach((p, i) => {
        const apart = LAND.steppe.find((k) => k.frame === p.frame)?.apart ?? 0;
        const twin = pieces.slice(i + 1).find((q) => q.frame === p.frame && Math.hypot(q.x - p.x, q.y - p.y) < apart);
        expect(twin, `${id} ${p.frame}`).toBeUndefined();
      });
    }
  });
});

describe('the land gives way (doc 242)', () => {
  it('loses what is built over, trodden down or run over, and never touches the match', () => {
    const m = makeMatch(MAPS.dunes, 7);
    const l = newLand(m);
    const wear = new GroundWear(m.cells);
    m.time = 1;
    stepLand(m, l, wear);
    const free = [...l.small].filter(([i]) => !l.gone.has(i));
    const [a, b] = free.filter(([, p]) => !p.tall);
    const c = free.find(([, p]) => p.tall);
    if (!a || !b || !c) throw new Error('too few plants');
    addBuilding(m, 0, 'sandbags', a[0] % m.cells, Math.floor(a[0] / m.cells), true);
    for (let i = 0; i < 40; i++) wear.press(b[1].x, b[1].y, 1);
    addUnit(m, 0, 'tank', (c[0] % m.cells) + 0.5, Math.floor(c[0] / m.cells) + 0.5);
    m.time = 2;
    const before = JSON.stringify([m.units, m.buildings, m.ground.kind, m.ground.brush]);
    stepLand(m, l, wear);
    expect(JSON.stringify([m.units, m.buildings, m.ground.kind, m.ground.brush])).toBe(before);
    for (const [i] of [a, b, c]) {
      expect(plantAlpha(l, i, 2)).toBe(1);
      expect(plantAlpha(l, i, 2 + WITHER / 2)).toBeCloseTo(0.5);
      expect(plantAlpha(l, i, 3)).toBe(0);
    }
  });

  it('keeps an unseen enemy building to itself', () => {
    const m = makeMatch(MAPS.dunes, 7);
    const l = newLand(m);
    const [cell] = [...l.small].filter(([, p]) => p.x > 45 && p.y < 30)[0] ?? [];
    if (cell === undefined) throw new Error('no plant');
    addBuilding(m, 1, 'nest', cell % m.cells, Math.floor(cell / m.cells), true);
    m.time = 1;
    stepLand(m, l, new GroundWear(m.cells));
    expect(l.gone.has(cell)).toBe(false);
  });
});
