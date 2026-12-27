import { describe, expect, it } from 'vitest';
import { UNITS } from '../../src/data/rts/match-kinds';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { BOT_PASSIVE, commanderBot } from '../../src/game/rts/bot-commander';
import { hiveBrain } from '../../src/game/rts/hive-ai';
import { addBuilding, addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { hitFor } from '../../src/game/rts/match-combat';
import { issue } from '../../src/game/rts/match-orders';
import { stepMatch, tickMatch } from '../../src/game/rts/match-step';
import { armourOf, weaponOf } from '../../src/game/rts/match-tech';

// Alien tiers (doc 136): the hive evolves twice; carapace; brutes and gliders, then bombards.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20 && !m.result; i++) stepMatch(m);
};
/** An empty skirmish map; range tests turn the fog off (spotting is doc 139's, tested in rts-fog). */
const arena = (fog = true): Match => {
  const m = makeMatch(SKIRMISH_MAP, 1, { fog });
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
};

describe('Alien tiers (doc 136)', () => {
  it('a nest trains brutes only after evolution 1 and bombards after evolution 2', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    m.minerals[1] = 2000;
    m.fuel[1] = 2000;
    const nest = addBuilding(m, 1, 'nest', 40, 14, true);
    const hive = m.buildings.find((b) => b.kind === 'hive');
    if (!hive) throw new Error('setup');
    expect(issue(m, 1, { type: 'train', id: nest.id, kind: 'brute' })).toBe('locked');
    expect(issue(m, 1, { type: 'train', id: nest.id, kind: 'glider' })).toBe('locked');
    expect(issue(m, 1, { type: 'research', id: hive.id, kind: 'evolution' })).toBeNull();
    run(m, 61);
    expect(m.levels[1].evolution).toBe(1);
    expect(issue(m, 1, { type: 'train', id: nest.id, kind: 'brute' })).toBeNull();
    expect(issue(m, 1, { type: 'train', id: nest.id, kind: 'bombard' })).toBe('locked');
    expect(issue(m, 1, { type: 'research', id: hive.id, kind: 'evolution' })).toBeNull();
    run(m, 91);
    expect(m.levels[1].evolution).toBe(2);
    expect(issue(m, 1, { type: 'train', id: nest.id, kind: 'bombard' })).toBeNull();
    expect(issue(m, 1, { type: 'research', id: hive.id, kind: 'evolution' })).toBe('kind');
  });

  it('carapace: after evolution 2 a warrior has armour 3 and takes 2 less from a rifleman', () => {
    const m = arena();
    const w = addUnit(m, 1, 'warrior', 0, 0);
    const before = hitFor(m, UNITS.rifleman.weapon, w);
    m.levels[1].evolution = 2;
    expect(armourOf(m, 1, 'warrior')).toBe(3);
    expect(armourOf(m, 1, 'drone')).toBe(2);
    expect(hitFor(m, UNITS.rifleman.weapon, w)).toBe(before - 2);
  });

  it('a bombard shells a cannon tower from 10 cells, out of its reach; artillery reaches the bombard', () => {
    const m = arena(false);
    const tower = addBuilding(m, 0, 'tower', 30, 46, true);
    const b = addUnit(m, 1, 'bombard', 31, 35.5);
    b.order = { type: 'stop' };
    run(m, 9);
    expect(tower.hp).toBeLessThan(900);
    expect(b.hp).toBe(UNITS.bombard.hp);
    expect(weaponOf(m, 0, 'artillery').range).toBeGreaterThan(UNITS.bombard.weapon.range);
    const a = addUnit(m, 0, 'artillery', 31, 46.5 + 4);
    a.order = { type: 'stop' };
    issue(m, 0, { type: 'attack', ids: [a.id], target: b.id });
    run(m, 4);
    expect(b.hp).toBeLessThan(UNITS.bombard.hp);
  });

  it('against a passive commander the hive taps fuel, evolves twice and fields its tier-2 and tier-3 aliens', () => {
    const m = makeMatch(SKIRMISH_MAP, 2);
    const brains = [commanderBot({ ...BOT_PASSIVE, fortify: 2 }), hiveBrain()];
    const seen = new Set<string>();
    while (!m.result && m.time < 15 * 60) {
      tickMatch(m, brains);
      for (const e of m.events) if (e.type === 'trained' && e.side === 1) seen.add(e.kind);
    }
    expect(m.buildings.some((b) => b.kind === 'tap') || m.result !== null).toBe(true);
    expect(m.levels[1].evolution).toBe(2);
    expect([...seen].filter((k) => k === 'brute' || k === 'glider' || k === 'bombard').sort()).toEqual(['bombard', 'brute', 'glider']);
  }, 30000);
});
