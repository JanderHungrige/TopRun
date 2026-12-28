import { describe, expect, it } from 'vitest';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { FLARE_LIFE } from '../../src/game/rts/recon';
import { unitPose, working } from '../../src/render/rts/art-pose';
import { FLARE_TOP, flareHeight, flareLight, healLines, HIDDEN_ALPHA, roleFxOf, unitAlpha } from '../../src/render/rts/roles-look';
import { soundOf, STOMP_EVERY, stompDue } from '../../src/scenes/rts/match-events';

// How the new roles look and sound (doc 171): the flare's light, the heal line, the camouflage's opacity, the healer's
// working pose, the Stomper's footfalls.

function arena(fog = true): Match {
  const m = makeMatch(SKIRMISH_MAP, 1, { fog });
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
}

describe('The new roles drawn in code (doc 171)', () => {
  it('draws own hidden units at 45 % and the rest whole', () => {
    expect(unitAlpha({ hidden: true })).toBe(HIDDEN_ALPHA);
    expect(HIDDEN_ALPHA).toBe(0.45);
    expect(unitAlpha({ hidden: false })).toBe(1);
  });

  it('hangs a fresh flare high, sinks it as it burns and fades its light over the last second and a half', () => {
    expect(flareHeight(FLARE_LIFE)).toBe(FLARE_TOP);
    expect(flareHeight(FLARE_LIFE / 2)).toBeCloseTo(FLARE_TOP / 2);
    expect(flareHeight(0)).toBe(0);
    const full = flareLight(5, 0, 0);
    expect(full).toBeGreaterThan(0.15);
    expect(flareLight(0.75, 0, 0)).toBeCloseTo(full / 2, 2);
    expect(flareLight(0, 0, 0)).toBe(0);
  });

  it('shows the flare shot from the buggy to its point and the plus where a figure is back', () => {
    expect(roleFxOf({ type: 'flare', side: 0, x0: 10, y0: 20, x: 14, y: 12 })).toEqual({ kind: 'flareShot', ends: [10, 20, 14, 12] });
    expect(roleFxOf({ type: 'healed', side: 0, x: 3, y: 4 })).toEqual({ kind: 'healed', ends: [3, 4, 3, 4] });
    expect(roleFxOf({ type: 'death', side: 0, kind: 'rifleman', x: 3, y: 4, building: false, size: 1 })).toBeNull();
  });

  it('draws a heal line from a seen healer at work to its living patient, and none from one unseen', () => {
    const m = arena();
    const medic = addUnit(m, 0, 'medic', 20, 50);
    const rifle = addUnit(m, 0, 'rifleman', 21, 50);
    expect(healLines(m)).toEqual([]);
    medic.heals = rifle.id;
    m.seen[0].fill(0);
    expect(healLines(m)).toEqual([]);
    m.fog = false;
    expect(healLines(m).map((l) => [l.from.id, l.to.id])).toEqual([[medic.id, rifle.id]]);
    rifle.hp = 0;
    expect(healLines(m)).toEqual([]);
  });

  it('kneels a healer at work and stands it when it heals no one', () => {
    const m = arena(false);
    const medic = addUnit(m, 0, 'medic', 20, 50);
    expect(working(medic)).toBe(false);
    expect(unitPose(medic, 1)).toBe('stand');
    medic.heals = 99;
    expect(working(medic)).toBe(true);
    expect(['act0', 'act1']).toContain(unitPose(medic, 1));
  });
});

describe('The new roles heard (doc 171)', () => {
  it('pops a flare and chimes when a figure is back, where the commander sees it', () => {
    expect(soundOf({ type: 'flare', side: 0, x0: 1, y0: 1, x: 2, y: 2 }, true)).toBe('flare');
    expect(soundOf({ type: 'healed', side: 0, x: 1, y: 1 }, true)).toBe('healed');
    expect(soundOf({ type: 'healed', side: 0, x: 1, y: 1 }, false)).toBeNull();
  });

  it('sounds a footfall while a seen Stomper walks, at most every STOMP_EVERY seconds', () => {
    const m = arena(false);
    const s = addUnit(m, 0, 'stomper', 20, 50);
    m.time = 10;
    expect(stompDue(m, -Infinity)).toBe(false);
    s.moving = true;
    expect(stompDue(m, -Infinity)).toBe(true);
    expect(stompDue(m, 10 - STOMP_EVERY / 2)).toBe(false);
    expect(stompDue(m, 10 - STOMP_EVERY)).toBe(true);
    const tank = arena(false);
    addUnit(tank, 0, 'tank', 20, 50).moving = true;
    expect(stompDue(tank, -Infinity)).toBe(false);
  });
});
