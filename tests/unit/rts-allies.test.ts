import { describe, expect, it } from 'vitest';
import { FAMILIES, FAMILY, familyOfBuilding, familyOfKind, type Family } from '../../src/data/rts/families';
import { MAPS } from '../../src/data/rts/maps';
import { BUILDINGS, UNITS, type BuildingKind, type UnitKind } from '../../src/data/rts/match-kinds';
import { CAMP_SUPPLY, enemies, enemyMains, mineUnit, useCamp } from '../../src/game/rts/allies';
import { mainOf, unitsOf } from '../../src/game/rts/brain-kit';
import { cryDamage, storming } from '../../src/game/rts/cry-state';
import { enemyBrains } from '../../src/game/rts/enemy-brain';
import { addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { supply } from '../../src/game/rts/match-power';
import { tickMatch } from '../../src/game/rts/match-step';

// Two enemy families allied against the commander (doc 261): one side, two camps, two purses, two brains.

const both = (seed = 1): Match => makeMatch(MAPS.cause, seed, { family: 'warpack', ally: 'steward' });

describe('Whose is what (doc 261)', () => {
  it('every enemy kind is one family\'s, the commander\'s nobody\'s', () => {
    for (const f of FAMILIES) {
      for (const k of FAMILY[f].units) expect(familyOfKind(k), k).toBe(f);
      for (const k of FAMILY[f].builds) expect(familyOfBuilding(k), k).toBe(f);
    }
    expect(familyOfBuilding('rift')).toBe('steward');
    for (const k of Object.keys(UNITS) as UnitKind[]) if (UNITS[k].side === 0) expect(familyOfKind(k), k).toBeNull();
    for (const k of Object.keys(BUILDINGS) as BuildingKind[]) if (BUILDINGS[k].side === 1 && k !== 'cocoon') expect(familyOfBuilding(k), k).not.toBeNull();
    expect(familyOfBuilding('cocoon')).toBeNull(); // the frozen nests lie there for nobody (doc 269)
  });
});

describe('Two camps (doc 261)', () => {
  it('start each with its own main, workers and purse', () => {
    const m = both();
    expect(enemies(m)).toEqual(['warpack', 'steward']);
    expect(enemyMains(m).map((b) => b.kind).sort()).toEqual(['beacon', 'camp']);
    expect(m.camps.map((c) => [c.family, c.minerals])).toEqual([['warpack', MAPS.cause.minerals], ['steward', MAPS.cause.minerals]]);
    for (const c of m.camps) expect(m.units.filter((u) => familyOfKind(u.kind) === c.family)).toHaveLength(MAPS.cause.workers);
    const alone = makeMatch(MAPS.cause, 1, { family: 'warpack' });
    expect([alone.camps, enemies(alone)]).toEqual([[], ['warpack']]);
  });

  it('a purse is its camp\'s: what the turn changes stays with the family whose turn it was', () => {
    const m = both();
    m.minerals[1] = 1000;
    useCamp(m, 1);
    expect([m.family, m.minerals[1]]).toEqual(['steward', MAPS.cause.minerals]);
    m.fuel[1] = 55;
    useCamp(m, 0);
    expect([m.family, m.minerals[1], m.fuel[1]]).toEqual(['warpack', 1000, 0]);
    useCamp(m, 1);
    expect(m.fuel[1]).toBe(55);
  });

  it('what a worker brings reaches its own family only', () => {
    const m = both();
    const scav = m.units.find((u) => u.kind === FAMILY.warpack.worker)!;
    const p = m.patches.reduce((a, b) => (Math.hypot(a.x - scav.x, a.y - scav.y) < Math.hypot(b.x - scav.x, b.y - scav.y) ? a : b));
    scav.order = { type: 'gather', patch: p.id, phase: 'go', t: 0 } as typeof scav.order;
    for (let i = 0; i < 400; i++) tickMatch(m, []);
    const purse = (f: Family): number => {
      useCamp(m, m.camps.findIndex((c) => c.family === f));
      return m.minerals[1];
    };
    expect(purse('warpack')).toBeGreaterThan(MAPS.cause.minerals);
    expect(purse('steward')).toBe(MAPS.cause.minerals);
  });

  it('counts supply a camp each, 70 at most; the commander\'s stays 100', () => {
    const m = both();
    for (let i = 0; i < 8; i++) addUnit(m, 1, 'gunner', 5 + i, 30);
    useCamp(m, 1);
    const stewards = supply(m, 1).used;
    useCamp(m, 0);
    expect(supply(m, 1).used).toBeGreaterThan(stewards);
    expect(supply(m, 1).cap).toBeLessThanOrEqual(CAMP_SUPPLY);
    expect(unitsOf(m, 1).every((u) => mineUnit(m, 1, u.kind) && familyOfKind(u.kind) === 'warpack')).toBe(true);
  });

  it('is won only when both mains are down; the first one\'s fall is news, and its camp fights on by its ally\'s', () => {
    const m = both();
    const camp = enemyMains(m).find((b) => b.kind === 'camp')!;
    camp.hp = 0;
    tickMatch(m, []);
    expect(m.events.filter((e) => e.type === 'campFell').map((e) => e.type === 'campFell' && e.family)).toEqual(['warpack']);
    expect(m.result).toBeNull();
    useCamp(m, 0);
    expect(mainOf(m, 1)?.kind).toBe('beacon');
    enemyMains(m)[0]!.hp = 0;
    tickMatch(m, []);
    expect(m.events.some((e) => e.type === 'campFell')).toBe(false);
    expect(m.result).toBe('won');
  });

  it('the Warpacks\' storm carries the Warpacks alone', () => {
    const m = both();
    const steward = FAMILY.steward.units.find((k) => !UNITS[k].worker)!;
    const [a, b] = [addUnit(m, 1, 'gunner', 30, 30), addUnit(m, 1, steward, 32, 30)];
    m.cry.storm = 5;
    expect(storming(m, 1)).toBe(true);
    expect([cryDamage(m, a) > 1, cryDamage(m, b)]).toEqual([true, 1]);
  });

  it('both brains build and send fighters over eight minutes, each only its own', () => {
    const m = both(3);
    const brains = enemyBrains('warpack', 'steward', () => 'normal');
    expect(brains).toHaveLength(2);
    const built = new Set<string>();
    for (let i = 0; i < 20 * 480 && !m.result; i++) {
      tickMatch(m, brains);
      for (const e of m.events) {
        if (e.type === 'built' && e.side === 1) built.add(familyOfBuilding(e.kind) ?? '?');
      }
    }
    expect([...built].sort()).toEqual(['steward', 'warpack']);
    const fighters = new Set(m.units.filter((u) => u.side === 1 && !UNITS[u.kind].worker).map((u) => familyOfKind(u.kind)));
    expect(m.result === 'lost' || fighters.size === 2, `${m.result} ${[...fighters].join()}`).toBe(true);
    expect(m.stats.trained[1]).toBeGreaterThan(20);
  }, 30_000); // eight minutes of two camps: 2.3 s here, over 5 s on the CI runner
});
