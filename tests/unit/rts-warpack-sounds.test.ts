import { describe, expect, it } from 'vitest';
import { HEAVY, lowestHz, thumpCount } from '../../src/core/sfx-recipes';
import { soundOf } from '../../src/scenes/rts/match-events';

// The Warpacks' sounds (docs 159, 202): the storm roars wherever it is, a ringleader's fall and a barrel blast only
// where the commander sees them, and wave 16's bombs and hurled chunks too (the Stewards' sounds:
// rts-steward-look.test.ts).

describe('Warpack sounds (doc 159)', () => {
  it('roars at every storm, shouts and blasts only where seen', () => {
    expect(soundOf({ type: 'storm', side: 1 }, false)).toBe('roar');
    expect(soundOf({ type: 'broke', side: 1, x: 3, y: 4, n: 2 }, true)).toBe('shout');
    expect(soundOf({ type: 'broke', side: 1, x: 3, y: 4, n: 2 }, false)).toBeNull();
    const blast = { type: 'shot', side: 1, look: 'blast', x0: 1, y0: 1, x1: 1, y1: 1, n: 1 } as const;
    expect([soundOf(blast, true), soundOf(blast, false)]).toEqual(['barrel', null]);
    expect(soundOf({ ...blast, look: 'charge' }, true)).toBeNull();
  });

  it("sounds wave 16's heavy shots where seen: the bomb as a barrel blast, the hurl as a mortar; slugs and harpoons clatter (docs 202, 233)", () => {
    const shot = { type: 'shot', side: 1, look: 'bomb', x0: 1, y0: 1, x1: 1, y1: 1, n: 1 } as const;
    expect([soundOf(shot, true), soundOf(shot, false)]).toEqual(['barrel', null]);
    expect(soundOf({ ...shot, look: 'hurl' }, true)).toBe('mortar');
    expect([soundOf({ ...shot, look: 'slug' }, true), soundOf({ ...shot, look: 'harpoon' }, true)]).toEqual(['slugs', 'slugs']);
  });

  it('gives the roar and the blast a bass punch on the impact bus', () => {
    for (const name of ['roar', 'barrel'] as const) {
      expect([HEAVY.has(name), thumpCount(name) >= 1, lowestHz(name) <= 90], name).toEqual([true, true, true]);
    }
  });
});
