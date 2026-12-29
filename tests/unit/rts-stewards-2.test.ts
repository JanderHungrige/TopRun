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
import { stepShields, WEAVE_RATE } from '../../src/game/rts/shields';
import { SNARE_PACE, snarePace } from '../../src/game/rts/snares';

// The Stewards' eleven of wave 17 (docs 204, 205): the light chamber's six and the cradle's five, their needs, the
// weave, the veil, the binder's snare, the glimmer that finds the hidden, the fliers' targets, the ferry and the
// luminary's chain. Set up in the open south of the ridge, workers taken off.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20 && !m.result; i++) stepMatch(m);
};
const arena = (): Match => {
  const m = makeMatch(SKIRMISH_MAP, 1, { family: 'steward', fog: false });
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
};
const untilShot = (m: Match, u: Unit, seconds = 5): void => {
  for (let i = 0; i < seconds * 20 && u.exp === 0; i++) stepMatch(m);
};
const hold = (m: Match, ...us: Unit[]): void => void issue(m, us[0]!.side, { type: 'stop', ids: us.map((u) => u.id) });

const CHAMBER: readonly UnitKind[] = ['duelist', 'glint', 'piercer', 'binder', 'weaver', 'shroud'];
const CRADLE: readonly UnitKind[] = ['glimmer', 'dart', 'ferry', 'sail', 'luminary'];

describe('Stewards II: making them (docs 204, 205)', () => {
  it('the chamber trains the six: duelists and glints at once, three from ascension 1, the shroud from 2', () => {
    expect(BUILDINGS.chamber.trains).toEqual(expect.arrayContaining([...CHAMBER]));
    const m = arena();
    expect(CHAMBER.map((k) => locked(m, 1, k))).toEqual([false, false, true, true, true, true]);
    m.levels[1].ascension = 1;
    expect(CHAMBER.map((k) => locked(m, 1, k))).toEqual([false, false, false, false, false, true]);
    m.levels[1].ascension = 2;
    expect(CHAMBER.map((k) => locked(m, 1, k))).toEqual(CHAMBER.map(() => false));
  });

  it('the cradle trains the five: glimmer and dart with it, the ferry from ascension 1, sail and luminary from 2', () => {
    expect(BUILDINGS.cradle.trains).toEqual(expect.arrayContaining([...CRADLE]));
    const m = arena();
    m.levels[1].ascension = 1;
    expect(CRADLE.map((k) => locked(m, 1, k))).toEqual([false, false, false, true, true]);
    m.levels[1].ascension = 2;
    expect(CRADLE.map((k) => locked(m, 1, k))).toEqual(CRADLE.map(() => false));
  });

  it('the family has seventeen kinds, all side 1 with a shield, none metal; four of the new ones fly', () => {
    expect(FAMILY.steward.units).toHaveLength(17);
    for (const k of [...CHAMBER, ...CRADLE]) {
      expect([UNITS[k].side, UNITS[k].metal ?? false, (UNITS[k].shield ?? 0) > 0], k).toEqual([1, false, true]);
    }
    expect([...CHAMBER, ...CRADLE].filter((k) => UNITS[k].air)).toEqual(['glimmer', 'dart', 'ferry', 'sail']);
  });
});

describe('The chamber\'s six (doc 204)', () => {
  it('a duelist cuts a rifle squad at close range and cannot hit a flier', () => {
    expect(canHit(UNITS.duelist.weapon, true)).toBe(false);
    const m = arena();
    const d = addUnit(m, 1, 'duelist', 30, 40);
    const r = addUnit(m, 0, 'rifleman', 30, 41.5);
    hold(m, r);
    untilShot(m, d);
    expect(r.hp).toBeLessThan(UNITS.rifleman.hp);
    expect(Math.hypot(d.x - r.x, d.y - r.y) - UNITS.duelist.radius - UNITS.rifleman.radius).toBeLessThanOrEqual(0.5);
  });

  it('a glint shoots a gunship and never takes a tank', () => {
    expect([canHit(UNITS.glint.weapon, true), canHit(UNITS.glint.weapon, false)]).toEqual([true, false]);
    const m = arena();
    const g = addUnit(m, 1, 'glint', 30, 40);
    const tank = addUnit(m, 0, 'tank', 30, 44);
    hold(m, tank);
    run(m, 2);
    expect(g.target).toBe(0);
    const ship = addUnit(m, 0, 'gunship', 30, 46);
    hold(m, ship);
    untilShot(m, g);
    expect(ship.hp).toBeLessThan(UNITS.gunship.hp);
  });

  it('a binder\'s beam holds a tank at half speed', () => {
    const m = arena();
    const b = addUnit(m, 1, 'binder', 30, 40);
    const tank = addUnit(m, 0, 'tank', 30, 46);
    hold(m, tank);
    untilShot(m, b);
    expect(tank.snared).toBeGreaterThan(UNITS.binder.weapon.snare! - 0.2);
    expect(snarePace(tank)).toBe(SNARE_PACE);
  });

  it('a weaver brings a lancer\'s shield back under fire; without one it stays down', () => {
    const shieldAfter = (weaver: boolean): number => {
      const m = arena();
      const l = addUnit(m, 1, 'lancer', 30, 40);
      if (weaver) addUnit(m, 1, 'weaver', 32, 40);
      [l.shield, l.calm] = [0, 0];
      stepShields(m);
      return l.shield;
    };
    expect(shieldAfter(false)).toBe(0);
    expect(shieldAfter(true)).toBeCloseTo(UNITS.lancer.shield! * WEAVE_RATE, 5);
  });

  it('a lancer next to a shroud hides once it stood still; walked out of the veil it is seen', () => {
    const m = arena();
    const l = addUnit(m, 1, 'lancer', 30, 40);
    addUnit(m, 1, 'shroud', 31.5, 40);
    run(m, CAMO_AFTER + 0.6);
    expect(l.hidden).toBe(true);
    issue(m, 1, { type: 'move', ids: [l.id], x: 30, y: 30 });
    run(m, 5);
    expect(l.hidden).toBe(false);
    const alone = addUnit(m, 1, 'lancer', 44, 30);
    run(m, CAMO_AFTER + 0.6);
    expect(alone.hidden).toBe(false);
  });
});

describe('The cradle\'s five (doc 205)', () => {
  it('a hidden sniper is given away by a glimmer within 7 cells and hides again when it leaves', () => {
    const m = arena();
    const s = addUnit(m, 0, 'sniper', 30, 40);
    run(m, CAMO_AFTER + 0.6);
    expect(s.hidden).toBe(true);
    const g = addUnit(m, 1, 'glimmer', 30, 46);
    hold(m, g);
    run(m, 0.6);
    expect(s.hidden).toBe(false);
    g.x = 30;
    g.y = 60;
    run(m, 0.6);
    expect(s.hidden).toBe(true);
  });

  it('a dart shoots a gunship, not a tank; a sail burns a barracks and cannot aim at a flier', () => {
    expect([canHit(UNITS.dart.weapon, true), canHit(UNITS.dart.weapon, false)]).toEqual([true, false]);
    expect([canHit(UNITS.sail.weapon, true), canHit(UNITS.sail.weapon, false)]).toEqual([false, true]);
    const m = arena();
    const site = addBuilding(m, 0, 'barracks', 29, 44, true);
    const sail = addUnit(m, 1, 'sail', 30.5, 40);
    issue(m, 1, { type: 'attack', ids: [sail.id], target: site.id });
    untilShot(m, sail, 10);
    expect(BUILDINGS.barracks.hp - site.hp).toBeGreaterThan(UNITS.sail.weapon.damage);
  });

  it('a ferry takes six lancers, not a seventh nor a caller; unloads them; shot down it takes its riders along', () => {
    const m = arena();
    const f = addUnit(m, 1, 'ferry', 30, 40);
    const ls = Array.from({ length: 7 }, (_, i) => addUnit(m, 1, 'lancer', 27 + i, 43));
    const caller = addUnit(m, 1, 'caller', 30, 37);
    issue(m, 1, { type: 'enter', ids: [...ls.map((l) => l.id), caller.id], bunker: f.id });
    run(m, 5);
    expect(aboardOf(m, f)).toBe(6);
    expect([ls.filter((l) => l.inside === f.id).length, caller.inside]).toEqual([6, 0]);
    expect(issue(m, 1, { type: 'unload', id: f.id })).toBeNull();
    expect(ls.every((l) => l.inside === 0)).toBe(true);
    issue(m, 1, { type: 'enter', ids: [ls[0]!.id], bunker: f.id });
    run(m, 3);
    expect(ls[0]!.inside).toBe(f.id);
    f.hp = 0;
    run(m, 0.1);
    expect(ls[0]!.hp).toBe(0);
  });

  it('a luminary\'s beam leaps from one rifle squad to the next two, for half', () => {
    const m = arena();
    const lum = addUnit(m, 1, 'luminary', 30, 40);
    const squads = [addUnit(m, 0, 'rifleman', 30, 47), addUnit(m, 0, 'rifleman', 32, 47), addUnit(m, 0, 'rifleman', 34, 47)];
    hold(m, ...squads);
    untilShot(m, lum);
    const lost = squads.map((s) => UNITS.rifleman.hp - s.hp).sort((a, b) => b - a);
    expect(lost.every((d) => d > 0)).toBe(true);
    expect(lost[2]!).toBeLessThan(lost[0]!);
  });
});
