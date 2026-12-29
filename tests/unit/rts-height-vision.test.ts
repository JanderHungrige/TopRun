import { describe, expect, it } from 'vitest';
import { seesThing, spotted, updateVision } from '../../src/game/rts/fog';
import { addBuilding, addUnit } from '../../src/game/rts/match';
import { REVEAL } from '../../src/game/rts/terrain';
import { hill, run } from './rts-terrain-kit';

// The high ground (doc 184): the low ground cannot see up unless a unit of its own is on top, a flier is over it or a
// flare lights it; firing down gives the shooter away.

describe('Height terrain: the high ground (doc 184)', () => {
  it('a squad below does not see a squad on top, which sees it', () => {
    const m = hill();
    const low = addUnit(m, 0, 'rifleman', 10.5, 17.5);
    const top = addUnit(m, 1, 'rifleman', 10.5, 12.5);
    updateVision(m);
    expect(seesThing(m, 0, top)).toBe(false);
    expect(seesThing(m, 1, low)).toBe(true);
    expect(spotted(m, 0, top.x, top.y)).toBe(false);
  });

  it('a unit of its own on top, a flier over it or a flare shows the top to the low ground', () => {
    for (const how of ['scout', 'flier', 'flare'] as const) {
      const m = hill();
      addUnit(m, 0, 'rifleman', 10.5, 17.5);
      const top = addUnit(m, 1, 'rifleman', 10.5, 12.5);
      if (how === 'scout') addUnit(m, 0, 'rifleman', 7.5, 7.5);
      if (how === 'flier') addUnit(m, 0, 'gunship', 10.5, 18.5);
      if (how === 'flare') m.flares.push({ side: 0, x: 10.5, y: 11.5, left: 10 });
      updateVision(m);
      expect(seesThing(m, 0, top), how).toBe(true);
    }
  });

  it('a building on top is not seen from below', () => {
    const m = hill();
    addUnit(m, 0, 'rifleman', 10.5, 18.5);
    const nest = addBuilding(m, 1, 'nest', 8, 11, true);
    updateVision(m);
    expect(seesThing(m, 0, nest)).toBe(false);
  });

  it('firing down shows the shooter for two seconds, and the squad below fires back', () => {
    const m = hill();
    const low = addUnit(m, 0, 'rifleman', 10.5, 17.2);
    const top = addUnit(m, 1, 'rifleman', 10.5, 13.2);
    low.order = { type: 'stop' };
    top.order = { type: 'stop' };
    const full = low.hp;
    run(m, 0.6);
    expect(low.hp).toBeLessThan(full);
    expect(m.ground.reveals.some((r) => r.id === top.id && r.side === 0)).toBe(true);
    run(m, 0.3);
    expect(seesThing(m, 0, top)).toBe(true);
    const hp = top.hp;
    run(m, 1.5);
    expect(top.hp).toBeLessThan(hp);
  });

  it('a reveal runs out once the shooting stops', () => {
    const m = hill();
    const top = addUnit(m, 1, 'rifleman', 10.5, 12.5);
    m.ground.reveals.push({ id: top.id, side: 0, t: REVEAL });
    run(m, 0.3);
    expect(seesThing(m, 0, top)).toBe(true);
    run(m, REVEAL + 0.3);
    expect(m.ground.reveals).toEqual([]);
    expect(seesThing(m, 0, top)).toBe(false);
  });
});
