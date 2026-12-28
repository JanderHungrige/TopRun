import { describe, expect, it } from 'vitest';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import type { Family } from '../../src/data/rts/families';
import { escortHealers, roleUnit, spot } from '../../src/game/rts/bot-roles';
import { addBuilding, addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { stepMatch } from '../../src/game/rts/match-step';

// The commander bot's roles (doc 172): what the barracks and the depot train first, the healers kept behind the army,
// the buggy's flares for the artillery.

function arena(family: Family = 'swarm', fog = true): Match {
  const m = makeMatch(SKIRMISH_MAP, 1, { fog, family });
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
}
const many = (m: Match, kind: 'rifleman' | 'tank' | 'artillery', n: number): void => {
  for (let i = 0; i < n; i++) addUnit(m, 0, kind, 20 + i, 50);
};

describe('The commander bot plays the new roles (doc 172)', () => {
  it('trains a medic team for every four squads, and snipers only against the Swarm once the armoury stands', () => {
    const m = arena();
    const barracks = addBuilding(m, 0, 'barracks', 20, 55, true);
    many(m, 'rifleman', 3);
    expect(roleUnit(m, barracks, true)).toBeNull();
    many(m, 'rifleman', 1);
    expect(roleUnit(m, barracks, true)).toBe('medic');
    addUnit(m, 0, 'medic', 30, 50);
    expect(roleUnit(m, barracks, true)).toBeNull();
    addBuilding(m, 0, 'armoury', 26, 55, true);
    expect(roleUnit(m, barracks, true)).toBe('sniper');
    expect(roleUnit(m, barracks, false)).toBeNull();
    const packs = arena('warpack');
    const b2 = addBuilding(packs, 0, 'barracks', 20, 55, true);
    addBuilding(packs, 0, 'armoury', 26, 55, true);
    many(packs, 'rifleman', 4);
    addUnit(packs, 0, 'medic', 30, 50);
    expect(roleUnit(packs, b2, true)).toBeNull();
  });

  it('the depot trains an ambulance after two tanks, a buggy for the artillery, then one Stomper (two late)', () => {
    const m = arena();
    const depot = addBuilding(m, 0, 'depot', 20, 55, true);
    many(m, 'tank', 2);
    expect(roleUnit(m, depot, false)).toBe('ambulance');
    addUnit(m, 0, 'ambulance', 30, 50);
    expect(roleUnit(m, depot, true)).toBeNull();
    many(m, 'artillery', 1);
    expect(roleUnit(m, depot, true)).toBe('buggy');
    addUnit(m, 0, 'buggy', 30, 52);
    expect(roleUnit(m, depot, true)).toBeNull();
    addBuilding(m, 0, 'lab', 26, 55, true);
    addBuilding(m, 0, 'armoury', 32, 55, true);
    expect(roleUnit(m, depot, true)).toBe('stomper');
    addUnit(m, 0, 'stomper', 34, 50);
    expect(roleUnit(m, depot, true)).toBeNull();
    m.time = 18 * 60;
    expect(roleUnit(m, depot, true)).toBe('stomper');
  });

  it('a healer far from the army walks back to its middle; one at work stays', () => {
    const m = arena();
    many(m, 'rifleman', 3);
    const far = addUnit(m, 0, 'ambulance', 40, 30);
    const busy = addUnit(m, 0, 'medic', 40, 32);
    busy.heals = 1;
    escortHealers(m);
    expect(far.order.type).toBe('move');
    expect(busy.order.type).toBe('idle');
    for (let i = 0; i < 20 * 20; i++) stepMatch(m);
    expect(Math.hypot(far.x - 21, far.y - 50)).toBeLessThan(5);
  });

  it('a ready buggy near the artillery fires a flare on a remembered building in the fog, and not when it waits', () => {
    const m = arena();
    const nest = addBuilding(m, 1, 'nest', 29, 37, true);
    m.memory[0].set(nest.id, { ...nest, queue: [], rally: null });
    many(m, 'artillery', 1);
    const buggy = addUnit(m, 0, 'buggy', 28, 48);
    spot(m);
    expect(m.flares).toHaveLength(1);
    expect(Math.hypot((m.flares[0]?.x ?? 0) - nest.x, (m.flares[0]?.y ?? 0) - nest.y)).toBeLessThan(0.01);
    expect(buggy.charge).toBeGreaterThan(0);
    spot(m);
    expect(m.flares).toHaveLength(1);
  });

  it('without artillery the buggy keeps its flare', () => {
    const m = arena();
    const nest = addBuilding(m, 1, 'nest', 29, 37, true);
    m.memory[0].set(nest.id, { ...nest, queue: [], rally: null });
    addUnit(m, 0, 'buggy', 28, 48);
    spot(m);
    expect(m.flares).toHaveLength(0);
  });
});
