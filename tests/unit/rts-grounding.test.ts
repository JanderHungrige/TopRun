import { describe, expect, it } from 'vitest';
import { WORLD_LOOK } from '../../src/data/rts/art';
import { UNITS } from '../../src/data/rts/match-kinds';
import { FOOT_REACH, footCells, ROCK_REACH } from '../../src/render/rts/footprints';
import { CONTACT_SPREAD, contactRadius, FIGURE_CONTACT } from '../../src/render/rts/shadow-layer';

// Grounding (doc 151): the sizes of contact shadows and footprints, and the desert's one shadow colour.

describe('RTS grounding (doc 151)', () => {
  it('gives a ground unit a contact shadow a little wider than its body, a squad one per figure, a flier none', () => {
    expect(contactRadius('tank')).toBeCloseTo(UNITS.tank.radius * CONTACT_SPREAD);
    expect(contactRadius('warrior')).toBeCloseTo(UNITS.warrior.radius * CONTACT_SPREAD);
    expect(contactRadius('rifleman')).toBe(FIGURE_CONTACT / 2);
    expect(contactRadius('rocket')).toBe(FIGURE_CONTACT / 2);
    expect(contactRadius('gunship')).toBe(0);
    expect(contactRadius('glider')).toBe(0);
  });

  it('lets a footprint reach beyond the building on every side, and a rock area further', () => {
    expect(footCells(3, 3, FOOT_REACH)).toEqual({ w: 3.7, h: 3.7 });
    expect(footCells(1, 4, FOOT_REACH)).toEqual({ w: 1.7, h: 4.7 });
    expect(ROCK_REACH).toBeGreaterThan(FOOT_REACH);
  });

  it('shades the desert in a warm brown-violet at 40 to 60 percent, not black', () => {
    const look = WORLD_LOOK.desert;
    expect(look.shadowAlpha).toBeGreaterThanOrEqual(0.4);
    expect(look.shadowAlpha).toBeLessThanOrEqual(0.6);
    const [r, g, b] = look.shadow;
    expect(r).toBeGreaterThan(g);
    expect(b).toBeGreaterThan(g);
    expect(Math.max(r, g, b)).toBeGreaterThan(30);
  });
});
