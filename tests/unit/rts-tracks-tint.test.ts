import { describe, expect, it } from 'vitest';
import { CAMO_SCHEMES, wearOf, type CamoScheme } from '../../src/data/rts/camo';
import { duePrints, type LastPrint, TRACK, trackPoints } from '../../src/game/rts/tracks';
import { patternChannel, tintPixels } from '../../src/render/rts/tint';

// Tread tracks (doc 122) and the camo tint of unit sprites (doc 121).

describe('Tread tracks (doc 122)', () => {
  it('puts the two prints left and right of the hull, across its heading', () => {
    const [l, r] = trackPoints(5, 5, 0); // facing north
    expect(l.x).toBeCloseTo(5 - TRACK.gauge);
    expect(r.x).toBeCloseTo(5 + TRACK.gauge);
    expect([l.y, r.y]).toEqual([5, 5]);
    const [l2, r2] = trackPoints(5, 5, Math.PI / 2); // facing east: left is north
    expect(l2.y).toBeCloseTo(5 - TRACK.gauge);
    expect(r2.y).toBeCloseTo(5 + TRACK.gauge);
  });

  it('prints only after a tank has moved a step, and forgets tanks that are gone', () => {
    const last = new Map<number, LastPrint>();
    const tank = { id: 1, kind: 'tank' as const, x: 2, y: 2, hull: 0 };
    expect(duePrints([tank], last)).toHaveLength(0); // first sight: nothing yet
    tank.y -= TRACK.step / 2;
    expect(duePrints([tank], last)).toHaveLength(0);
    tank.y -= TRACK.step;
    expect(duePrints([tank], last)).toHaveLength(2);
    expect(duePrints([tank], last)).toHaveLength(0); // standing still
    duePrints([], last);
    expect(last.size).toBe(0);
  });
});

const scheme = (pattern: CamoScheme['pattern']): CamoScheme =>
  ({ id: 't', label: 'rts.camo.desert', pattern, colors: [[255, 0, 0], [0, 255, 0], [0, 0, 255]] });

describe('Camo tint (doc 121)', () => {
  it('multiplies clean paint by the colour of its tone and leaves the rest', () => {
    const base = new Uint8ClampedArray([200, 200, 200, 255, 200, 200, 200, 255, 200, 200, 200, 0, 90, 90, 90, 255]);
    const mask = new Uint8ClampedArray([255, 128, 0, 255, 255, 255, 255, 255, 255, 0, 0, 255, 0, 255, 0, 255]);
    tintPixels(base, mask, scheme('blotch'), 0);
    expect([...base.slice(0, 4)]).toEqual([0, 200, 0, 255]); // middle tone: green
    expect([...base.slice(4, 8)]).toEqual([0, 0, 200, 255]); // third tone: blue
    expect([...base.slice(8, 12)]).toEqual([200, 200, 200, 0]); // empty pixel
    expect([...base.slice(12, 16)]).toEqual([90, 90, 90, 255]); // no clean paint (rust, metal, markings)
  });

  it('blends by how much of the pixel is clean paint, reads the splinter tones from B, and plain paint from tone 0', () => {
    const base = new Uint8ClampedArray([200, 200, 200, 255]);
    tintPixels(base, new Uint8ClampedArray([128, 0, 255, 255]), scheme('splinter'), 0);
    expect(base[0]).toBeCloseTo(100, -1);
    expect(base[2]).toBe(200);
    const flat = new Uint8ClampedArray([200, 200, 200, 255]);
    tintPixels(flat, new Uint8ClampedArray([255, 255, 255, 255]), scheme('solid'), 0);
    expect([...flat]).toEqual([200, 0, 0, 255]);
    expect([patternChannel('solid'), patternChannel('blotch'), patternChannel('splinter')]).toEqual([-1, 1, 2]);
  });

  it('has a scheme for each of the five worlds, with unique ids, and clamps wear levels to 0–4', () => {
    expect(new Set(CAMO_SCHEMES.map((s) => s.id)).size).toBe(5);
    expect([wearOf(-2), wearOf(2.4), wearOf(9)]).toEqual([0, 2, 4]);
  });
});
