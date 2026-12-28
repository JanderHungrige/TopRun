import type { MatchMap } from '../../src/data/rts/match-map';
import { makeMatch, type Match } from '../../src/game/rts/match';
import { stepMatch } from '../../src/game/rts/match-step';

// A small map with every kind of ground (docs 184, 185): a plateau (4–15, level 1) with a ramp in its south cliff
// (x 9–11), a canyon down x 20–23 with a bridge across rows 12–14, a river across rows 26–28 with a ford at x 5–7.

export const HILL: MatchMap = {
  id: 'dunes',
  cells: 32,
  rocks: [],
  terrain: {
    plateaus: [{ rect: [4, 4, 15, 15], level: 1 }],
    ramps: [[9, 15, 11, 15]],
    canyons: [[20, 0, 23, 24]],
    rivers: [[0, 26, 31, 28]],
    fords: [[5, 26, 7, 28]],
    bridges: [{ rect: [20, 12, 23, 14], along: 'ew' }],
  },
  patches: [],
  vents: [],
  starts: { 0: { cx: 1, cy: 18 }, 1: { cx: 27, cy: 1 } },
  workers: 0,
  minerals: 1000,
};

export function hill(fog = true): Match {
  const m = makeMatch(HILL, 1, { fog });
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
}

export const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < Math.max(1, seconds * 20) && !m.result; i++) stepMatch(m);
};
