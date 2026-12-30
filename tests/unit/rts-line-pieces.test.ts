import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { bendPoints, crosses } from '../../src/render/rts/line-bends';
import { armsOf, gateAxis, gateOpen, joins, lineFrames, maskOf } from '../../src/render/rts/line-pieces';
import { hull, strips, sweep } from '../../src/render/rts/line-shadows';

// How lines of fences, walls, sandbags, trenches and gates join up (doc 145).

/** Blender's half of the curve; the Docker build that runs the tests leaves `tools/` out. */
const BENDS = 'tools/blender/rts/kit/bends.py';

describe('RTS line pieces (doc 145)', () => {
  it('joins walls to walls and gates, never to sandbags', () => {
    expect([joins('wall', 'wall'), joins('wall', 'gate'), joins('gate', 'fence'), joins('wall', 'sandbags')]).toEqual([true, true, true, false]);
    expect([joins('trench', 'wall'), joins('gate', 'gate'), joins('sandbags', 'gate')]).toEqual([false, true, false]);
  });

  it('points arms at joining neighbours, farthest first', () => {
    expect(armsOf('wall', { s: 'wall', e: 'gate', n: 'wall', w: 'sandbags' })).toEqual(['n', 'e', 's']);
    expect(armsOf('fence', { w: 'fence', e: 'fence' })).toEqual(['w', 'e']);
  });

  it('draws a lone piece as its post, a cell the line crosses as one frame, a crossing from its arms (doc 238)', () => {
    expect(lineFrames('wall', {}, false, false)).toEqual(['post']);
    expect(lineFrames('wall', { n: 'wall', e: 'wall' }, false, false)).toEqual(['r3']);
    expect(lineFrames('sandbags', { w: 'sandbags', e: 'sandbags' }, false, false)).toEqual(['r10']);
    expect(lineFrames('fence', { n: 'fence', s: 'fence', e: 'fence' }, false, false)).toEqual(['n', 'e', 'post', 's']);
    expect([5, 10, 3, 6, 12, 9].every(crosses)).toBe(true);
    expect([0, 1, 2, 4, 8, 7, 11, 13, 14, 15].some(crosses)).toBe(false);
  });

  it('bends a corner between the middles of its edges, well inside the cell, and bows a straight run a little (doc 238)', () => {
    for (let look = 0; look < 4; look++) {
      const c = bendPoints(3, look, 8);
      expect([c[0], c[8]]).toEqual([[0.5, 0], [0, -0.5]]);
      const mid = c[4] ?? [0, 0];
      expect(Math.hypot(mid[0], mid[1])).toBeGreaterThan(0.24);
      const run = bendPoints(5, look, 8);
      expect([run[0]?.[1], run[8]?.[1]]).toEqual([0.5, -0.5]);
      expect(Math.abs(run[8]?.[0] ?? 1)).toBeLessThan(1e-9);
      for (const [x] of run) expect(Math.abs(x)).toBeLessThan(0.06);
    }
    expect(bendPoints(1, 0)).toEqual([]);
  });

  it.skipIf(!existsSync(BENDS))('bends as the pictures were modelled (kit/bends.py)', () => {
    const numbers = (file: string, name: string): number[] => {
      const line = readFileSync(file, 'utf8').split('\n').find((l) => l.includes(`${name} = `)) ?? '';
      return [...line.slice(line.indexOf('=')).split(/#|as const/)[0]!.matchAll(/-?\d+(\.\d+)?/g)].map((m) => Number(m[0]));
    };
    for (const name of ['CONTROL', 'BOW']) {
      const mine = numbers('src/render/rts/line-bends.ts', name);
      expect(mine.length).toBeGreaterThanOrEqual(4);
      expect(numbers(BENDS, name), name).toEqual(mine);
    }
  });

  it('lays a bent line\'s shadow in strips along it', () => {
    const all = strips({ x: 10.5, y: 4.5 }, 9, 0, 0.17);
    expect(all).toHaveLength(6);
    for (const [x, y] of all.flat()) expect(Math.max(Math.abs(x - 10.5), Math.abs(y - 4.5))).toBeLessThan(0.72);
  });

  it('switches to the damaged pieces', () => {
    expect(lineFrames('wall', { w: 'wall', e: 'wall' }, true, false)).toEqual(['r10_dmg']);
    expect(lineFrames('wall', { n: 'wall' }, true, false)).toEqual(['n_dmg', 'post_dmg']);
  });

  it('gives a trench cell the frame of its joins', () => {
    expect(maskOf(['n', 'e', 's', 'w'])).toBe(15);
    expect(lineFrames('trench', { n: 'trench', w: 'trench', e: 'wall' }, false, false)).toEqual(['m9']);
    expect(lineFrames('trench', {}, true, false)).toEqual(['m0_dmg']);
  });

  it('turns a gate to its neighbours and opens it for the commander only', () => {
    expect([gateAxis(['n', 's']), gateAxis(['w', 'e']), gateAxis([]), gateAxis(['n', 'e'])]).toEqual(['ns', 'ew', 'ew', 'ew']);
    expect(lineFrames('gate', { n: 'wall', s: 'wall' }, false, true)).toEqual(['ns_open']);
    expect(lineFrames('gate', { w: 'fence' }, true, false)).toEqual(['ew_closed_dmg']);
    const near = { side: 0, x: 5.5, y: 6.4, inside: 0 };
    expect(gateOpen(5.5, 5.5, [near])).toBe(true);
    expect(gateOpen(5.5, 5.5, [{ ...near, side: 1 }])).toBe(false);
    expect(gateOpen(5.5, 5.5, [{ ...near, inside: 3 }])).toBe(false);
    expect(gateOpen(5.5, 5.5, [{ ...near, y: 7.5 }])).toBe(false);
  });

  it('sweeps a shadow away from the sun, as one convex outline', () => {
    const s = sweep(0, 0, 1, 1, 1);
    expect(s.length).toBeGreaterThanOrEqual(4);
    expect(Math.max(...s.map((p) => p[0]))).toBeGreaterThan(1.9);
    expect(Math.min(...s.map((p) => p[1]))).toBeLessThan(-0.3);
    expect(hull([[0, 0], [1, 0], [0.5, 0.2], [1, 1], [0, 1]])).toHaveLength(4);
  });
  it('puts the look variant of a cell on every frame but those of a gate (docs 180, 181, 238)', () => {
    expect(lineFrames('sandbags', { n: 'sandbags' }, false, false, 2)).toEqual(['n_v2', 'post_v2']);
    expect(lineFrames('sandbags', { w: 'sandbags', e: 'sandbags' }, true, false, 1)).toEqual(['r10_v1_dmg']);
    expect(lineFrames('trench', { n: 'trench', s: 'trench' }, false, false, 2)).toEqual(['m5_v2']);
    expect(lineFrames('trench', {}, true, false, 1)).toEqual(['m0_v1_dmg']);
    expect(lineFrames('wall', { n: 'wall' }, false, false, 2)).toEqual(['n_v2', 'post_v2']);
    expect(lineFrames('gate', { w: 'wall', e: 'wall' }, false, false, 2)).toEqual(['ew_closed']);
    expect(lineFrames('sandbags', { n: 'sandbags' }, false, false, 0)).toEqual(['n', 'post']);
  });
});
