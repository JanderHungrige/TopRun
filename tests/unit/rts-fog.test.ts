import { describe, expect, it } from 'vitest';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { explored, knownBuildings, sees } from '../../src/game/rts/fog';
import { addBuilding, addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { thingAt } from '../../src/game/rts/match-intent';
import { issue } from '../../src/game/rts/match-orders';
import { stepMatch } from '../../src/game/rts/match-step';

// Fog of war (doc 139): what each side sees and has explored, remembered buildings, fighting only what is seen.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < Math.max(1, seconds * 20) && !m.result; i++) stepMatch(m);
};

/** The skirmish map without workers. */
function arena(fog = true): Match {
  const m = makeMatch(SKIRMISH_MAP, 1, { fog });
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
}

describe('Fog of war: seeing and exploring (doc 139)', () => {
  it('the commander sees round its HQ, not the hive; what a rifleman passed stays explored', () => {
    const m = arena();
    const [hq, hive] = m.buildings;
    if (!hq || !hive) throw new Error('setup');
    run(m, 0);
    expect(sees(m, 0, hq.x, hq.y)).toBe(true);
    expect(sees(m, 0, hive.x, hive.y)).toBe(false);
    expect(explored(m, 0, 17.5, 38)).toBe(false);
    const r = addUnit(m, 0, 'rifleman', 17.5, 45);
    issue(m, 0, { type: 'move', ids: [r.id], x: 17.5, y: 20 });
    run(m, 15);
    expect(r.y).toBeLessThan(22);
    expect(explored(m, 0, 17.5, 38)).toBe(true);
    expect(sees(m, 0, 17.5, 38)).toBe(false);
    expect(sees(m, 0, 17.5, 22)).toBe(true);
  });

  it('remembers an enemy building out of sight, and forgets it once it saw it is gone', () => {
    const m = arena();
    const nest = addBuilding(m, 1, 'nest', 40, 40, true);
    const r = addUnit(m, 0, 'rifleman', 41, 47.5);
    r.order = { type: 'stop' };
    run(m, 0.5);
    expect(knownBuildings(m, 0).map((b) => b.id)).toContain(nest.id);
    [r.x, r.y] = [20, 50];
    run(m, 0.5);
    expect(sees(m, 0, nest.x, nest.y)).toBe(false);
    nest.hp = 0;
    run(m, 0.5);
    expect(knownBuildings(m, 0).map((b) => b.id)).toContain(nest.id);
    [r.x, r.y] = [41, 47.5];
    run(m, 0.5);
    expect(knownBuildings(m, 0).map((b) => b.id)).not.toContain(nest.id);
  });

  it('without fog every cell is seen and every enemy building known', () => {
    const m = arena(false);
    run(m, 0);
    const hive = m.buildings[1];
    if (!hive) throw new Error('setup');
    expect(sees(m, 0, hive.x, hive.y)).toBe(true);
    expect(knownBuildings(m, 0).map((b) => b.kind)).toContain('hive');
  });
});

describe('Fog of war: fighting what is seen (doc 139)', () => {
  it('artillery leaves a nest no one sees alone and shells it once an engineer spots it', () => {
    const m = arena();
    const a = addUnit(m, 0, 'artillery', 30, 46);
    a.order = { type: 'stop' };
    const nest = addBuilding(m, 1, 'nest', 37, 37, true);
    run(m, 5);
    expect(nest.hp).toBe(800);
    addUnit(m, 0, 'engineer', 35, 42);
    run(m, 5);
    expect(nest.hp).toBeLessThan(800);
  });

  it('an order to attack an unseen warrior is refused; one on a remembered building holds out of sight', () => {
    const m = arena();
    const r = addUnit(m, 0, 'rifleman', 22.5, 53);
    const far = addUnit(m, 1, 'warrior', 40, 20);
    far.order = { type: 'stop' };
    expect(issue(m, 0, { type: 'attack', ids: [r.id], target: far.id })).toBe('kind');
    const nest = addBuilding(m, 1, 'nest', 22, 40, true);
    expect(issue(m, 0, { type: 'attack', ids: [r.id], target: nest.id })).toBeNull();
    run(m, 1);
    expect(r.target).toBe(nest.id);
    run(m, 12);
    expect(nest.hp).toBeLessThan(800);
  });

  it('a chase into the fog goes on to where the target was last seen', () => {
    const m = arena();
    const r = addUnit(m, 0, 'rifleman', 30, 46);
    const w = addUnit(m, 1, 'warrior', 33, 46);
    w.order = { type: 'stop' };
    expect(issue(m, 0, { type: 'attack', ids: [r.id], target: w.id })).toBeNull();
    run(m, 0.2);
    [w.x, w.y, w.px, w.py] = [30, 30, 30, 30]; // gone out of sight at once
    run(m, 0.5);
    expect(r.target).toBe(0);
    expect(r.order).toMatchObject({ type: 'move', attack: true });
  });
});

describe('Fog of war: what the commander can pick (doc 139)', () => {
  it('a tap finds an enemy only where it is seen, and a remembered building out of sight', () => {
    const m = arena();
    const w = addUnit(m, 1, 'warrior', 30.5, 30.5);
    const nest = addBuilding(m, 1, 'nest', 40, 40, true);
    run(m, 0.2);
    expect(thingAt(m, w.x, w.y - 0.3)).toBeNull();
    expect(thingAt(m, nest.x, nest.y)).toBeNull();
    const eye = addUnit(m, 0, 'rifleman', 34.5, 36.5);
    run(m, 0.5);
    expect(thingAt(m, w.x, w.y - 0.3)).toBe(w);
    expect(thingAt(m, nest.x, nest.y)).toBe(nest);
    eye.x = eye.px = 10;
    eye.y = eye.py = 50;
    run(m, 0.5);
    expect(thingAt(m, w.x, w.y - 0.3)).toBeNull();
    expect(thingAt(m, nest.x, nest.y)).toBe(nest);
  });
});
