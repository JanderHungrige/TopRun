import { describe, expect, it } from 'vitest';
import { armsOf, gateAxis, gateOpen, joins, lineFrames, maskOf, straight } from '../../src/render/rts/line-pieces';
import { hull, sweep } from '../../src/render/rts/line-shadows';

// How lines of fences, walls, sandbags, trenches and gates join up (doc 145).

describe('RTS line pieces (doc 145)', () => {
  it('joins walls to walls and gates, never to sandbags', () => {
    expect([joins('wall', 'wall'), joins('wall', 'gate'), joins('gate', 'fence'), joins('wall', 'sandbags')]).toEqual([true, true, true, false]);
    expect([joins('trench', 'wall'), joins('gate', 'gate'), joins('sandbags', 'gate')]).toEqual([false, true, false]);
  });

  it('points arms at joining neighbours, farthest first', () => {
    expect(armsOf('wall', { s: 'wall', e: 'gate', n: 'wall', w: 'sandbags' })).toEqual(['n', 'e', 's']);
    expect(armsOf('fence', { w: 'fence', e: 'fence' })).toEqual(['w', 'e']);
  });

  it('draws a lone piece as its post, a corner with it, a straight run without', () => {
    expect(lineFrames('wall', {}, false, false)).toEqual(['post']);
    expect(lineFrames('wall', { n: 'wall', e: 'wall' }, false, false)).toEqual(['n', 'e', 'post']);
    expect(lineFrames('sandbags', { w: 'sandbags', e: 'sandbags' }, false, false)).toEqual(['w', 'e']);
    expect(lineFrames('fence', { n: 'fence', s: 'fence', e: 'fence' }, false, false)).toEqual(['n', 'e', 'post', 's']);
    expect([straight(['n', 's']), straight(['w', 'e']), straight(['n', 'e']), straight(['n'])]).toEqual([true, true, false, false]);
  });

  it('switches to the damaged pieces, with a post even on a straight run', () => {
    expect(lineFrames('wall', { w: 'wall', e: 'wall' }, true, false)).toEqual(['w_dmg', 'e_dmg']);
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
  it('puts the look variant of a cell on sandbag and trench frames only (docs 180, 181)', () => {
    expect(lineFrames('sandbags', { n: 'sandbags' }, false, false, 2)).toEqual(['n_v2', 'post_v2']);
    expect(lineFrames('sandbags', { w: 'sandbags', e: 'sandbags' }, true, false, 1)).toEqual(['w_v1_dmg', 'e_v1_dmg']);
    expect(lineFrames('trench', { n: 'trench', s: 'trench' }, false, false, 2)).toEqual(['m5_v2']);
    expect(lineFrames('trench', {}, true, false, 1)).toEqual(['m0_v1_dmg']);
    expect(lineFrames('wall', { n: 'wall' }, false, false, 3)).toEqual(['n', 'post']);
    expect(lineFrames('gate', { w: 'wall', e: 'wall' }, false, false, 2)).toEqual(['ew_closed']);
    expect(lineFrames('sandbags', { n: 'sandbags' }, false, false, 0)).toEqual(['n', 'post']);
  });
});
