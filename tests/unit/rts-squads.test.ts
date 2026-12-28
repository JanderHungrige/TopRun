import { describe, expect, it } from 'vitest';
import { UNITS, type Side, type UnitKind } from '../../src/data/rts/match-kinds';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { addBuilding, addUnit, makeMatch, type Match, type Unit } from '../../src/game/rts/match';
import { issue } from '../../src/game/rts/match-orders';
import { stepMatch } from '../../src/game/rts/match-step';
import { REFILL_PRICE, refillPrice, refillTime, REINFORCE_REACH } from '../../src/game/rts/squad-orders';
import {
  dealtScale, figureHp, figures, rank, RETREAT_TAKEN, splashFigures, splashShare, takenScale, VET_DAMAGE, VET_STEPS, VET_TAKEN,
} from '../../src/game/rts/squads';

// Squads (doc 152): figures from one health pool, volleys, blasts, ranks, reinforcing and retreat.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20 && !m.result; i++) stepMatch(m);
};
/** The skirmish map without workers: fights in the open south of the ridge. */
function arena(): Match {
  const m = makeMatch(SKIRMISH_MAP, 1, { fog: false });
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
}
const put = (m: Match, side: Side, kind: UnitKind, x: number, y: number): Unit => addUnit(m, side, kind, x, y);

describe('Squads: figures (doc 152)', () => {
  it('counts the figures alive by thresholds of one figure', () => {
    const at = (hp: number): number => figures({ kind: 'rifleman', hp });
    expect([at(225), at(181), at(180), at(46), at(45), at(1), at(0)]).toEqual([5, 5, 4, 2, 1, 1, 0]);
    expect(figureHp('rifleman')).toBe(45);
    expect(figures({ kind: 'tank', hp: 10 })).toBe(1);
    expect(figures({ kind: 'rocket', hp: UNITS.rocket.hp })).toBe(3);
  });

  it('fires a volley of every figure alive, armour counted against each hit', () => {
    const m = arena();
    const r = put(m, 0, 'rifleman', 30, 40);
    const w = put(m, 1, 'warrior', 34, 40);
    w.order = { type: 'stop' };
    w.hp = 1000;
    issue(m, 0, { type: 'attack', ids: [r.id], target: w.id });
    run(m, 0.1);
    expect(1000 - w.hp).toBe(5 * (UNITS.rifleman.weapon.damage - UNITS.warrior.armour));
    const shot = m.events.find((e) => e.type === 'shot');
    expect(shot?.type === 'shot' && shot.n).toBe(5);
    r.hp = 100; // three figures left
    expect(dealtScale(r)).toBe(3);
  });

  it('lets a blast reach more figures the wider it is, never more than are alive', () => {
    const full = { kind: 'rifleman' as const, hp: 225 };
    expect(splashFigures({ splash: 0.6 }, full)).toBe(2);
    expect(splashFigures({ splash: 1.2 }, full)).toBe(4);
    expect(splashFigures({}, full)).toBe(1);
    expect(splashFigures({ splash: 1.2 }, { kind: 'rifleman', hp: 50 })).toBe(2);
    expect(splashFigures({ splash: 1.2 }, { kind: 'tank', hp: 200 })).toBe(1);
    expect(splashShare({ splash: 0.6 }, full)).toBe(1.5); // the hit figure in full, the next at half
  });
});

describe('Squads: veterancy (doc 152)', () => {
  it('ranks up at the steps and scales the damage dealt and taken', () => {
    const full = UNITS.rifleman.hp;
    const u = { kind: 'rifleman' as const, hp: full, dealt: 0, order: { type: 'idle' as const } };
    const ranks = [0, 1.49, 1.5, 4, 8, 20].map((k) => rank({ ...u, dealt: k * full }));
    expect(ranks).toEqual([0, 0, 1, 2, 3, 3]);
    expect(VET_STEPS).toEqual([1.5, 4, 8]);
    expect(dealtScale({ ...u, dealt: 4 * full })).toBeCloseTo(5 * (VET_DAMAGE[2] ?? 0));
    expect(takenScale({ ...u, dealt: 8 * full })).toBe(VET_TAKEN[3]);
    expect(rank({ kind: 'tank', dealt: 1e6 })).toBe(0);
  });

  it('keeps its rank through reinforcing', () => {
    const m = arena();
    addBuilding(m, 0, 'barracks', 28, 40, true);
    const r = put(m, 0, 'rifleman', 31, 44);
    r.dealt = 5 * UNITS.rifleman.hp;
    r.hp = 100;
    m.minerals[0] = 1000;
    issue(m, 0, { type: 'reinforce', ids: [r.id] });
    run(m, 30);
    expect(r.hp).toBe(UNITS.rifleman.hp);
    expect(rank(r)).toBe(2);
  });
});

describe('Squads: reinforcing (doc 152)', () => {
  it('refills piece by piece near a barracks, paying as each piece starts, and stops when full', () => {
    const m = arena();
    addBuilding(m, 0, 'barracks', 28, 40, true);
    const r = put(m, 0, 'rifleman', 31, 44);
    r.hp = 100; // 3 figures: 125 to go, a figure, a figure and 35
    m.minerals[0] = 1000;
    expect(issue(m, 0, { type: 'reinforce', ids: [r.id] })).toBeNull();
    run(m, 0.1);
    expect(m.minerals[0]).toBe(1000 - refillPrice('rifleman', 45).cost);
    expect(refillPrice('rifleman', 45).cost).toBe(Math.round(REFILL_PRICE * UNITS.rifleman.cost / 5));
    run(m, refillTime('rifleman', 45));
    expect(figures(r)).toBe(4);
    run(m, 20);
    expect(r.hp).toBe(UNITS.rifleman.hp);
    expect(r.reinforce).toBe('off');
    const paid = refillPrice('rifleman', 45).cost * 2 + refillPrice('rifleman', 35).cost;
    expect(m.minerals[0]).toBe(1000 - paid);
  });

  it('only refills near a reinforcement point, and waits without money, saying so once', () => {
    const m = arena();
    addBuilding(m, 0, 'barracks', 20, 40, true);
    const far = put(m, 0, 'rifleman', 20 + 2 + REINFORCE_REACH + 3, 44);
    far.hp = 100;
    m.minerals[0] = 1000;
    issue(m, 0, { type: 'reinforce', ids: [far.id] });
    run(m, 5);
    expect([far.hp, m.minerals[0]]).toEqual([100, 1000]);
    const near = put(m, 0, 'rifleman', 23, 44);
    near.hp = 100;
    m.minerals[0] = 10;
    issue(m, 0, { type: 'reinforce', ids: [near.id] });
    m.events.length = 0;
    run(m, 3);
    expect(near.hp).toBe(100);
    expect(near.reinforce).toBe('broke');
    m.minerals[0] = 1000;
    run(m, 20);
    expect(near.hp).toBe(UNITS.rifleman.hp);
  });
});

describe('Squads: retreat (doc 152)', () => {
  it('falls back to the nearest base building, faster, holding fire and taking less damage, then stands', () => {
    const m = arena();
    const barracks = addBuilding(m, 0, 'barracks', 20, 44, true);
    const r = put(m, 0, 'rifleman', 34, 45);
    const w = put(m, 1, 'warrior', 37, 45);
    w.order = { type: 'stop' };
    w.hp = 1000;
    expect(issue(m, 0, { type: 'retreat', ids: [r.id] })).toBeNull();
    expect(r.order.type).toBe('retreat');
    expect(takenScale(r)).toBe(RETREAT_TAKEN);
    const walk = arena();
    addBuilding(walk, 0, 'barracks', 20, 44, true);
    const other = put(walk, 0, 'rifleman', 34, 45);
    issue(walk, 0, { type: 'move', ids: [other.id], x: 21.5, y: 47 });
    run(m, 1.5);
    run(walk, 1.5);
    expect((34 - r.x) / (34 - other.x)).toBeGreaterThan(1.2);
    expect(w.hp).toBe(1000);
    run(m, 10);
    expect(r.order.type).toBe('idle');
    expect(r.x - (barracks.cx + barracks.size)).toBeLessThanOrEqual(REINFORCE_REACH + 1);
  });

  it('is cancelled by a new order, and leaves workers alone', () => {
    const m = arena();
    addBuilding(m, 0, 'barracks', 20, 44, true);
    const r = put(m, 0, 'rifleman', 34, 45);
    const e = put(m, 0, 'engineer', 34, 47);
    issue(m, 0, { type: 'retreat', ids: [r.id, e.id] });
    expect(e.order.type).toBe('idle');
    issue(m, 0, { type: 'move', ids: [r.id], x: 40, y: 45 });
    expect(r.order.type).toBe('move');
  });
});
