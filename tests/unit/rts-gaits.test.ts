import { describe, expect, it } from 'vitest';
import { GAITS } from '../../src/data/rts/gaits';
import { UNITS, type UnitKind } from '../../src/data/rts/match-kinds';
import { GroundWear, WEAR_MAX, WEAR_STEP } from '../../src/game/rts/ground-wear';
import { duePrints, type LastPrint } from '../../src/game/rts/tracks';

// Lasting tracks (doc 236): who leaves what, feet by turns, a line for every figure, and ground that wears.

const walk = (kind: UnitKind, steps: number, offsets?: () => { x: number; y: number }[]) => {
  const last = new Map<number, LastPrint>();
  const u = { id: 1, kind, x: 5, y: 9, hull: 0 };
  duePrints([u], last, offsets);
  return Array.from({ length: steps }, () => {
    u.y -= (GAITS[kind]?.step ?? 1) + 0.001;
    return duePrints([u], last, offsets);
  });
};

describe('Gaits (doc 236)', () => {
  it('leaves nothing under a flier, and something under every vehicle of the commander on the ground', () => {
    for (const k of Object.keys(UNITS) as UnitKind[]) {
      if (UNITS[k].air) expect(GAITS[k], k).toBeNull();
      else if (UNITS[k].side === 0) expect(GAITS[k], k).not.toBeNull();
    }
    expect(walk('gunship', 3).flat()).toHaveLength(0);
  });

  it('presses both wheels at once and feet left and right by turns', () => {
    expect(walk('buggy', 2).map((p) => p.length)).toEqual([2, 2]);
    const feet = walk('stomper', 4).flat();
    expect(feet.map((p) => Math.sign(p.x - 5))).toEqual([-1, 1, -1, 1]);
    expect(new Set(feet.map((p) => p.kind))).toEqual(new Set(['stomp']));
  });

  it('gives every figure of a squad its own line, together as heavy as one unit', () => {
    const [first] = walk('rifleman', 1, () => [{ x: -0.5, y: 0 }, { x: 0, y: 0.3 }, { x: 0.5, y: 0 }]);
    expect(first).toHaveLength(3);
    expect(first?.reduce((n, p) => n + p.weight, 0)).toBeCloseTo(GAITS.rifleman?.weight ?? 0);
    expect(first?.map((p) => Math.round(p.x * 2) / 2)).toEqual([4.5, 5, 5.5]);
  });
});

describe('Worn ground (doc 236)', () => {
  it('takes prints more faintly the more it is used, never quite losing them', () => {
    const w = new GroundWear(16);
    const seen = Array.from({ length: 200 }, () => w.press(4.2, 4.2, 4).strength);
    expect(seen[0]).toBe(1);
    expect(seen.every((s, i) => i === 0 || s <= (seen[i - 1] ?? 0))).toBe(true);
    expect(seen.at(-1)).toBeGreaterThan(0);
    expect(w.at(4.2, 4.2)).toBe(1);
    expect(w.press(10, 10, 1).strength).toBe(1); // a spot elsewhere is fresh
  });

  it('never adds up to a black line where crawlers drive the same way for ten minutes', () => {
    const w = new GroundWear(16);
    const each = (GAITS.crawler?.weight ?? 0) / 2;
    let dark = 0; // how much of the ground one spot of a track hides
    let most = 0;
    for (let pass = 0; pass < 150; pass++) {
      for (let k = 0; k < 7; k++) {
        const { strength } = w.press(4.2, 4.2, each);
        if (k === 3) dark += (1 - dark) * 0.3 * strength; // a tread's print, as dark as mark-stamps.ts paints it
      }
      if (pass % 4 === 3) [dark, most] = [dark * 0.972, Math.max(most, dark)];
      if (pass % 4 === 3) w.recover(0.01);
    }
    expect(most).toBeLessThan(0.5);
    expect(most).toBeGreaterThan(0.25); // the first ones still show
  });

  it('shows a dab of bare earth once a step, until the spot is worn through', () => {
    const w = new GroundWear(16);
    const dabs = Array.from({ length: WEAR_MAX * 2 }, () => w.press(1, 1, 1).dab).filter(Boolean).length;
    expect(dabs).toBe(WEAR_MAX / WEAR_STEP);
  });

  it('recovers slowly, and ignores what lies off the map', () => {
    const w = new GroundWear(8);
    w.press(1, 1, 100);
    w.recover(0.5);
    expect(w.at(1, 1)).toBeCloseTo(50 / WEAR_MAX);
    expect(w.press(-1, 3, 5)).toEqual({ strength: 0, dab: false });
    expect(w.at(99, 0)).toBe(0);
  });
});
