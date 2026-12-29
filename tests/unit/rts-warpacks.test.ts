import { describe, expect, it } from 'vitest';
import { BUILDINGS, UNITS } from '../../src/data/rts/match-kinds';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { NEEDS } from '../../src/data/rts/research';
import { addBuilding, addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { issue } from '../../src/game/rts/match-orders';
import { stepMatch } from '../../src/game/rts/match-step';
import { rank, VET_STEPS } from '../../src/game/rts/squads';

// The Warpacks (doc 155): their units and buildings, the barrel runner's blast, faster ranks, scavs building.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20 && !m.result; i++) stepMatch(m);
};
const arena = (): Match => {
  const m = makeMatch(SKIRMISH_MAP, 1, { family: 'warpack', fog: false });
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
};

describe('Warpacks (doc 155)', () => {
  it('units are side 1, trained where the table says, with renown needs', () => {
    for (const k of ['scav', 'brawler', 'lobber', 'sapper', 'ringleader', 'kite', 'walker'] as const) {
      expect(UNITS[k].side).toBe(1);
      expect(BUILDINGS[UNITS[k].madeBy].trains).toContain(k);
    }
    expect(UNITS.brawler.squad).toBe(5);
    expect(UNITS.lobber.squad).toBe(3);
    expect(NEEDS.walker).toEqual({ research: 'renown', level: 2 });
    expect(NEEDS.yard).toEqual({ research: 'renown', level: 1 });
    expect(UNITS.kite.weapon.hits).toBe('both');
  });

  it('a barrel runner blows a wall piece away in one blast, dies in it and hurts the riflemen beside it', () => {
    const m = arena();
    const wall = addBuilding(m, 0, 'wall', 30, 40, true);
    const squad = addUnit(m, 0, 'rifleman', 30.5, 41.6);
    squad.order = { type: 'stop' };
    const runner = addUnit(m, 1, 'sapper', 30.5, 36);
    runner.hp = 1e6; // the riflemen must not stop it first
    run(m, 4);
    expect(m.units.includes(runner)).toBe(false);
    expect(m.buildings.includes(wall)).toBe(false);
    expect(squad.hp).toBeLessThan(UNITS.rifleman.hp);
  });

  it('a barrel runner goes for the wall, not the rifle squad nearer to it', () => {
    const m = arena();
    const wall = addBuilding(m, 0, 'wall', 34, 40, true);
    const squad = addUnit(m, 0, 'rifleman', 30.5, 39);
    squad.order = { type: 'stop' };
    squad.hp = 1e6; // it must survive to show the runner passed it
    addUnit(m, 1, 'sapper', 30.5, 36).hp = 1e6;
    run(m, 4);
    expect(wall.hp).toBeLessThan(BUILDINGS.wall.hp);
  });

  it('a brawler pack ranks up at 0.6 of the usual damage', () => {
    const m = arena();
    const b = addUnit(m, 1, 'brawler', 10, 10);
    b.dealt = UNITS.brawler.hp * (VET_STEPS[0] ?? 0) * 0.6 + 1;
    expect(rank(b)).toBe(1);
    const r = addUnit(m, 0, 'rifleman', 20, 20);
    r.dealt = UNITS.rifleman.hp * (VET_STEPS[0] ?? 0) * 0.6 + 1;
    expect(rank(r)).toBe(0);
  });

  it('a scav builds a pit only while it stands at the site', () => {
    const m = arena();
    m.minerals[1] = 1000;
    const scav = addUnit(m, 1, 'scav', 46, 20);
    expect(issue(m, 1, { type: 'build', id: scav.id, kind: 'pit', cx: 44, cy: 21 })).toBeNull();
    run(m, 8);
    const pit = m.buildings.find((b) => b.kind === 'pit');
    if (!pit) throw new Error('no pit');
    expect(m.units.includes(scav)).toBe(true);
    expect(pit.progress).toBeGreaterThan(0);
    const was = pit.progress;
    issue(m, 1, { type: 'move', ids: [scav.id], x: 40, y: 30 });
    run(m, 5);
    expect(pit.progress).toBeCloseTo(was, 1);
    expect(pit.done).toBe(false);
  });
});
