import { describe, expect, it } from 'vitest';
import { BUILDING_ART, WORLD_LOOK } from '../../src/data/rts/art';
import { hasSkirt, resoilPixels, sandiness } from '../../src/render/rts/resoil';

// Buildings on another world's ground (doc 229): the desert sand baked into their sheets, and nothing else, takes the
// world's soil.

const JUNGLE = WORLD_LOOK.jungle.soil ?? [1, 1, 1];

describe('resoil (doc 229)', () => {
  it('knows sand from rust, canvas, olive paint, concrete, lamps and shadowless black', () => {
    expect(sandiness(158, 129, 98)).toBeGreaterThan(0.95);
    expect(sandiness(80, 65, 49)).toBeGreaterThan(0.9); // sand in the shade
    for (const [name, c] of Object.entries({
      rust: [170, 80, 30], canvas: [150, 138, 105], olive: [96, 100, 74], concrete: [150, 146, 140], lamp: [250, 205, 150], black: [0, 0, 0],
    } as const)) expect(sandiness(c[0], c[1], c[2]), name).toBeLessThan(0.1);
  });

  it('pulls sand towards the soil and leaves alpha, paint and empty pixels alone', () => {
    const px = new Uint8ClampedArray([158, 129, 98, 120, 96, 100, 74, 255, 158, 129, 98, 0]);
    resoilPixels(px, JUNGLE);
    expect([...px.slice(0, 3)].map((v, i) => Math.abs(v - (([158, 129, 98][i] ?? 0) * (JUNGLE[i] ?? 1))) <= 3)).toEqual([true, true, true]);
    expect([...px.slice(3)]).toEqual([120, 96, 100, 74, 255, 158, 129, 98, 0]);
  });

  it('names sheets that exist, and the desert keeps its sand', () => {
    const sheets = [...new Set(Object.values(BUILDING_ART).map((a) => a.sheet))];
    expect(sheets.filter(hasSkirt)).toHaveLength(14);
    expect(WORLD_LOOK.desert.soil).toBeNull();
  });
});
