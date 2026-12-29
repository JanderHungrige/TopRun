import { describe, expect, it } from 'vitest';
import { atan2, sinCos } from '../../src/game/rts/det-trig';

// The simulation's own trigonometry (doc 187): the same bits on every machine, and as close to Math as Math is to
// the truth — a few units in the last place.

const ULP = 2 ** -52;
const near = (got: number, want: number): boolean => Math.abs(got - want) <= 4 * ULP * Math.max(1, Math.abs(want));

describe('Deterministic trigonometry (doc 187)', () => {
  it('sin and cos agree with Math over several turns', () => {
    for (let i = -4000; i <= 4000; i++) {
      const a = i * 0.00731 + (i % 7) * 1e-9;
      const [s, c] = sinCos(a);
      expect(near(s, Math.sin(a)), `sin ${a}`).toBe(true);
      expect(near(c, Math.cos(a)), `cos ${a}`).toBe(true);
    }
    expect(sinCos(0)).toEqual([0, 1]);
    const [s, c] = sinCos(Math.PI / 2);
    expect(s).toBe(1);
    expect(Math.abs(c)).toBeLessThan(1e-16);
  });

  it('atan2 agrees with Math everywhere around the circle, and at every axis and signed zero', () => {
    for (let i = 0; i < 3000; i++) {
      const t = (i / 3000) * Math.PI * 2;
      const r = 0.001 + (i % 13) * 3.7;
      const [y, x] = [Math.sin(t) * r, Math.cos(t) * r];
      expect(near(atan2(y, x), Math.atan2(y, x)), `atan2 ${y} ${x}`).toBe(true);
    }
    const cases: [number, number][] = [[0, 0], [0, -0], [-0, 0], [-0, -0], [1, 0], [-1, 0], [0, 1], [0, -1], [-0, -1],
      [1, -0], [3, 3], [-3, -3], [1e-300, -1], [1e300, 1e-300], [5, -1e-300]];
    for (const [y, x] of cases) expect(Object.is(atan2(y, x), Math.atan2(y, x)) || near(atan2(y, x), Math.atan2(y, x)), `${y} ${x}`).toBe(true);
    expect(Object.is(atan2(0, -0), Math.PI)).toBe(true);
    expect(Object.is(atan2(-0, 0), -0)).toBe(true);
    expect(Number.isNaN(atan2(NaN, 1))).toBe(true);
  });
});
