import { describe, expect, it } from 'vitest';
import { ICE } from '../../src/data/rts/cold';
import { iceBuilding } from '../../src/data/rts/families';
import { addBuilding, addUnit } from '../../src/game/rts/match';
import { warmthOf } from '../../src/game/rts/cold';
import { rimeOf } from '../../src/render/rts/cold-look';
import { frayed } from '../../src/render/rts/ground-mask';
import { farFires } from '../../src/render/rts/hearths';
import { cracksOf, FINE, PLATES } from '../../src/render/rts/ice-look';
import { galeOf } from '../../src/render/rts/snowfall';
import { depthOf, eased } from '../../src/render/rts/thaw-look';
import { blocksLeft } from '../../src/render/rts/ice-site';
import { falling, filled } from '../../src/render/rts/thermometer';
import { snow, winter } from './rts-winter-kit';

// What the winter shows (docs 267, 268, 273): the parts that can be worked out without a screen.

const match = () => winter(snow(), 1, { fog: true });

describe('thaw', () => {
  it('thaws in seconds and snows over slowly, never beyond its ends', () => {
    expect(eased(0, 1, 1)).toBeGreaterThan(0.2);
    expect(eased(1, 0, 1)).toBeGreaterThan(0.9);
    expect(eased(0.9, 1, Infinity)).toBe(1);
    expect(eased(0.4, 0, Infinity)).toBe(0);
  });

  it('leaves snow lying at the edge of the warmth and none in its middle', () => {
    const d = depthOf(12, (i) => i % 12 >= 2 && i % 12 <= 9 && Math.floor(i / 12) >= 2 && Math.floor(i / 12) <= 9);
    expect(d[0]).toBe(0);
    expect(d[2 * 12 + 2]).toBeLessThan(0.5);
    expect(d[6 * 12 + 6]).toBe(1);
  });

  it('frays its edge the same way every time', () => {
    for (let i = 0; i < 400; i++) {
      const v = frayed(i * 0.37, i * 0.91);
      expect(v).toBe(frayed(i * 0.37, i * 0.91));
      expect(v).toBeGreaterThanOrEqual(-0.05);
      expect(v).toBeLessThanOrEqual(1.05);
    }
  });
});

describe('building sites of ice', () => {
  it('has blocks lying ready that go as the walls rise', () => {
    const left = [0, 0.3, 0.6, 1].map((progress) => blocksLeft({ size: 3, progress }));
    expect(left[0]).toBe(15);
    expect(left[3]).toBe(0);
    for (let i = 1; i < left.length; i++) expect(left[i] ?? 0).toBeLessThan(left[i - 1] ?? 0);
  });

  it("is the Ice Hewers' way of building and nobody else's", () => {
    for (const k of ['icehall', 'lodge', 'sledyard', 'icesling', 'spearmast'] as const) expect(iceBuilding(k), k).toBe(true);
    for (const k of ['hq', 'heater', 'camp', 'nest', 'beacon'] as const) expect(iceBuilding(k), k).toBe(false);
  });
});

describe('ice', () => {
  it('cracks finely first, breaks into plates when it is about to go', () => {
    expect(FINE).toBeLessThan(ICE.full);
    expect(PLATES).toBeLessThan(FINE);
    expect(cracksOf(77, 6)).toHaveLength(6);
    expect(cracksOf(77, 6)).toEqual(cracksOf(77, 6));
  });
});

describe('the cold on those who stand in it', () => {
  it('rime creeps over a unit as the last of its warmth goes', () => {
    const m = match();
    const u = addUnit(m, 0, 'rifleman', 20, 20);
    u.warm = warmthOf('rifleman');
    expect(rimeOf(m, u)).toBe(0);
    u.warm = warmthOf('rifleman') * 0.1;
    expect(rimeOf(m, u)).toBeGreaterThan(0);
    u.warm = 0;
    expect(rimeOf(m, u)).toBe(1);
  });

  it('the thermometer falls with the degrees and marks a drop for a while', () => {
    const m = match();
    const c = m.cold;
    if (!c) throw new Error('no winter');
    expect(filled(-60)).toBeLessThan(filled(-15));
    expect(falling(m)).toBe(false);
    c.degrees -= 2;
    expect(falling(m)).toBe(true);
    m.time += 61;
    expect(falling(m)).toBe(false);
  });

  it('a blizzard comes up within seconds and dies down again', () => {
    const m = match();
    if (!m.cold) throw new Error('no winter');
    expect(galeOf(m).k).toBe(0);
    m.cold.storm.left = 30;
    for (let i = 0; i < 40; i++) {
      m.time += 0.1;
      galeOf(m);
    }
    expect(galeOf(m).k).toBe(1);
    m.cold.storm.left = 0;
    for (let i = 0; i < 60; i++) {
      m.time += 0.1;
      galeOf(m);
    }
    expect(galeOf(m).k).toBe(0);
  });
});

describe('fires through the fog', () => {
  it("shows the enemy's fire near one of ours and out of sight, and no other", () => {
    const near = match();
    near.units = [];
    near.buildings = [];
    addBuilding(near, 1, 'camp', 40, 40, true);
    addUnit(near, 0, 'rifleman', 20, 40);
    expect(farFires(near, () => false)).toHaveLength(1);
    const seen = match();
    seen.units = [];
    seen.buildings = [];
    addBuilding(seen, 1, 'camp', 40, 40, true);
    addUnit(seen, 0, 'rifleman', 20, 40);
    expect(farFires(seen, () => true)).toHaveLength(0);
    const far = match();
    far.units = [];
    far.buildings = [];
    addBuilding(far, 1, 'camp', 50, 50, true);
    addUnit(far, 0, 'rifleman', 5, 5);
    expect(farFires(far, () => false)).toHaveLength(0);
  });
});
