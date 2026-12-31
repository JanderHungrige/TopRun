import { describe, expect, it } from 'vitest';
import { MAPS } from '../../src/data/rts/maps';
import { updateVision } from '../../src/game/rts/fog';
import { COLUMN, DUST_SEEN, plumesOf } from '../../src/game/rts/horizon';
import { addUnit, makeMatch, type Match, type Unit } from '../../src/game/rts/match';

// Dust on the horizon (doc 260): a marching column in the fog raises a plume, seen from far off; it changes nothing.

function match(): Match {
  const m = makeMatch(MAPS.longgrass, 1);
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
}
const column = (m: Match, x: number, y: number, n: number): Unit[] => {
  const us = Array.from({ length: n }, (_, i) => addUnit(m, 1, 'gunner', x + (i % 3), y + Math.floor(i / 3)));
  for (const u of us) u.order = { type: 'move', group: 1, attack: true } as Unit['order'];
  updateVision(m);
  return us;
};

describe('Dust on the horizon (doc 260)', () => {
  it('four that march raise a plume round their middle, three none, standing ones none', () => {
    const m = match();
    const us = column(m, 22, 43, COLUMN);
    expect(plumesOf(m).map((p) => p.n)).toEqual([4]);
    expect(plumesOf(m)[0]!.x).toBeCloseTo(us.reduce((s, u) => s + u.x, 0) / 4, 5);
    us[0]!.order = { type: 'idle' };
    expect(plumesOf(m)).toEqual([]);
  });

  it('two columns apart are two plumes; one in sight, too far off or in a world without wind is none', () => {
    const m = match();
    addUnit(m, 0, 'rifleman', 20, 56);
    column(m, 18, 43, 4);
    column(m, 32, 43, 5);
    expect(plumesOf(m).map((p) => p.n)).toEqual([4, 5]);
    const far = match();
    column(far, 56, 20, 6);
    expect(plumesOf(far)).toEqual([]);
    expect(DUST_SEEN).toBeLessThan(48);
    addUnit(m, 0, 'buggy', 19, 46);
    updateVision(m);
    expect(plumesOf(m).map((p) => p.n)).toEqual([5]);
    m.wind = null;
    expect(plumesOf(m)).toEqual([]);
  });
});
