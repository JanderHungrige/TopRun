import type { MatchMap, Terrain } from '../../src/data/rts/match-map';
import { terrain } from '../../src/data/rts/terrain-kit';
import { addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import type { MatchOptions } from '../../src/game/rts/match-options';
import { stepMatch } from '../../src/game/rts/match-step';

// A small winter map for the tests of docs 267–269: open snow, the commander's post top left, the enemy's top right.

export const snow = (t: Partial<Terrain> = {}, more: Partial<MatchMap> = {}): MatchMap => ({
  id: 'dunes', world: 'winter', cells: 64, rocks: [], terrain: terrain(t), patches: [], vents: [],
  starts: { 0: { cx: 1, cy: 1 }, 1: { cx: 60, cy: 1 } }, workers: 0, minerals: 1000, degrees: -10, ...more,
});

/** A match on it with nobody on the field yet and no fog. */
export function winter(map: MatchMap = snow(), seed = 1, opts: MatchOptions = {}): Match {
  const m = makeMatch(map, seed, { fog: false, ...opts });
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
}

export const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < Math.round(seconds * 20) && !m.result; i++) stepMatch(m);
};

export const put = (m: Match, side: 0 | 1, kind: Parameters<typeof addUnit>[2], x: number, y: number): ReturnType<typeof addUnit> => addUnit(m, side, kind, x, y);
