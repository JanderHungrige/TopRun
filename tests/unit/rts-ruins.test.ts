import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { WORLD_ART } from '../../src/data/rts/art';
import { MAP_IDS, MAPS } from '../../src/data/rts/maps';
import type { CellRect } from '../../src/data/rts/match-map';
import { FORMS, GROVE_BESIDE, GROVE_TREES, RUIN_SIZE, RUINS, RUINS_OF, WINDBREAK } from '../../src/data/rts/ruins';
import { piecesOf, split, standsOf } from '../../src/game/rts/land-stands';
import { frameIndex, parseSheet, type SheetManifest } from '../../src/render/rts/sheet';

// Ruins and rock formations (doc 243): they stand on the areas a map blocks anyway, one piece on each, and change nothing.

const sheet = (id: string): SheetManifest => {
  const file = `src/assets/rts/${id}.json`;
  expect(existsSync(file), file).toBe(true);
  return parseSheet(JSON.parse(readFileSync(file, 'utf8')));
};
const cells = ([x0, y0, x1, y1]: CellRect): number => (x1 - x0 + 1) * (y1 - y0 + 1);

describe('ruins and formations (doc 243)', () => {
  it('cuts an area into pieces of at most three cells that fill it', () => {
    expect([1, 2, 3, 4, 5, 6, 7].map(split)).toEqual([[1], [2], [3], [2, 2], [3, 2], [3, 3], [3, 2, 2]]);
    for (const id of MAP_IDS) {
      for (const r of MAPS[id].rocks) expect(piecesOf(r).reduce((n, p) => n + cells(p), 0), `${id} ${r.join()}`).toBe(cells(r));
    }
  });

  it('stands something on every piece of every map', () => {
    for (const id of MAP_IDS) {
      const map = MAPS[id];
      const stands = standsOf(map);
      for (const [x0, y0, x1, y1] of map.rocks.flatMap(piecesOf)) {
        const on = stands.filter((s) => s.x >= x0 && s.x <= x1 + 1 && s.y >= y0 && s.y <= y1 + 1);
        expect(on.length, `${id} ${x0},${y0}`).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it('puts at least two ruins on every map, each on a piece of its size and of its world', () => {
    for (const id of MAP_IDS) {
      const map = MAPS[id];
      expect(RUINS[id].length, id).toBeGreaterThanOrEqual(2);
      const pieces = map.rocks.flatMap(piecesOf);
      for (const { at: [x, y], ruin } of RUINS[id]) {
        const p = pieces.find((q) => q[0] === x && q[1] === y);
        expect(p && [p[2] - p[0] + 1, p[3] - p[1] + 1], `${id} ${ruin}`).toEqual([...RUIN_SIZE[ruin]]);
        expect(RUINS_OF[map.world ?? 'desert']).toContain(ruin);
      }
      expect(standsOf(map).filter((s) => s.frame.startsWith('ruin_'))).toHaveLength(RUINS[id].length);
    }
  });

  it('has a picture for every formation, ruin and grove', () => {
    const [desert, jungle, trees] = [sheet(WORLD_ART.desert.props), sheet(WORLD_ART.jungle.props), sheet(WORLD_ART.jungle.trees ?? '')];
    for (const f of [...Object.values(FORMS).flat(), ...RUINS_OF.desert]) expect(frameIndex(desert, f), f).toBeGreaterThanOrEqual(0);
    for (const f of RUINS_OF.jungle) expect(frameIndex(jungle, f), f).toBeGreaterThanOrEqual(0);
    for (const f of GROVE_TREES) expect(frameIndex(trees, f), f).toBeGreaterThanOrEqual(0);
    for (const b of GROVE_BESIDE) expect(frameIndex(b.sheet === 'trees' ? trees : jungle, b.frame), b.frame).toBeGreaterThanOrEqual(0);
    const [steppe, rows] = [sheet(WORLD_ART.steppe.props), sheet(WORLD_ART.steppe.trees ?? '')];
    for (const f of [...Object.values(FORMS).flat(), ...RUINS_OF.steppe]) expect(frameIndex(steppe, f), f).toBeGreaterThanOrEqual(0);
    for (const f of WINDBREAK) expect(frameIndex(rows, f), f).toBeGreaterThanOrEqual(0);
  });
});
