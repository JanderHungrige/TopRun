import { describe, expect, it } from 'vitest';
import { FAMILY } from '../../src/data/rts/families';
import { BUILDINGS, canHit, UNITS, type UnitKind } from '../../src/data/rts/match-kinds';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { aboardOf } from '../../src/game/rts/carrier';
import { addBuilding, addUnit, makeMatch, type Match, type Unit } from '../../src/game/rts/match';
import { issue } from '../../src/game/rts/match-orders';
import { stepMatch } from '../../src/game/rts/match-step';
import { locked } from '../../src/game/rts/match-tech';
import { CAMO_AFTER } from '../../src/game/rts/recon';
import { SNARE_PACE, snarePace } from '../../src/game/rts/snares';

// The Swarm's eleven of wave 18 (docs 209, 210): the seven on the ground and the four fliers, their needs, the
// burster's blast, the delver's hiding, the spinner's web, the nurse, the borer, the maw that feeds, the feeler that
// finds the hidden, the fliers' targets and the bearer. Set up in the open south of the ridge, workers taken off.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20 && !m.result; i++) stepMatch(m);
};
const arena = (): Match => {
  const m = makeMatch(SKIRMISH_MAP, 1, { family: 'swarm', fog: false });
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
};
const untilShot = (m: Match, u: Unit, seconds = 5): void => {
  for (let i = 0; i < seconds * 20 && u.exp === 0; i++) stepMatch(m);
};
const hold = (m: Match, ...us: Unit[]): void => void issue(m, us[0]!.side, { type: 'stop', ids: us.map((u) => u.id) });

const NEW: readonly UnitKind[] = [
  'burster', 'quill', 'delver', 'spinner', 'nurse', 'borer', 'maw', 'feeler', 'thorn', 'bearer', 'drifter',
];

describe('Swarm II: making them (docs 209, 210)', () => {
  it('the nest grows all eleven: bursters and quills at once, six from evolution 1, delver, drifter and maw from 2', () => {
    expect(BUILDINGS.nest.trains).toEqual(expect.arrayContaining([...NEW]));
    const m = arena();
    const open = (): UnitKind[] => NEW.filter((k) => !locked(m, 1, k));
    expect(open()).toEqual(['burster', 'quill']);
    m.levels[1].evolution = 1;
    expect(open()).toEqual(['burster', 'quill', 'spinner', 'nurse', 'borer', 'feeler', 'thorn', 'bearer']);
    m.levels[1].evolution = 2;
    expect(open()).toEqual([...NEW]);
  });

  it('the family has seventeen kinds, all side 1, none metal, none shielded; four of the new ones fly', () => {
    expect(FAMILY.swarm.units).toHaveLength(17);
    for (const k of NEW) expect([UNITS[k].side, UNITS[k].metal ?? false, UNITS[k].shield ?? 0], k).toEqual([1, false, 0]);
    expect(NEW.filter((k) => UNITS[k].air)).toEqual(['feeler', 'thorn', 'bearer', 'drifter']);
  });
});

describe('The seven on the ground (doc 209)', () => {
  it('a burster runs into a rifle squad and dies in its blast, splashing the squad beside it', () => {
    const m = arena();
    const b = addUnit(m, 1, 'burster', 30, 40);
    const [r1, r2] = [addUnit(m, 0, 'rifleman', 30, 44), addUnit(m, 0, 'rifleman', 31, 44.5)];
    hold(m, r1, r2);
    run(m, 3);
    expect(b.hp).toBeLessThanOrEqual(0);
    expect([r1.hp < UNITS.rifleman.hp, r2.hp < UNITS.rifleman.hp]).toEqual([true, true]);
  });

  it('a quill shoots a gunship and never takes a tank', () => {
    expect([canHit(UNITS.quill.weapon, true), canHit(UNITS.quill.weapon, false)]).toEqual([true, false]);
    const m = arena();
    const q = addUnit(m, 1, 'quill', 30, 40);
    const tank = addUnit(m, 0, 'tank', 30, 44);
    hold(m, tank);
    run(m, 2);
    expect(q.target).toBe(0);
    const ship = addUnit(m, 0, 'gunship', 30, 46);
    hold(m, ship);
    untilShot(m, q);
    expect(ship.hp).toBeLessThan(UNITS.gunship.hp);
  });

  it('a delver hides once it has stood still with no enemy close; a burster never does', () => {
    const m = arena();
    const d = addUnit(m, 1, 'delver', 30, 40);
    const b = addUnit(m, 1, 'burster', 34, 40);
    run(m, CAMO_AFTER + 0.6);
    expect([d.hidden, b.hidden]).toEqual([true, false]);
  });

  it('a spinner\'s web holds a tank at half speed', () => {
    const m = arena();
    const s = addUnit(m, 1, 'spinner', 30, 40);
    const tank = addUnit(m, 0, 'tank', 30, 45);
    hold(m, tank);
    untilShot(m, s);
    expect(tank.snared).toBeGreaterThan(UNITS.spinner.weapon.snare! - 0.2);
    expect(snarePace(tank)).toBe(SNARE_PACE);
  });

  it('a nurse heals a hurt warrior near it, not a brute', () => {
    const m = arena();
    addUnit(m, 1, 'nurse', 30, 40);
    const w = addUnit(m, 1, 'warrior', 31.5, 40);
    const br = addUnit(m, 1, 'brute', 28.5, 40);
    [w.hp, br.hp] = [20, 100];
    run(m, 2);
    expect(w.hp).toBeGreaterThan(20);
    expect(br.hp).toBe(100);
  });

  it('a borer\'s acid takes far more off a tank than its base damage', () => {
    const m = arena();
    const b = addUnit(m, 1, 'borer', 30, 40);
    const tank = addUnit(m, 0, 'tank', 30, 45);
    hold(m, tank);
    untilShot(m, b);
    expect(UNITS.tank.hp - tank.hp).toBeGreaterThan(UNITS.borer.weapon.damage * 4);
  });

  it('a hurt maw feeds on what it bites: back a share of the damage it dealt', () => {
    const m = arena();
    const site = addBuilding(m, 0, 'barracks', 29, 42, true);
    const maw = addUnit(m, 1, 'maw', 30.5, 40);
    maw.hp = 500;
    issue(m, 1, { type: 'attack', ids: [maw.id], target: site.id });
    untilShot(m, maw, 10);
    expect(maw.dealt).toBeGreaterThan(0);
    expect(maw.hp).toBeCloseTo(500 + maw.dealt * UNITS.maw.weapon.feeds!, 5);
  });
});

describe('The four fliers (doc 210)', () => {
  it('a hidden sniper is given away by a feeler within 7 cells', () => {
    const m = arena();
    const s = addUnit(m, 0, 'sniper', 30, 40);
    run(m, CAMO_AFTER + 0.6);
    expect(s.hidden).toBe(true);
    const f = addUnit(m, 1, 'feeler', 30, 46);
    hold(m, f);
    run(m, 0.6);
    expect(s.hidden).toBe(false);
  });

  it('a thorn shoots a gunship, not a tank; a drifter burns a barracks and cannot aim at a flier', () => {
    expect([canHit(UNITS.thorn.weapon, true), canHit(UNITS.thorn.weapon, false)]).toEqual([true, false]);
    expect([canHit(UNITS.drifter.weapon, true), canHit(UNITS.drifter.weapon, false)]).toEqual([false, true]);
    const m = arena();
    const site = addBuilding(m, 0, 'barracks', 29, 44, true);
    const d = addUnit(m, 1, 'drifter', 30.5, 40);
    issue(m, 1, { type: 'attack', ids: [d.id], target: site.id });
    untilShot(m, d, 10);
    expect(BUILDINGS.barracks.hp - site.hp).toBeGreaterThan(UNITS.drifter.weapon.damage);
  });

  it('a bearer takes six warriors, not a seventh nor a brute, and sets them down', () => {
    const m = arena();
    const b = addUnit(m, 1, 'bearer', 30, 40);
    const ws = Array.from({ length: 7 }, (_, i) => addUnit(m, 1, 'warrior', 27 + i, 43));
    const brute = addUnit(m, 1, 'brute', 30, 37);
    issue(m, 1, { type: 'enter', ids: [...ws.map((w) => w.id), brute.id], bunker: b.id });
    run(m, 5);
    expect(aboardOf(m, b)).toBe(6);
    expect(brute.inside).toBe(0);
    expect(issue(m, 1, { type: 'unload', id: b.id })).toBeNull();
    expect(ws.every((w) => w.inside === 0)).toBe(true);
  });
});
