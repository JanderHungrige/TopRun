import { describe, expect, it } from 'vitest';
import { MAPS } from '../../src/data/rts/maps';
import { wind } from '../../src/game/rts/land-life';
import { KIND, terrainOf } from '../../src/game/rts/terrain';
import { crownAlpha } from '../../src/render/rts/land-look';
import { onPixel, Sheet, sheetScale, type SheetManifest } from '../../src/render/rts/sheet';
import { MASK_PX } from '../../src/render/rts/soft-mask';
import { topLight } from '../../src/render/rts/tops-layer';

// How the land is drawn (docs 241, 242, 244): light on the plateaus without cell steps, tiles without hairlines, crowns
// that let the units behind them show, and a wind that never tears a plant out.

describe('the land\'s look', () => {
  it('lays full light on a plateau, none on the low ground, and no hard step between', () => {
    const map = MAPS.mesas;
    const g = terrainOf(map);
    const [n, light] = [map.cells, topLight(g, map.cells)];
    const w = n * MASK_PX;
    let step = 0;
    for (let i = 1; i < light.length; i++) if (i % w) step = Math.max(step, Math.abs((light[i] ?? 0) - (light[i - 1] ?? 0)));
    expect(step).toBeLessThan(0.3);
    const middle = (x: number, y: number): number => light[(y * MASK_PX + 2) * w + x * MASK_PX + 2] ?? 0;
    const deep = (x: number, y: number, level: number): boolean => [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => {
      const i = (y + dy) * n + x + dx;
      return g.level[i] === level && g.kind[i] === KIND.open;
    }));
    for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) for (const l of [0, 1, 2]) if (deep(x, y, l)) expect(middle(x, y)).toBeCloseTo(l, 1);
  });

  it('ends a tile on the device pixel its neighbour starts on, whatever a rounded picture leaves over', () => {
    const m: SheetManifest = { image: 'a.webp', width: 768, height: 493, dirs: 1, pxPerCell: 96, frames: [{ x: 0, y: 0, w: 768, h: 493, ax: 0, ay: 0 }] };
    const sheet = new Sheet(m, 'a.webp');
    const picture = { src: { width: 768, height: 493 } };
    Object.assign(sheet, { img: picture });
    for (const [k, zoom] of [[1, 0.5], [1.5, 1], [2, 1.37], [0.83, 2]] as const) {
      const rows: [number, number][] = [];
      const ctx = {
        getTransform: () => ({ a: k, d: k, e: 7.3, f: 3.1 }),
        drawImage: (...a: number[]) => rows.push([a[6] ?? 0, (a[6] ?? 0) + (a[8] ?? 0)]),
      } as unknown as CanvasRenderingContext2D;
      const high = 493.66 * sheetScale(m, zoom);
      for (let i = 0; i < 30; i++) sheet.drawTile(ctx, 0, { x: 0, y: i * high - 100.4 }, { x: 512, y: (i + 1) * high - 100.4 }, zoom);
      expect(rows).toHaveLength(30);
      rows.forEach(([top, bottom], i) => {
        if (i > 0) expect(top).toBeCloseTo(rows[i - 1]?.[1] ?? NaN, 9);
        expect(Math.abs(Math.round(bottom * k + 3.1) - (bottom * k + 3.1))).toBeLessThan(1e-6);
        expect(onPixel(bottom, k, 3.1)).toBeCloseTo(bottom, 9);
      });
    }
  });

  it('thins a crown over a unit behind it only', () => {
    const m: SheetManifest = { image: 'a.webp', width: 400, height: 400, dirs: 1, pxPerCell: 96, frames: [{ x: 0, y: 0, w: 288, h: 288, ax: 144, ay: 270 }] };
    const sheet = new Sheet(m, 'a.webp');
    expect(crownAlpha(sheet, 0, 10, 10, 1, [])).toBe(1);
    expect(crownAlpha(sheet, 0, 10, 10, 1, [{ x: 10, y: 8 }])).toBeLessThan(0.5);
    expect(crownAlpha(sheet, 0, 10, 10, 1, [{ x: 10, y: 10.5 }, { x: 13, y: 9 }, { x: 10, y: 2 }])).toBe(1);
  });

  it('blows gently, everywhere a little differently', () => {
    const all: number[] = [];
    for (let t = 0; t < 60; t += 0.37) for (let x = 0; x < 64; x += 9) all.push(wind(t, x, x * 0.7));
    expect(Math.max(...all.map(Math.abs))).toBeLessThan(1.3);
    expect(Math.max(...all) - Math.min(...all)).toBeGreaterThan(0.8);
    expect(wind(5, 3, 4)).not.toBeCloseTo(wind(5, 30, 40), 3);
  });
});
