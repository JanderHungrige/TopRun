import { describe, expect, it } from 'vitest';
import { FLAME_FRAMES, FLAME_KINDS, heatAt } from '../../src/render/rts/flame-sprites';

// The painted flames (doc 260): their shape is pure, so it can be checked without a canvas.

const kinds = Array.from({ length: FLAME_KINDS }, (_, k) => k);
const spots = Array.from({ length: 400 }, (_, i) => [((i % 20) + 0.5) / 10 - 1, (Math.floor(i / 20) + 0.5) / 20] as const);

describe('painted flames (doc 260)', () => {
  it('stands inside its picture: cold at the sides and above the tip, hot in the body', () => {
    for (const k of kinds) {
      for (let f = 0; f < FLAME_FRAMES; f++) {
        const t = f / FLAME_FRAMES;
        expect(heatAt(k, 0, 1, t)).toBe(0);
        for (const v of [0.02, 0.3, 0.6, 0.9]) for (const u of [-1.6, 1.6]) expect(heatAt(k, u, v, t), `${k} ${u} ${v}`).toBe(0);
        expect(Math.max(...spots.map(([u, v]) => heatAt(k, u, v, t)))).toBeGreaterThan(0.7);
      }
    }
  });

  it('has no straight foot: it is thinner on the ground than a little above it', () => {
    const wide = (k: number, v: number): number => spots.slice(0, 20).filter(([u]) => heatAt(k, u, v, 0) > 0.1).length;
    for (const k of kinds) expect(wide(k, 0.004)).toBeLessThan(wide(k, 0.16));
  });

  it('loops without a jump and flickers in between', () => {
    for (const k of kinds) {
      for (const [u, v] of spots) expect(heatAt(k, u, v, 1)).toBeCloseTo(heatAt(k, u, v, 0), 6);
      const moved = spots.reduce((n, [u, v]) => n + Math.abs(heatAt(k, u, v, 0.4) - heatAt(k, u, v, 0)), 0);
      expect(moved / spots.length).toBeGreaterThan(0.03);
    }
  });
});
