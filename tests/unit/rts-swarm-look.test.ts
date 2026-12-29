import { describe, expect, it } from 'vitest';
import { UNITS } from '../../src/data/rts/match-kinds';
import { SWARM_UNITS } from '../../src/data/rts/swarm-kinds';
import { BROOD_LIFE, isBroodFx } from '../../src/render/rts/brood-fx';
import { soundOf } from '../../src/scenes/rts/match-events';

// Wave 18's Swarm shots (doc 212): the five new looks are brood effects, brief; the burster's blast is heard where it
// is seen, the spines, webs, acid and drops are silent; each armed creature of the eleven uses one of them.

const NEW = ['burster', 'quill', 'delver', 'spinner', 'borer', 'maw', 'thorn', 'drifter'] as const;

describe("Wave 18's Swarm shots (doc 212)", () => {
  it('draws the five new shots briefly', () => {
    for (const k of ['burst', 'spine', 'web', 'bore', 'drip']) expect(isBroodFx(k), k).toBe(true);
    expect(isBroodFx('beam')).toBe(false);
    for (const life of Object.values(BROOD_LIFE)) expect(life).toBeLessThanOrEqual(0.5);
  });

  it('sounds the burster\'s blast where seen; spines, webs, acid and drops are silent', () => {
    const shot = { type: 'shot', side: 1, look: 'burst', x0: 1, y0: 1, x1: 2, y1: 2, n: 1 } as const;
    expect([soundOf(shot, true), soundOf(shot, false)]).toEqual(['explosionSmall', null]);
    for (const look of ['spine', 'web', 'bore', 'drip'] as const) expect(soundOf({ ...shot, look }, true), look).toBeNull();
  });

  it('gives each armed newcomer but the maw a brood look; the maw bites like the warrior', () => {
    for (const k of NEW.filter((n) => n !== 'maw')) expect(isBroodFx(UNITS[k].weapon.look), k).toBe(true);
    expect(UNITS.maw.weapon.look).toBe(UNITS.warrior.weapon.look);
    expect(Object.keys(SWARM_UNITS)).toEqual(expect.arrayContaining([...NEW, 'nurse', 'feeler', 'bearer']));
  });
});
