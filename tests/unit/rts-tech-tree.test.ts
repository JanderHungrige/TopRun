import { describe, expect, it } from 'vitest';
import { BUILDINGS, UNITS } from '../../src/data/rts/match-kinds';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { addBuilding, addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { hitFor } from '../../src/game/rts/match-combat';
import { issue } from '../../src/game/rts/match-orders';
import { power } from '../../src/game/rts/match-power';
import { stepMatch } from '../../src/game/rts/match-step';
import { weaponOf } from '../../src/game/rts/match-tech';

// The tech tree (doc 134): what needs what, research at the armoury and the lab, and its effects.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20 && !m.result; i++) stepMatch(m);
};

function rich(): Match {
  const m = makeMatch(SKIRMISH_MAP, 1);
  m.minerals[0] = 5000;
  m.fuel[0] = 5000;
  addBuilding(m, 0, 'generator', 24, 56, true);
  addBuilding(m, 0, 'generator', 27, 56, true);
  for (let i = 0; i < 5; i++) addUnit(m, 0, 'engineer', 12 + i, 49); // pioneer teams build (doc 167)
  return m;
}

const engineer = (m: Match): number => {
  const u = m.units.find((x) => x.side === 0 && x.kind === 'engineer' && x.order.type === 'idle');
  if (!u) throw new Error('setup');
  return u.id;
};

describe('The tech tree (doc 134)', () => {
  it('locks a building until what it needs stands, and again when that is lost', () => {
    const m = rich();
    const build = (kind: 'depot' | 'lab' | 'airfield' | 'tower', cx: number, cy: number): string | null =>
      issue(m, 0, { type: 'build', id: engineer(m), kind, cx, cy });
    expect(build('depot', 20, 40)).toBe('locked');
    addBuilding(m, 0, 'barracks', 30, 40, true);
    expect(build('depot', 20, 40)).toBeNull();
    expect(build('lab', 30, 46)).toBe('locked');
    addBuilding(m, 0, 'depot', 34, 46, true);
    expect(build('lab', 30, 46)).toBeNull(); // clear of the rock by the plateau (doc 187)
    expect(build('airfield', 26, 36)).toBe('locked');
    expect(build('tower', 16, 36)).toBe('locked');
    const armoury = addBuilding(m, 0, 'armoury', 36, 52, true);
    expect(build('tower', 16, 36)).toBeNull();
    armoury.hp = 0;
    run(m, 0.1);
    expect(build('tower', 24, 38)).toBe('locked'); // off the pioneers' way down the ramp (doc 187)
  });

  it('researches infantry weapons 1 for 100 + 75 in 50 s; level 2 needs a lab; one at a time', () => {
    const m = rich();
    const a = addBuilding(m, 0, 'armoury', 30, 40, true);
    const b = addBuilding(m, 0, 'armoury', 34, 40, true);
    expect(issue(m, 0, { type: 'research', id: a.id, kind: 'infantryWeapons' })).toBeNull();
    expect([m.minerals[0], m.fuel[0]]).toEqual([4900, 4925]);
    expect(issue(m, 0, { type: 'research', id: b.id, kind: 'infantryWeapons' })).toBe('queue');
    expect(issue(m, 0, { type: 'research', id: a.id, kind: 'vehicleArmour' })).toBe('queue');
    expect(issue(m, 0, { type: 'research', id: b.id, kind: 'ballistics' })).toBe('kind');
    run(m, 49);
    expect(m.levels[0].infantryWeapons).toBe(0);
    run(m, 1.1);
    expect(m.levels[0].infantryWeapons).toBe(1);
    expect(weaponOf(m, 0, 'rifleman').damage).toBe(UNITS.rifleman.weapon.damage + 1);
    const w = addUnit(m, 1, 'warrior', 0, 0);
    expect(hitFor(m, weaponOf(m, 0, 'rifleman'), w)).toBe(UNITS.rifleman.weapon.damage + 1 - UNITS.warrior.armour);
    expect(issue(m, 0, { type: 'research', id: a.id, kind: 'infantryWeapons' })).toBe('locked');
    addBuilding(m, 0, 'lab', 38, 40, true);
    expect(issue(m, 0, { type: 'research', id: a.id, kind: 'infantryWeapons' })).toBeNull();
  });

  it('armour levels soften blows on the commander, evolution hardens the aliens', () => {
    const m = rich();
    const r = addUnit(m, 0, 'rifleman', 0, 0);
    const t = addUnit(m, 0, 'tank', 2, 0);
    const blow = UNITS.warrior.weapon;
    const before = [hitFor(m, blow, r), hitFor(m, blow, t)];
    m.levels[0].infantryArmour = 1;
    m.levels[0].vehicleArmour = 1;
    expect([hitFor(m, blow, r), hitFor(m, blow, t)]).toEqual([(before[0] ?? 0) - 1, (before[1] ?? 0) - 1]);
    const w = addUnit(m, 1, 'warrior', 4, 0);
    m.levels[1].evolution = 2;
    expect(hitFor(m, UNITS.rifleman.weapon, w)).toBe(UNITS.rifleman.weapon.damage - UNITS.warrior.armour - 2);
  });

  it('ballistics gives a tank 7.5 range; fusion cells make a generator give 15', () => {
    const m = rich();
    const made = power(m, 0).made;
    m.levels[0].ballistics = 1;
    expect(weaponOf(m, 0, 'tank').range).toBe(7.5);
    expect(weaponOf(m, 0, 'rifleman').range).toBe(5);
    m.levels[0].fusion = 1;
    expect(power(m, 0).made).toBe(made + 2 * 5);
  });

  it('takes twice as long at half power; cancelling pays everything back', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    m.minerals[0] = 1000;
    m.fuel[0] = 1000;
    const a = addBuilding(m, 0, 'armoury', 30, 40, true);
    addBuilding(m, 0, 'lab', 34, 40, true);
    addBuilding(m, 0, 'barracks', 38, 40, true); // draws 2 + 3 + 2 = 7 against the HQ's 5
    expect(issue(m, 0, { type: 'research', id: a.id, kind: 'infantryArmour' })).toBeNull();
    run(m, 51);
    expect(m.levels[0].infantryArmour).toBe(0);
    expect(issue(m, 0, { type: 'cancelResearch', id: a.id })).toBeNull();
    expect([m.minerals[0], m.fuel[0]]).toEqual([1000, 1000]);
    expect(BUILDINGS.armoury.power + BUILDINGS.lab.power + BUILDINGS.barracks.power).toBe(-7);
  });
});
