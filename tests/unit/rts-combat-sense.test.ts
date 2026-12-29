import { describe, expect, it } from 'vitest';
import type { Side, UnitKind } from '../../src/data/rts/match-kinds';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { addBuilding, addUnit, makeMatch, type Match, type Unit } from '../../src/game/rts/match';
import { issue } from '../../src/game/rts/match-orders';
import { stepMatch } from '../../src/game/rts/match-step';
import { better, CALL_LIFE, callHelp, stepCalls } from '../../src/game/rts/retarget';

// Combat sense (doc 230): units turn on what threatens them, idle friends answer a call for help and go back to their
// post. Fights are set up in the open south of the ridge, away from both bases.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20 && !m.result; i++) stepMatch(m);
};
const arena = (): Match => {
  const m = makeMatch(SKIRMISH_MAP, 1);
  for (const u of m.units) if (u.kind === 'engineer' || u.kind === 'drone') m.byId.delete(u.id);
  m.units = m.units.filter((u) => u.kind !== 'engineer' && u.kind !== 'drone');
  return m;
};
const put = (m: Match, side: Side, kind: UnitKind, n: number, x: number, y: number): Unit[] =>
  Array.from({ length: n }, (_, i) => addUnit(m, side, kind, x + (i % 3) * 1.0, y + Math.floor(i / 3) * 1.0));
const ids = (us: Unit[]): number[] => us.map((u) => u.id);
const kindOf = (m: Match, id: number): string => {
  const t = m.byId.get(id);
  return t && 'kind' in t ? t.kind : '-';
};

describe('Combat sense: looking again (doc 230)', () => {
  it('a pack tearing down quarters turns on the riflemen that shoot it, together', () => {
    const m = arena();
    addBuilding(m, 0, 'quarters', 34, 40, true);
    const w = put(m, 1, 'warrior', 6, 36, 43);
    issue(m, 1, { type: 'attackMove', ids: ids(w), x: 34, y: 42 });
    run(m, 4);
    expect(w.some((u) => kindOf(m, u.target) === 'quarters')).toBe(true);
    const r = put(m, 0, 'rifleman', 4, 29, 44);
    for (const x of r) x.order = { type: 'stop' };
    run(m, 2);
    const alive = w.filter((u) => u.hp > 0);
    expect(alive.length).toBeGreaterThan(2);
    expect(alive.filter((u) => kindOf(m, u.target) === 'rifleman').length).toBeGreaterThanOrEqual(alive.length - 1);
  });

  it('a rifle line on a nest turns to the warriors that come at it', () => {
    const m = arena();
    const nest = addBuilding(m, 1, 'nest', 34, 40, true);
    nest.hp = 5000;
    const r = put(m, 0, 'rifleman', 4, 28, 40);
    issue(m, 0, { type: 'attackMove', ids: ids(r), x: 34, y: 44 });
    run(m, 4);
    expect(r.every((u) => u.target === nest.id)).toBe(true);
    const w = put(m, 1, 'warrior', 3, 33, 45);
    run(m, 1);
    expect(r.filter((u) => u.hp > 0).every((u) => kindOf(m, u.target) === 'warrior')).toBe(true);
    run(m, 12);
    expect(w.every((u) => u.hp <= 0)).toBe(true);
    expect(r.filter((u) => u.hp > 0).every((u) => u.target === nest.id)).toBe(true); // and back to work
  });

  it('keeps a target it was ordered to attack', () => {
    const m = arena();
    const nest = addBuilding(m, 1, 'nest', 34, 40, true);
    nest.hp = 5000;
    const r = put(m, 0, 'rifleman', 3, 28, 40);
    issue(m, 0, { type: 'attack', ids: ids(r), target: nest.id });
    run(m, 3);
    put(m, 1, 'warrior', 1, 33, 44);
    run(m, 1);
    expect(r.every((u) => u.target === nest.id)).toBe(true);
  });

  it('changes for a better kind or for what it can hit now, never between equals', () => {
    expect(better({ tier: 2, inRange: true }, { tier: 0, inRange: false })).toBe(true);
    expect(better({ tier: 0, inRange: false }, { tier: 0, inRange: true })).toBe(true);
    expect(better({ tier: 0, inRange: true }, { tier: 0, inRange: true })).toBe(false);
    expect(better({ tier: 0, inRange: false }, { tier: 2, inRange: true })).toBe(false);
  });
});

describe('Combat sense: the call for help (doc 230)', () => {
  const attacked = (guard: UnitKind): { m: Match; ally: Unit; guards: Unit[]; foes: Unit[] } => {
    const m = arena();
    const [ally] = put(m, 0, 'rifleman', 1, 27, 40);
    const guards = put(m, 0, guard, 3, 20, 40);
    const foes = put(m, 1, 'spitter', 3, 34, 40);
    if (!ally) throw new Error('setup');
    ally.hp = 1000;
    issue(m, 1, { type: 'attack', ids: ids(foes), target: ally.id });
    return { m, ally, guards, foes };
  };

  it('idle guards go for whoever shoots a friend out of their own sight, and come back to their post', () => {
    const { m, guards, foes } = attacked('rifleman');
    run(m, 5);
    expect(guards.some((u) => u.x > 22.5)).toBe(true);
    run(m, 30);
    expect(foes.every((u) => u.hp <= 0)).toBe(true);
    expect(guards.filter((u) => u.hp > 0).every((u) => Math.hypot(u.x - 21, u.y - 40) < 3)).toBe(true);
  });

  it('a stopped squad and a pioneer team stay where they are', () => {
    const { m, guards } = attacked('rifleman');
    issue(m, 0, { type: 'stop', ids: ids(guards) });
    const [p] = put(m, 0, 'engineer', 1, 24, 42);
    run(m, 5);
    expect(guards.every((u) => Math.hypot(u.x - 21, u.y - 40) < 1.6)).toBe(true);
    expect(p?.target).toBe(0);
  });

  it('a hidden sniper team does not give itself away', () => {
    const { m, guards } = attacked('sniper');
    for (const g of guards) Object.assign(g, { hidden: true, still: 99 });
    run(m, 1);
    expect(guards.every((u) => u.target === 0 || Math.hypot(u.x - 21, u.y - 40) < 1.6)).toBe(true);
  });

  it('a call is renewed by the next hit and runs out', () => {
    const m = arena();
    const [a] = put(m, 0, 'rifleman', 1, 27, 40);
    if (!a) throw new Error('setup');
    callHelp(m, a, 7);
    callHelp(m, a, 8);
    expect(m.calls.map((c) => c.by)).toEqual([8]);
    m.time += CALL_LIFE + 0.1;
    stepCalls(m);
    expect(m.calls).toEqual([]);
  });
});
