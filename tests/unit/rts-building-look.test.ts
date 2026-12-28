import { describe, expect, it } from 'vitest';
import { buildingLook, patchFrame } from '../../src/render/rts/building-look';
import { fireSpots, puffAge, pulseOf } from '../../src/render/rts/burning';

// How a building's render is shown (docs 145, 148): site, growth, damage, fire; and a mineral patch by what is left.

const b = (side: 0 | 1, done: boolean, progress: number, hp: number) => ({ kind: side === 0 ? 'barracks' as const : 'nest' as const, done, progress, hp });

describe('RTS building looks (doc 145)', () => {
  it('shows the commander’s site as a blueprint filling up', () => {
    expect(buildingLook(b(0, false, 0.4, 50), 100)).toMatchObject({ frame: 'done', site: 0.4, burning: null });
  });

  it('grows the Swarm’s buildings from 35 % and fades them in', () => {
    const l = buildingLook(b(1, false, 0, 50), 100);
    expect([l.site, l.grow, l.fade]).toEqual([null, 0.35, 0.5]);
    expect(buildingLook(b(1, false, 1, 50), 100).grow).toBe(1);
  });

  it('turns damaged below half health and burns below a quarter, the Swarm oozing', () => {
    expect(buildingLook(b(0, true, 1, 60), 100)).toMatchObject({ frame: 'done', burning: null });
    expect(buildingLook(b(0, true, 1, 40), 100)).toMatchObject({ frame: 'damaged', burning: null });
    expect(buildingLook(b(0, true, 1, 20), 100)).toMatchObject({ frame: 'damaged', burning: 'fire' });
    expect(buildingLook(b(1, true, 1, 20), 100).burning).toBe('ooze');
  });

  it('hammers the Warpacks’ buildings up as sites and burns them with fire, like the commander’s (doc 159)', () => {
    const pit = { kind: 'pit' as const, done: false, progress: 0.3, hp: 50 };
    expect(buildingLook(pit, 100)).toMatchObject({ site: 0.3, grow: 1, fade: 1 });
    expect(buildingLook({ ...pit, done: true, progress: 1, hp: 20 }, 100).burning).toBe('fire');
  });

  it('places the same three fire spots on the same building, puffs cycling through their life', () => {
    expect(fireSpots(12)).toEqual(fireSpots(12));
    expect(fireSpots(12)).not.toEqual(fireSpots(13));
    for (const s of fireSpots(5)) expect(Math.abs(s.across)).toBeLessThan(0.5);
    for (const t of [0, 0.7, 3.1]) {
      const a = puffAge(t, 0.4, 1);
      expect(a).toBeGreaterThanOrEqual(0);
      expect(a).toBeLessThan(1);
    }
  });

  it('lets each Swarm growth breathe on its own beat, never going dark', () => {
    const beats = [0, 0.5, 1, 1.5, 2, 2.5, 3].map((t) => pulseOf(t, 4));
    expect(Math.min(...beats)).toBeGreaterThanOrEqual(0.35);
    expect(Math.max(...beats)).toBeLessThanOrEqual(1);
    expect(pulseOf(1, 4)).not.toBe(pulseOf(1, 5));
  });

  it('shows a mineral patch full, half or low by what is left', () => {
    expect([patchFrame(1500, 1500), patchFrame(900, 1500), patchFrame(400, 1500), patchFrame(0, 1000)])
      .toEqual(['minerals_full', 'minerals_half', 'minerals_low', 'minerals_low']);
  });
});
