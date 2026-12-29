import { describe, expect, it } from 'vitest';
import { FAMILY, familyOfKind } from '../../src/data/rts/families';
import { BUILDINGS, UNITS } from '../../src/data/rts/match-kinds';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { NEEDS } from '../../src/data/rts/research';
import { addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { missing } from '../../src/game/rts/match-tech';
import { stepMatch } from '../../src/game/rts/match-step';
import { putIdleToWork } from '../../src/game/rts/brain-kit';

// The Stewards (doc 160): the family, its units and buildings, ascension, and gleaners mining into the beacon.

const run = (m: Match, seconds: number, brain?: (m: Match) => unknown): void => {
  for (let i = 0; i < seconds * 20 && !m.result; i++) {
    m.events.length = 0;
    brain?.(m);
    stepMatch(m);
  }
};
const KINDS = ['gleaner', 'lancer', 'seer', 'caller', 'skimmer', 'bulwark'] as const;

describe('Stewards (doc 160)', () => {
  it('names its beacon, gleaner and buildings, and owns its units', () => {
    const f = FAMILY.steward;
    expect([f.main, f.worker, f.tier, f.flier]).toEqual(['beacon', 'gleaner', 'ascension', 'skimmer']);
    expect(f.builds).toEqual(['chamber', 'spire', 'cradle', 'renewal', 'beacon', 'ward', 'corona']);
    expect(f.glows).toBe(true);
    for (const k of KINDS) {
      expect(familyOfKind(k)).toBe('steward');
      expect(UNITS[k].side).toBe(1);
      expect(BUILDINGS[UNITS[k].madeBy].trains).toContain(k);
      expect(UNITS[k].shield ?? 0).toBeGreaterThan(0);
      expect(UNITS[k].metal ?? false).toBe(false);
    }
    expect(UNITS.skimmer.air).toBe(true);
    expect(UNITS.lancer.weapon.look).toBe('beam');
    expect(UNITS.seer.weapon.look).toBe('orb');
  });

  it('ascension 1 unlocks the seer, caller, cradle and renewal gate; level 2 the bulwark', () => {
    for (const k of ['seer', 'caller', 'cradle', 'renewal'] as const) expect(NEEDS[k]).toEqual({ research: 'ascension', level: 1 });
    expect(NEEDS.bulwark).toEqual({ research: 'ascension', level: 2 });
    const m = makeMatch(SKIRMISH_MAP, 1, { family: 'steward' });
    expect(missing(m, 1, 'seer')).not.toBeNull();
    m.levels[1].ascension = 1;
    expect(missing(m, 1, 'seer')).toBeNull();
    expect(missing(m, 1, 'bulwark')).not.toBeNull();
    m.levels[1].ascension = 2;
    expect(missing(m, 1, 'bulwark')).toBeNull();
  });

  it('starts with a beacon and five gleaners that mine minerals into it', () => {
    const m = makeMatch(SKIRMISH_MAP, 1, { family: 'steward' });
    expect(m.buildings.filter((b) => b.side === 1).map((b) => b.kind)).toEqual(['beacon']);
    expect(m.units.filter((u) => u.side === 1).map((u) => u.kind)).toEqual(Array(5).fill('gleaner'));
    const start = m.minerals[1];
    run(m, 60, (mm) => mm.tick % 20 === 7 && putIdleToWork(mm, 1));
    expect(m.minerals[1]).toBeGreaterThan(start + 100);
  });

  it('a fallen Steward leaves no wreck', () => {
    const m = makeMatch(SKIRMISH_MAP, 1, { family: 'steward', fog: false });
    const wrecks = m.wrecks.length;
    const lancer = addUnit(m, 1, 'lancer', 30, 30);
    lancer.hp = 0;
    run(m, 0.1);
    expect(m.units).not.toContain(lancer);
    expect(m.wrecks.length).toBe(wrecks);
  });
});
