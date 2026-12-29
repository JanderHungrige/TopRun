import { describe, expect, it } from 'vitest';
import { FAMILY, buildsOf, familyOfKind, mainKind } from '../../src/data/rts/families';
import { UNITS } from '../../src/data/rts/match-kinds';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { makeMatch } from '../../src/game/rts/match';
import { issue } from '../../src/game/rts/match-orders';
import { stepMatch } from '../../src/game/rts/match-step';

// Enemy families (doc 154): side 1 is one family a match, its main building, worker and builds by family; the Swarm
// stays the default.

describe('Enemy families (doc 154)', () => {
  it('a Warpack match starts with a war camp and scavengers; with no family the Swarm', () => {
    const w = makeMatch(SKIRMISH_MAP, 1, { family: 'warpack' });
    expect(w.family).toBe('warpack');
    expect(w.buildings.filter((b) => b.side === 1).map((b) => b.kind)).toEqual(['camp']);
    expect(new Set(w.units.filter((u) => u.side === 1).map((u) => u.kind))).toEqual(new Set(['scav']));
    const s = makeMatch(SKIRMISH_MAP, 1);
    expect(s.family).toBe('swarm');
    expect(s.buildings.filter((b) => b.side === 1).map((b) => b.kind)).toEqual(['hive']);
    expect(mainKind(w, 0)).toBe('hq');
    expect(mainKind(w, 1)).toBe('camp');
    expect(mainKind(s, 1)).toBe('hive');
  });

  it('destroying the war camp wins a Warpack match', () => {
    const m = makeMatch(SKIRMISH_MAP, 1, { family: 'warpack' });
    const camp = m.buildings.find((b) => b.kind === 'camp');
    if (!camp) throw new Error('no camp');
    camp.hp = 0;
    stepMatch(m);
    expect(m.result).toBe('won');
  });

  it('a scav may start a pit but not a nest; a drone a nest but not a pit', () => {
    const w = makeMatch(SKIRMISH_MAP, 1, { family: 'warpack' });
    w.minerals[1] = 1000;
    const scav = w.units.find((u) => u.side === 1);
    if (!scav) throw new Error('no scav');
    expect(issue(w, 1, { type: 'build', id: scav.id, kind: 'nest', cx: 44, cy: 21 })).toBe('kind');
    expect(issue(w, 1, { type: 'build', id: scav.id, kind: 'pit', cx: 44, cy: 21 })).toBeNull();
    const s = makeMatch(SKIRMISH_MAP, 1);
    s.minerals[1] = 1000;
    const drone = s.units.find((u) => u.side === 1);
    if (!drone) throw new Error('no drone');
    expect(issue(s, 1, { type: 'build', id: drone.id, kind: 'pit', cx: 44, cy: 21 })).toBe('kind');
    expect(issue(s, 1, { type: 'build', id: drone.id, kind: 'nest', cx: 44, cy: 21 })).toBeNull();
  });

  it('every enemy unit belongs to exactly one family, trained in a building that family builds', () => {
    for (const [kind, u] of Object.entries(UNITS)) {
      if (u.side === 0) continue;
      const f = familyOfKind(kind as keyof typeof UNITS);
      expect(f, kind).not.toBeNull();
      if (!f) continue;
      expect([...FAMILY[f].builds], kind).toContain(u.madeBy);
    }
    expect(buildsOf({ family: 'warpack' }, 1)).toEqual(['pit', 'yard', 'camp', 'redoubt', 'skyhook']);
  });
});
