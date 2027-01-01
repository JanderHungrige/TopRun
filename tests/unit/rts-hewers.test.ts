import { describe, expect, it } from 'vitest';
import { BLIZZARD, COAT, DOUSE, FROSTY, HORN } from '../../src/data/rts/cold';
import { FAMILY, familyOfBuilding, familyOfKind } from '../../src/data/rts/families';
import { BUILDINGS, UNITS } from '../../src/data/rts/match-kinds';
import { NEEDS } from '../../src/data/rts/research';
import { callSnow, isDoused } from '../../src/game/rts/douse';
import { burns, stampHeat } from '../../src/game/rts/heat';
import { coatShare, frostPace, frostYield, hewn } from '../../src/game/rts/ice-coat';
import { heavy, weighs } from '../../src/game/rts/ice';
import { addBuilding, type Building, type Match, type Unit } from '../../src/game/rts/match';
import { shoot } from '../../src/game/rts/match-combat';
import { issue } from '../../src/game/rts/match-orders';
import { Buckets } from '../../src/game/rts/spatial';
import { rawFor, shieldMax, stepShields } from '../../src/game/rts/shields';
import { leavesWreck } from '../../src/game/rts/wrecks';
import { armourOf } from '../../src/game/rts/match-tech';
import { familiesOn, onMap, pairsOn, tapFamily } from '../../src/game/rts/skirmish';
import { put, run, snow, winter } from './rts-winter-kit';

const field = (): Match => winter(snow(), 1, { family: 'hewer' });
const fire = (m: Match, kind: 'heater' | 'brazier', cx: number, cy: number): Building => {
  const b = addBuilding(m, 0, kind, cx, cy, true);
  m.fuel[0] = 500;
  stampHeat(m);
  return b;
};
/** One shot of a unit at a target, whatever the range. */
const hit = (m: Match, by: Unit, t: Unit | Building): void => {
  const buckets = new Buckets(m.cells);
  buckets.fill(m.units);
  shoot(m, by, UNITS[by.kind].weapon, t, buckets);
};
const snowing = (m: Match): void => void (m.cold && Object.assign(m.cold.storm, { left: BLIZZARD.lasts, told: true }));

describe('The Ice Hewers (doc 274): the tables', () => {
  it('are side 1 throughout, each made by a building of theirs, with a coat of ice', () => {
    for (const k of FAMILY.hewer.units) {
      expect(UNITS[k].side, k).toBe(1);
      expect(UNITS[k].shield, k).toBeGreaterThan(0);
      expect(familyOfKind(k)).toBe('hewer');
      expect(BUILDINGS[UNITS[k].madeBy].trains, k).toContain(k);
    }
    for (const k of FAMILY.hewer.builds) expect([familyOfBuilding(k), (BUILDINGS[k].shield ?? 0) > 0]).toEqual(['hewer', true]);
  });

  it('opens the yard with deep frost 1 and the beast with 2, and hardens everybody with each', () => {
    expect(NEEDS.sledyard).toEqual({ research: 'deepfrost', level: 1 });
    expect(NEEDS.shagback).toEqual({ research: 'deepfrost', level: 2 });
    const m = field();
    const was = armourOf(m, 1, 'axer');
    m.levels[1].deepfrost = 2;
    expect(armourOf(m, 1, 'axer')).toBe(was + 2);
  });

  it('breaks no ice, leaves no wreck', () => {
    for (const k of FAMILY.hewer.units) expect([weighs(k), heavy(k), leavesWreck(k)], k).toEqual([0, false, false]);
  });
});

describe('The coat of ice', () => {
  it('grows back in the cold after a calm, in a blizzard under fire, and melts beside a fire', () => {
    const m = field();
    const u = put(m, 1, 'axer', 40, 40);
    u.shield = 0;
    u.calm = 0;
    expect(coatShare(m, u)).toBe(0);
    for (let i = 0; i < COAT.calm + 5; i++) stepShields(m);
    expect(u.shield).toBeGreaterThan(0);
    u.calm = 0;
    snowing(m);
    expect(coatShare(m, u)).toBe(COAT.grows);
    fire(m, 'heater', 39, 39);
    expect(coatShare(m, u)).toBe(-COAT.melts);
    for (let i = 0; i < 20; i++) stepShields(m);
    expect(u.shield).toBe(0);
  });

  it('melts and grows in the match itself, whoever else is on the field', () => {
    const m = field();
    const [far, near] = [put(m, 1, 'axer', 40, 40), put(m, 1, 'axer', 30, 30)];
    fire(m, 'heater', 29, 29);
    far.shield = 0;
    run(m, 8);
    expect([far.shield > 0, near.shield]).toEqual([true, 0]);
  });

  it('is taken twice as fast by a flame', () => {
    const m = field();
    const u = put(m, 1, 'axer', 40, 40);
    const w = UNITS.flamer.weapon;
    expect(rawFor(w, u)).toBe(w.damage * COAT.flame);
    expect(rawFor({ ...w, burns: false }, u)).toBe(w.damage);
    expect(shieldMax(u)).toBe(UNITS.axer.shield);
  });
});

describe('Their pace and their ice', () => {
  it('is quicker in a blizzard, sleds on a lake, slower on warm ground without the coat', () => {
    const m = winter(snow({ lakes: [[20, 20, 30, 30]] }), 1, { family: 'hewer' });
    const sled = put(m, 1, 'sledge', 25, 25);
    const axe = put(m, 1, 'axer', 40, 40);
    expect([frostPace(m, sled), frostPace(m, axe)]).toEqual([FROSTY.slide, 1]);
    snowing(m);
    expect(frostPace(m, axe)).toBe(FROSTY.storm);
    fire(m, 'heater', 39, 39);
    expect(frostPace(m, axe)).toBe(1); // the coat holds the warmth off for a while
    axe.shield = 0;
    expect(frostPace(m, axe)).toBe(FROSTY.warm);
  });

  it('grows blue ice in the cold, twice as much in a blizzard, none where it is warm', () => {
    const m = field();
    const hall = m.buildings.find((b) => b.kind === 'icehall') as Building;
    expect([hewn(hall), frostYield(m, hall)]).toEqual([true, 1]);
    const was = m.fuel[1];
    run(m, 10);
    expect(m.fuel[1] - was).toBeCloseTo(10 * (BUILDINGS.icehall.presses ?? 0), 1);
    snowing(m);
    expect(frostYield(m, hall)).toBe(FROSTY.yield);
    fire(m, 'heater', hall.cx - 4, hall.cy);
    expect(frostYield(m, hall)).toBe(0);
  });
});

describe('What they do to the commander\'s warmth', () => {
  it('chills whom a block hits', () => {
    const m = field();
    const u = put(m, 0, 'rifleman', 30, 30);
    const was = u.warm;
    hit(m, put(m, 1, 'icethrower', 33, 30), u);
    expect(u.warm).toBe(was - (UNITS.icethrower.weapon.chills ?? 0));
  });

  it('puts a drum out for good, a heat plant for a while', () => {
    const m = field();
    const [drum, plant] = [fire(m, 'brazier', 30, 30), fire(m, 'heater', 36, 30)];
    const u = put(m, 1, 'damper', 33, 33);
    hit(m, u, drum);
    hit(m, u, plant);
    expect([drum.burnt, drum.hp <= 0, burns(plant)]).toEqual([true, true, false]);
    expect(m.events.filter((e) => e.type === 'doused')).toHaveLength(2);
    m.units = [];
    run(m, DOUSE.heater - 2);
    expect(burns(plant)).toBe(false);
    run(m, 3);
    expect(burns(plant)).toBe(true);
  });

  it('puts a field kitchen out, and a snuffer looks for a fire before anybody who shoots', () => {
    const m = field();
    const k = put(m, 0, 'kitchen', 30, 30);
    const u = put(m, 1, 'damper', 33, 30);
    put(m, 0, 'engineer', 33, 31);
    run(m, 1.5);
    expect(u.target === k.id || (m.cold !== null && isDoused(m.cold, k.id))).toBe(true);
  });

  it('shows a drift stalker up where it is warm', () => {
    const m = field();
    const u = put(m, 1, 'driftstalker', 40, 40);
    run(m, 6);
    expect(u.hidden).toBe(true);
    fire(m, 'brazier', 41, 40);
    run(m, 1);
    expect(u.hidden).toBe(false);
  });
});

describe('The storm caller\'s horn', () => {
  it('brings a blizzard once it has been blown to the end', () => {
    const m = field();
    const u = put(m, 1, 'stormcaller', 40, 40);
    expect(callSnow(m, 1, u.id)).toBeNull();
    expect(issue(m, 1, { type: 'snow', id: u.id })).toBe('locked');
    run(m, HORN.blows - 0.5);
    expect(m.cold?.storm.left).toBe(0);
    run(m, 1);
    expect(m.cold?.storm.left).toBeGreaterThan(0);
    expect(m.cold?.hornFrom).toBeGreaterThan(m.time + HORN.every - 2);
  });

  it('brings none when the blower falls first or is sent off', () => {
    for (const stop of ['falls', 'goes'] as const) {
      const m = field();
      const u = put(m, 1, 'stormcaller', 40, 40);
      issue(m, 1, { type: 'snow', id: u.id });
      run(m, 2);
      if (stop === 'falls') u.hp = 0;
      else issue(m, 1, { type: 'move', ids: [u.id], x: 50, y: 50 });
      run(m, HORN.blows);
      expect([m.cold?.storm.left, m.cold?.horn], stop).toEqual([0, null]);
    }
  });

  it('is nobody else\'s, and does nothing where there is no winter', () => {
    const m = field();
    expect(issue(m, 1, { type: 'snow', id: put(m, 1, 'axer', 40, 40).id })).toBe('kind');
    const dry = winter(snow({}, { world: 'desert' }), 1, { family: 'hewer' });
    expect(issue(dry, 1, { type: 'snow', id: put(dry, 1, 'stormcaller', 40, 40).id })).toBe('kind');
  });
});

describe('Where they are met', () => {
  it('is the winter alone', () => {
    expect([familiesOn('dunes').includes('hewer'), familiesOn('snowfall').includes('hewer')]).toEqual([false, true]);
    const c = tapFamily({ map: 'snowfall', family: 'warpack', ally: null, level: 'normal' }, 'hewer');
    expect(c.family).toBe('hewer');
    expect(onMap(c, 'dunes').family).toBe('warpack');
    expect(tapFamily({ ...c, map: 'dunes', family: 'swarm' }, 'hewer').family).toBe('swarm');
    expect([pairsOn('dunes').length, pairsOn('cutoff').length, pairsOn('sunwell').length]).toEqual([0, 3, 6]);
  });
});
