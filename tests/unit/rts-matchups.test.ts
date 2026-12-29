import { describe, expect, it } from 'vitest';
import { FAMILY } from '../../src/data/rts/families';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { UNITS } from '../../src/data/rts/match-kinds';
import { missionOf } from '../../src/data/rts/missions';
import { makeMatch } from '../../src/game/rts/match';
import { adviceFor, beatenBy, NAMED, noteMet, strongAgainst, weakAgainst, type Met } from '../../src/game/rts/matchups';
import { makeMissionMatch } from '../../src/game/rts/mission';

// What beats what, as the panel tells it (doc 231).

describe('Matchups (doc 231)', () => {
  const packs = makeMatch(SKIRMISH_MAP, 1, { family: 'warpack' });

  it('names only the family on this map and at most three kinds', () => {
    for (const k of ['tank', 'rifleman', 'rocket', 'stomper', 'flakTank'] as const) {
      for (const list of [strongAgainst(packs, k), weakAgainst(packs, k)]) {
        expect(list.length).toBeLessThanOrEqual(NAMED);
        expect(list.every((x) => FAMILY.warpack.units.includes(x))).toBe(true);
      }
    }
    expect(strongAgainst(packs, 'tank')).toContain('brawler');
    expect(weakAgainst(packs, 'tank')).toContain('lobber');
  });

  it('names hard counters first', () => {
    expect(beatenBy(packs, 'kite')[0]).not.toBe('rocket');
  });

  it('leaves out what a mission does not allow yet', () => {
    const early = makeMissionMatch(missionOf('c1m2'), 1);
    expect(beatenBy(early, 'gunner')).not.toContain('tank');
    expect(beatenBy(packs, 'gunner')).toContain('tank');
  });

  it('has an answer for every unit of every family in a free match', () => {
    for (const family of ['swarm', 'warpack', 'steward'] as const) {
      const m = makeMatch(SKIRMISH_MAP, 1, { family });
      expect(FAMILY[family].units.filter((k) => !UNITS[k].worker && beatenBy(m, k).length === 0)).toEqual([]);
    }
  });

  it('advises against the weightiest enemy met that this building can answer', () => {
    const met: Met = new Map();
    expect(adviceFor(packs, ['rifleman', 'rocket'], met)).toBeNull();
    noteMet(met, ['scav', 'scav', 'lobber', 'walker', 'walker']);
    expect(met.has('scav')).toBe(false);
    expect(adviceFor(packs, ['rifleman', 'rocket'], met)).toEqual({ foe: 'walker', best: ['rocket'] });
    noteMet(met, ['lobber']);
    expect(met.get('walker')).toBe(2 * (UNITS.walker.cost + UNITS.walker.fuel));
  });
});
