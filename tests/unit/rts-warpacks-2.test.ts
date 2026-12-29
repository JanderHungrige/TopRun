import { describe, expect, it } from 'vitest';
import { FAMILY } from '../../src/data/rts/families';
import { BUILDINGS, canHit, UNITS, type UnitKind } from '../../src/data/rts/match-kinds';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { aboardOf, HURT } from '../../src/game/rts/carrier';
import { DRUM_PACE } from '../../src/game/rts/drums';
import { addBuilding, addUnit, makeMatch, type Match, type Unit } from '../../src/game/rts/match';
import { hitFor } from '../../src/game/rts/match-combat';
import { issue } from '../../src/game/rts/match-orders';
import { stepMatch } from '../../src/game/rts/match-step';
import { locked } from '../../src/game/rts/match-tech';
import { CAMO_AFTER } from '../../src/game/rts/recon';
import { SNARE_PACE, snarePace } from '../../src/game/rts/snares';

// The Warpacks' eleven of wave 16 (docs 199, 200): the pit's six and the scrapyard's five, their needs, the harpoon's
// snare, the drummer's beat, the patchers, the skulkers' ambush, the torchers' fire, the rattler, the hauler, the blimp
// and the hurler. Set up in the open south of the ridge, workers taken off.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20 && !m.result; i++) stepMatch(m);
};
const arena = (): Match => {
  const m = makeMatch(SKIRMISH_MAP, 1, { family: 'warpack', fog: false });
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
};
/** Steps until the unit has fired once (at most `seconds`). */
const untilShot = (m: Match, u: Unit, seconds = 5): void => {
  for (let i = 0; i < seconds * 20 && u.exp === 0; i++) stepMatch(m);
};

const PIT: readonly UnitKind[] = ['gunner', 'torch', 'harpooner', 'skulker', 'patcher', 'drummer'];
const YARD: readonly UnitKind[] = ['racer', 'rattler', 'hauler', 'blimp', 'hurler'];

describe('Warpacks II: making them (docs 199, 200)', () => {
  it('the pit trains the six, gunners at once and the rest from renown 1', () => {
    expect(BUILDINGS.pit.trains).toEqual(expect.arrayContaining([...PIT]));
    const m = arena();
    expect(PIT.map((k) => locked(m, 1, k))).toEqual([false, true, true, true, true, true]);
    m.levels[1].renown = 1;
    expect(PIT.map((k) => locked(m, 1, k))).toEqual(PIT.map(() => false));
  });

  it('the scrapyard trains the five, blimp and hurler from renown 2', () => {
    expect(BUILDINGS.yard.trains).toEqual(expect.arrayContaining([...YARD]));
    const m = arena();
    m.levels[1].renown = 1;
    expect(YARD.map((k) => locked(m, 1, k))).toEqual([false, false, false, true, true]);
    m.levels[1].renown = 2;
    expect(YARD.map((k) => locked(m, 1, k))).toEqual(YARD.map(() => false));
  });

  it('the family has eighteen kinds, side 1, and the yard\'s five are metal and leave a wreck', () => {
    expect(FAMILY.warpack.units).toHaveLength(18);
    for (const k of [...PIT, ...YARD]) expect(UNITS[k].side, k).toBe(1);
    for (const k of YARD) expect(UNITS[k].metal, k).toBe(true);
    const m = arena();
    const before = m.wrecks.length;
    const r = addUnit(m, 1, 'racer', 30, 40);
    r.hp = 0;
    run(m, 0.1);
    expect(m.wrecks.length).toBe(before + 1);
    expect(m.wrecks.at(-1)?.look).toBe('racer');
  });
});

describe('The harpoon snare (doc 199)', () => {
  it('a hit holds a tank at half speed until the snare runs out; a rifle squad is not held', () => {
    const m = arena();
    const h = addUnit(m, 1, 'harpooner', 30, 40);
    const tank = addUnit(m, 0, 'tank', 30, 46);
    issue(m, 0, { type: 'stop', ids: [tank.id] });
    untilShot(m, h);
    expect(tank.snared).toBeGreaterThan(UNITS.harpooner.weapon.snare! - 0.2);
    expect([snarePace(tank), tank.snaredBy]).toEqual([SNARE_PACE, h.id]);
    h.hp = 0;
    run(m, 3);
    expect([tank.snared, snarePace(tank)]).toEqual([0, 1]);
    const n = arena();
    const h2 = addUnit(n, 1, 'harpooner', 30, 40);
    const squad = addUnit(n, 0, 'rifleman', 30, 46);
    issue(n, 0, { type: 'stop', ids: [squad.id] });
    untilShot(n, h2);
    expect(squad.snared).toBe(0);
  });

  it('a snared tank covers half the ground on the same way', () => {
    const way = (snared: number): number => {
      const m = arena();
      const t = addUnit(m, 0, 'tank', 30, 46);
      t.snared = snared;
      issue(m, 0, { type: 'move', ids: [t.id], x: 30, y: 36 });
      run(m, 2);
      return Math.hypot(t.x - 30, t.y - 46);
    };
    expect(way(99) / way(0)).toBeCloseTo(SNARE_PACE, 1);
  });
});

describe("The drummer's beat (doc 199)", () => {
  const brawlerCooldown = (drummers: readonly [number, number][]): number => {
    const m = arena();
    const b = addUnit(m, 1, 'brawler', 30, 40);
    addUnit(m, 0, 'rifleman', 30, 41.3);
    for (const [x, y] of drummers) addUnit(m, 1, 'drummer', x, y);
    untilShot(m, b);
    return b.cooldown / UNITS.brawler.weapon.cooldown;
  };

  it('a pack within reach of a drummer cools down a fifth faster; two drummers are one beat; out of reach none', () => {
    expect(brawlerCooldown([[33, 38]])).toBeCloseTo(DRUM_PACE, 5);
    expect(brawlerCooldown([[33, 38], [27, 38]])).toBeCloseTo(DRUM_PACE, 5);
    expect(brawlerCooldown([[40, 30]])).toBeCloseTo(1, 5);
    expect(brawlerCooldown([])).toBeCloseTo(1, 5);
  });
});

describe('Patchers, skulkers and torchers (doc 199)', () => {
  it('patchers mend a hurt pack next to them, and walk over to one they see', () => {
    const m = arena();
    const b = addUnit(m, 1, 'brawler', 30, 40);
    b.hp = 200;
    addUnit(m, 1, 'patcher', 31, 40);
    run(m, 4);
    expect(b.hp).toBeGreaterThan(205); // a pack short of figures mends at half the rate (doc 168)
    const far = addUnit(m, 1, 'brawler', 30, 47);
    far.hp = 150;
    b.hp = UNITS.brawler.hp;
    run(m, 6);
    expect(far.hp).toBeGreaterThan(155);
  });

  it('skulkers hide standing still, and their first shot from hiding does twice the damage', () => {
    const m = arena();
    const s = addUnit(m, 1, 'skulker', 30, 40);
    run(m, CAMO_AFTER + 0.5);
    expect(s.hidden).toBe(true);
    const tank = addUnit(m, 0, 'tank', 30, 43.6);
    issue(m, 0, { type: 'stop', ids: [tank.id] });
    const full = tank.hp;
    untilShot(m, s);
    const one = hitFor(m, UNITS.skulker.weapon, tank) * 3; // three figures, no splash on a single target
    expect(full - tank.hp).toBeCloseTo(one * 2, 0);
    expect(s.hidden).toBe(false);
  });

  it('a torch team burns riflemen in a trench as hard as in the open', () => {
    const hurtIn = (trench: boolean): number => {
      const m = arena();
      if (trench) addBuilding(m, 0, 'trench', 30, 45, true);
      const r = addUnit(m, 0, 'rifleman', 30.5, 45.5);
      issue(m, 0, { type: 'stop', ids: [r.id] });
      const t = addUnit(m, 1, 'torch', 30.5, 42.5);
      untilShot(m, t);
      return UNITS.rifleman.hp - r.hp;
    };
    expect(hurtIn(true)).toBeGreaterThan(0);
    expect(hurtIn(true)).toBeCloseTo(hurtIn(false), 5);
  });
});

describe('Rattler, hauler, blimp and hurler (doc 200)', () => {
  it('a rattler shoots a gunship and never takes a tank', () => {
    expect([canHit(UNITS.rattler.weapon, true), canHit(UNITS.rattler.weapon, false)]).toEqual([true, false]);
    const m = arena();
    const r = addUnit(m, 1, 'rattler', 30, 40);
    const tank = addUnit(m, 0, 'tank', 30, 44);
    issue(m, 0, { type: 'stop', ids: [tank.id] });
    run(m, 2);
    expect([r.target, tank.hp]).toEqual([0, UNITS.tank.hp]);
    const g = addUnit(m, 0, 'gunship', 30, 46);
    issue(m, 0, { type: 'stop', ids: [g.id] });
    untilShot(m, r);
    expect(g.hp).toBeLessThan(UNITS.gunship.hp);
  });

  it('a hauler takes two brawler packs, not a third; unloads both; destroyed in the open, lets them out hurt', () => {
    const m = arena();
    const h = addUnit(m, 1, 'hauler', 30, 40);
    const packs = [addUnit(m, 1, 'brawler', 28, 42), addUnit(m, 1, 'brawler', 32, 42), addUnit(m, 1, 'brawler', 30, 43)];
    issue(m, 1, { type: 'enter', ids: packs.map((p) => p.id), bunker: h.id });
    run(m, 4);
    expect(aboardOf(m, h)).toBe(10);
    expect(packs.filter((p) => p.inside === h.id)).toHaveLength(2);
    expect(issue(m, 1, { type: 'unload', id: h.id })).toBeNull();
    expect(packs.every((p) => p.inside === 0)).toBe(true);
    issue(m, 1, { type: 'enter', ids: [packs[0]!.id], bunker: h.id });
    run(m, 3);
    expect(packs[0]!.inside).toBe(h.id);
    h.hp = 0;
    run(m, 0.1);
    expect(packs[0]!.inside).toBe(0);
    expect(packs[0]!.hp).toBeCloseTo(UNITS.brawler.hp * (1 - HURT), 0);
  });

  it('a blimp bombs a building hard and cannot aim at a flier; a hurler cannot hit a tank inside 3 cells but can at 9', () => {
    expect(canHit(UNITS.blimp.weapon, true)).toBe(false);
    const m = arena();
    const site = addBuilding(m, 0, 'barracks', 29, 44, true);
    const blimp = addUnit(m, 1, 'blimp', 30.5, 40);
    issue(m, 1, { type: 'attack', ids: [blimp.id], target: site.id });
    untilShot(m, blimp, 10);
    expect(BUILDINGS.barracks.hp - site.hp).toBeGreaterThan(UNITS.blimp.weapon.damage);
    const n = arena();
    const hurler = addUnit(n, 1, 'hurler', 30, 40);
    const close = addUnit(n, 0, 'tank', 30, 42);
    issue(n, 0, { type: 'stop', ids: [close.id] });
    run(n, 3);
    expect(close.hp).toBe(UNITS.tank.hp);
    close.x = 30;
    close.y = 40 + 9 + UNITS.hurler.radius + UNITS.tank.radius;
    untilShot(n, hurler, 8);
    expect(close.hp).toBeLessThan(UNITS.tank.hp);
  });
});
