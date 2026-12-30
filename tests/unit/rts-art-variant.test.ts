import { describe, expect, it } from 'vitest';
import { plainName, variantName, variantOf, variantsOf } from '../../src/render/rts/art-variant';

// Look variants by cell (docs 180–182).

describe('RTS art variants (docs 180–182)', () => {
  it('picks a fixed variant per cell, spread evenly, neighbours mostly different', () => {
    expect(variantOf(7, 11, 4)).toBe(variantOf(7, 11, 4));
    expect(variantOf(3, 3, 1)).toBe(0);
    const counts = [0, 0, 0, 0];
    let same = 0;
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        const v = variantOf(x, y, 4);
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThan(4);
        counts[v] = (counts[v] ?? 0) + 1;
        if (x > 0 && variantOf(x - 1, y, 4) === v) same++;
      }
    }
    for (const c of counts) expect(c).toBeGreaterThanOrEqual(40);
    expect(same).toBeLessThan(16 * 15 * 0.4);
  });

  it('mostly gives four bunkers side by side three or four types', () => {
    let varied = 0;
    let rows = 0;
    for (let y = 0; y < 64; y++) {
      for (let x = 0; x < 56; x += 2) {
        const types = new Set([0, 2, 4, 6].map((d) => variantOf(x + d, y, variantsOf('bunker'))));
        rows++;
        if (types.size >= 3) varied++;
      }
    }
    expect(varied / rows).toBeGreaterThan(0.6);
  });

  it('names a variant frame and its plain twin', () => {
    expect(variantName('n', 0)).toBe('n');
    expect(variantName('n', 2)).toBe('n_v2');
    expect(variantName('post_dmg', 3)).toBe('post_v3_dmg');
    expect(variantName('done', 1)).toBe('done_v1');
    expect(plainName('post_v3_dmg')).toBe('post_dmg');
    expect(plainName('m9_v2')).toBe('m9');
    expect(plainName('done')).toBe('done');
    expect(variantsOf('sandbags')).toBe(4);
    expect(variantsOf('trench')).toBe(3);
    expect([variantsOf('wall'), variantsOf('gate')]).toEqual([3, 1]);
    expect(variantsOf('barracks')).toBe(3);
    expect(variantsOf('mg')).toBe(4);
  });
});
