import { describe, expect, it } from 'vitest';
import { canHit, infantry, UNITS, type Side, type UnitKind } from '../../src/data/rts/match-kinds';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { addUnit, makeMatch, type Match, type Unit } from '../../src/game/rts/match';
import { issue } from '../../src/game/rts/match-orders';
import { stepMatch } from '../../src/game/rts/match-step';
import { FALLEN_RATE, healRate, patientOf } from '../../src/game/rts/healing';
import { figureHp, figures } from '../../src/game/rts/squads';

// Medics (doc 168): unarmed units, the medic team and the ambulance healing infantry, fallen figures coming back slowly.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20 && !m.result; i++) stepMatch(m);
};
function arena(): Match {
  const m = makeMatch(SKIRMISH_MAP, 1, { fog: false });
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
}
const put = (m: Match, side: Side, kind: UnitKind, x: number, y: number): Unit => addUnit(m, side, kind, x, y);

describe('Medics: unarmed units (doc 168)', () => {
  it('never shoot, and an attack order sends them after the fighters', () => {
    const m = arena();
    for (const k of ['crawler', 'medic', 'ambulance'] as const) {
      expect(canHit(UNITS[k].weapon, false)).toBe(false);
      expect(canHit(UNITS[k].weapon, true)).toBe(false);
    }
    const medic = put(m, 0, 'medic', 30, 40);
    const rifle = put(m, 0, 'rifleman', 30, 41);
    const foe = put(m, 1, 'warrior', 34, 40);
    issue(m, 0, { type: 'attack', ids: [medic.id, rifle.id], target: foe.id });
    expect(rifle.order).toEqual({ type: 'attack', target: foe.id });
    expect(medic.order.type).toBe('move');
    run(m, 2);
    expect(medic.target).toBe(0);
    expect(medic.dealt).toBe(0);
  });

  it('counts infantry: not vehicles, fliers or large bodies', () => {
    expect(['rifleman', 'rocket', 'engineer', 'medic', 'sniper', 'warrior'].every((k) => infantry(k as UnitKind))).toBe(true);
    expect(['tank', 'crawler', 'ambulance', 'gunship', 'stomper', 'brute'].some((k) => infantry(k as UnitKind))).toBe(false);
  });
});

describe('Medics: healing (doc 168)', () => {
  it('a medic team heals the worst-off own infantry near it — not tanks, not enemies, not itself', () => {
    const m = arena();
    const medic = put(m, 0, 'medic', 30, 40);
    const a = put(m, 0, 'rifleman', 31.5, 40);
    const b = put(m, 0, 'rifleman', 30, 41.5);
    const tank = put(m, 0, 'tank', 29, 40);
    const foe = put(m, 1, 'warrior', 28.5, 41);
    [a.hp, b.hp, tank.hp, foe.hp, medic.hp] = [200, 190, 50, 20, 60];
    expect(patientOf(m, medic, 3)).toBe(b);
    m.fog = false;
    foe.hp = 0;
    run(m, 0.05);
    const before = b.hp;
    run(m, 1);
    expect(b.hp - before).toBeGreaterThan(5 * 0.9);
    expect(tank.hp).toBe(50);
  });

  it('brings a fallen figure back at half the rate, and never heals past full', () => {
    const m = arena();
    const medic = put(m, 0, 'medic', 30, 40);
    const r = put(m, 0, 'rifleman', 31.5, 40);
    r.hp = figureHp('rifleman') * 3; // two of five figures down
    expect(figures(r)).toBe(3);
    run(m, 1);
    expect(r.hp - figureHp('rifleman') * 3).toBeCloseTo(healRate(medic) * FALLEN_RATE, 0);
    run(m, 120);
    expect(r.hp).toBe(UNITS.rifleman.hp);
    expect(figures(r)).toBe(5);
  });

  it('an idle medic walks to wounded infantry it sees', () => {
    const m = arena();
    const medic = put(m, 0, 'medic', 30, 40);
    const r = put(m, 0, 'rifleman', 36, 40);
    r.hp = 150;
    run(m, 6);
    expect(Math.hypot(medic.x - r.x, medic.y - r.y)).toBeLessThan(4);
    expect(r.hp).toBeGreaterThan(150);
  });

  it('an ambulance heals faster and further than a medic team', () => {
    expect(UNITS.ambulance.heal?.rate ?? 0).toBeGreaterThan(UNITS.medic.heal?.rate ?? 0);
    expect(UNITS.ambulance.heal?.reach ?? 0).toBeGreaterThan(UNITS.medic.heal?.reach ?? 0);
    const m = arena();
    const amb = put(m, 0, 'ambulance', 30, 40);
    const r = put(m, 0, 'rocket', 33.5, 40);
    r.hp = 140;
    expect(patientOf(m, amb, 4)).toBe(r);
  });
});
