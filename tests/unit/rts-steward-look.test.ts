import { describe, expect, it } from 'vitest';
import { HEAVY } from '../../src/core/sfx-recipes';
import { lightBuilding } from '../../src/data/rts/families';
import { buildingLook, FORM_FROM } from '../../src/render/rts/building-look';
import { cellHash, cellTone, knot, sheen, veinsTo } from '../../src/render/rts/glow-layer';
import { saltPatches } from '../../src/render/rts/salt-layer';
import { unitPose } from '../../src/render/rts/art-pose';
import { BEAM_LIFE, isBeamFx } from '../../src/render/rts/beam-fx';
import { isLightFx, LIGHT_LIFE, shimmerAt } from '../../src/render/rts/steward-look';
import { soundOf } from '../../src/scenes/rts/match-events';

// The Stewards' look in code (docs 166, 207): buildings formed of light, the glowing ground's veins, the salt pan's
// crust, their flashes and their sounds; wave 17's five new shots, their sounds and the weaver's loop.

const site = (kind: 'chamber' | 'rift' | 'barracks', done: boolean, progress: number, hp: number) => ({ kind, done, progress, hp });

describe('Steward buildings (doc 166)', () => {
  it('forms a Steward building of light from 30 %, shimmering, with no scaffold', () => {
    expect(buildingLook(site('chamber', false, 0, 10), 100)).toMatchObject({ site: null, grow: 1, fade: FORM_FROM, shimmer: true });
    expect(buildingLook(site('chamber', false, 1, 10), 100).fade).toBe(1);
    expect(buildingLook(site('rift', false, 0.5, 10), 100).shimmer).toBe(true);
    expect(buildingLook(site('barracks', false, 0.5, 10), 100)).toMatchObject({ site: 0.5, shimmer: false });
  });

  it('burns a Steward building with sparks and the shimmer gone once it stands', () => {
    expect(buildingLook(site('chamber', true, 1, 20), 100)).toMatchObject({ frame: 'damaged', burning: 'sparks', shimmer: false });
    expect(buildingLook(site('barracks', true, 1, 20), 100).burning).toBe('fire');
  });

  it('counts the Stewards’ buildings and the rift as formed of light, nobody else’s', () => {
    for (const k of ['beacon', 'chamber', 'spire', 'cradle', 'renewal', 'rift'] as const) expect(lightBuilding(k), k).toBe(true);
    for (const k of ['hq', 'barracks', 'nest', 'camp', 'pit'] as const) expect(lightBuilding(k), k).toBe(false);
  });

  it('runs each building’s shimmer on its own beat, always within its height', () => {
    for (const t of [0, 0.4, 1.7, 9]) {
      const h = shimmerAt(t, 3);
      expect(h).toBeGreaterThanOrEqual(0);
      expect(h).toBeLessThan(1);
    }
    expect(shimmerAt(1, 3)).not.toBe(shimmerAt(1, 4));
  });
});

describe('The glowing ground and the salt (doc 166)', () => {
  it('shows a cell burnt, lit, growing or bare, a growing one fainter than a lit one and a bare one clear', () => {
    expect([cellTone(200, 0), cellTone(60, 0), cellTone(0, 0), cellTone(200, 5)]).toEqual(['lit', 'growing', null, 'burnt']);
    expect(sheen('growing', 64)[3]).toBeLessThan(sheen('lit', 200)[3]);
    expect(sheen(null, 0)[3]).toBe(0);
    expect(sheen('lit', 200, true)[3]).toBeLessThan(sheen('lit', 200)[3] / 3); // on the winter's meadows (doc 273)
  });

  it('runs every lit cell’s veins to at least one neighbour, the same ones every time, its knot inside the cell', () => {
    for (let cy = 0; cy < 12; cy++) {
      for (let cx = 0; cx < 12; cx++) {
        expect(veinsTo(cx, cy).length).toBeGreaterThan(0);
        expect(veinsTo(cx, cy)).toEqual(veinsTo(cx, cy));
        const [x, y] = knot(cx, cy);
        expect([x > cx * 16 && x < (cx + 1) * 16, y > cy * 16 && y < (cy + 1) * 16]).toEqual([true, true]);
      }
    }
    expect(new Set([0, 1, 2, 3, 4, 5].map((i) => cellHash(i, 7))).size).toBeGreaterThan(3);
  });

  it('crusts only the salt pan, every patch mirrored through the middle', () => {
    expect(saltPatches('dunes', 64)).toEqual([]);
    const p = saltPatches('saltpan', 64);
    expect(p.length).toBeGreaterThan(20);
    for (let i = 0; i < p.length; i += 2) expect([p[i + 1].x, p[i + 1].y]).toEqual([64 - p[i].x, 64 - p[i].y]);
  });
});

describe('Steward flashes and sounds (doc 166)', () => {
  it('flashes briefly for shields, rifts, arrivals and renewals', () => {
    for (const k of ['shield', 'shieldBreak', 'riftOpen', 'stepped', 'renewed']) expect(isLightFx(k), k).toBe(true);
    expect(isLightFx('rifle')).toBe(false);
    for (const life of Object.values(LIGHT_LIFE)) expect(life).toBeLessThanOrEqual(1);
  });

  it('sounds beams, rifts, renewals, broken shields and lost pods where the commander sees them', () => {
    const beam = { type: 'shot', side: 1, look: 'beam', x0: 1, y0: 1, x1: 2, y1: 2, n: 1 } as const;
    expect([soundOf(beam, true), soundOf(beam, false)]).toEqual(['beam', null]);
    expect(soundOf({ type: 'rift', side: 1, x: 1, y: 1 }, true)).toBe('rift');
    expect(soundOf({ type: 'renewed', side: 1, kind: 'lancer', x: 1, y: 1 }, true)).toBe('renewed');
    expect(soundOf({ type: 'podsLost', side: 1, x: 1, y: 1, n: 2 }, true)).toBe('podsLost');
    expect(soundOf({ type: 'shield', side: 1, x: 1, y: 1, broke: true, ice: false }, true)).toBe('shieldBreak');
    expect(soundOf({ type: 'shield', side: 1, x: 1, y: 1, broke: false, ice: false }, true)).toBeNull();
    expect(HEAVY.has('beam')).toBe(false);
  });
});

describe("Wave 17's Steward shots (doc 207)", () => {
  it('draws the five new shots briefly', () => {
    for (const k of ['blade', 'lance', 'bind', 'sear', 'chain']) expect(isBeamFx(k), k).toBe(true);
    expect(isBeamFx('beam')).toBe(false);
    for (const life of Object.values(BEAM_LIFE)) expect(life).toBeLessThanOrEqual(0.5);
  });

  it('sounds the heavy beams as a beam where seen; blades scratch, binds hum (doc 233)', () => {
    const shot = { type: 'shot', side: 1, look: 'lance', x0: 1, y0: 1, x1: 2, y1: 2, n: 1 } as const;
    expect([soundOf(shot, true), soundOf(shot, false)]).toEqual(['beam', null]);
    expect([soundOf({ ...shot, look: 'sear' }, true), soundOf({ ...shot, look: 'chain' }, true)]).toEqual(['beam', 'beam']);
    expect([soundOf({ ...shot, look: 'blade' }, true), soundOf({ ...shot, look: 'bind' }, true)]).toEqual(['claw', 'beam']);
  });

  it('keeps a standing weaver spinning (act0/act1) while a standing lancer stands', () => {
    const still = { id: 4, moving: false, target: 0, cooldown: 0, order: { type: 'idle' }, heals: 0 } as const;
    const frames = new Set([0, 0.25, 0.5, 0.75].map((t) => unitPose({ ...still, kind: 'weaver' }, t)));
    expect([...frames].sort()).toEqual(['act0', 'act1']);
    expect(unitPose({ ...still, kind: 'lancer' }, 0.3)).toBe('stand');
  });
});
