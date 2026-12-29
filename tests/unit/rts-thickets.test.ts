import { describe, expect, it } from 'vitest';
import type { MatchMap } from '../../src/data/rts/match-map';
import { UNITS } from '../../src/data/rts/match-kinds';
import { terrain } from '../../src/data/rts/terrain-kit';
import { giveAway, seesThing, updateVision } from '../../src/game/rts/fog';
import { addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { issue } from '../../src/game/rts/match-orders';
import { stepMatch } from '../../src/game/rts/match-step';
import { buildable, terrainOf } from '../../src/game/rts/terrain';
import {
  BURN, BURNING, BURNT, FIRE_DPS, GREEN, igniteHit, SPREAD_AT, stepFires, THICKET_PACE, thicketPace,
} from '../../src/game/rts/thickets';

// The jungle's green (doc 223): on open ground only, no building on it, it slows the commander's and the Warpacks'
// ground units (not the Swarm's, not fliers), hides what stands in it from further than two cells, gives a shooter in
// it away, and burns — flame always, the commander's explosives after Incendiary Shells — eight seconds, spreading once.

/** A small map: green over 8–23 square, a river across rows 26–27 that the green does not cover. */
const GREEN_MAP: MatchMap = {
  id: 'canopy',
  world: 'jungle',
  cells: 32,
  rocks: [[12, 12, 12, 12]],
  terrain: terrain({ rivers: [[0, 26, 31, 27]], thickets: [[8, 8, 23, 23], [0, 25, 31, 28]] }),
  patches: [],
  vents: [],
  starts: { 0: { cx: 1, cy: 1 }, 1: { cx: 28, cy: 1 } },
  workers: 0,
  minerals: 1000,
};

function green(seed = 1): Match {
  const m = makeMatch(GREEN_MAP, seed);
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
}

const cell = (m: Match, x: number, y: number): number => m.ground.brush[y * m.cells + x] ?? -1;
const burnFor = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20; i++) stepFires(m, 0.05);
};

describe('The green: ground and building (doc 223)', () => {
  it('lies on open ground only, not in rivers nor under trees', () => {
    const g = terrainOf(GREEN_MAP);
    expect(g.brush[10 * 32 + 10]).toBe(GREEN);
    expect(g.brush[26 * 32 + 5]).toBe(0);
    expect(g.brush[25 * 32 + 5]).toBe(GREEN);
    expect(g.brush[12 * 32 + 12]).toBe(0);
  });

  it('takes no building while green or burning, and does once burnt', () => {
    const m = green();
    expect(buildable(m.ground, 32, 2, 10, 2)).toBe(true);
    expect(buildable(m.ground, 32, 7, 10, 2)).toBe(false);
    m.ground.brush.fill(BURNING, 0, 32 * 32);
    expect(buildable(m.ground, 32, 2, 10, 2)).toBe(false);
    m.ground.brush.fill(BURNT, 0, 32 * 32);
    expect(buildable(m.ground, 32, 7, 10, 2)).toBe(true);
  });
});

describe('The green: pace and sight (doc 223)', () => {
  it('slows the commander\'s ground units, not the Swarm\'s nor fliers', () => {
    const m = green();
    expect(thicketPace(m, addUnit(m, 0, 'rifleman', 10.5, 10.5))).toBe(THICKET_PACE);
    expect(thicketPace(m, addUnit(m, 0, 'rifleman', 3.5, 3.5))).toBe(1);
    expect(thicketPace(m, addUnit(m, 1, 'warrior', 10.5, 10.5))).toBe(1);
    expect(thicketPace(m, addUnit(m, 0, 'gunship', 10.5, 10.5))).toBe(1);
  });

  it('hides a unit in it from further than two cells; a flier, a flare or a unit beside it sees in', () => {
    for (const how of ['none', 'near', 'flier', 'flare'] as const) {
      const m = green();
      addUnit(m, 0, 'rifleman', 4.5, 14.5);
      const hidden = addUnit(m, 1, 'rifleman', 10.5, 14.5);
      if (how === 'near') addUnit(m, 0, 'rifleman', 8.5, 14.5);
      if (how === 'flier') addUnit(m, 0, 'gunship', 4.5, 13.5);
      if (how === 'flare') m.flares.push({ side: 0, x: 10.5, y: 14.5, left: 10 });
      updateVision(m);
      expect(seesThing(m, 0, hidden), how).toBe(how !== 'none');
    }
  });

  it('a unit in the green sees out, and firing from it gives it away', () => {
    const m = green();
    const outside = addUnit(m, 0, 'rifleman', 4.5, 14.5);
    const inside = addUnit(m, 1, 'rifleman', 9.5, 14.5);
    updateVision(m);
    expect(seesThing(m, 1, outside)).toBe(true);
    giveAway(m, inside, outside);
    expect(m.ground.reveals).toEqual([expect.objectContaining({ id: inside.id, side: 0 })]);
    updateVision(m);
    expect(seesThing(m, 0, inside)).toBe(true);
  });
});

describe('The green: fire (doc 223)', () => {
  const flame = UNITS.flamer.weapon;
  const mortar = UNITS.mortar.weapon;

  it('catches from flame, from the commander\'s explosives only after Incendiary Shells, never from the enemy\'s', () => {
    const m = green();
    igniteHit(m, 0, mortar, 10.5, 10.5);
    igniteHit(m, 1, mortar, 14.5, 14.5);
    expect(m.ground.fires).toHaveLength(0);
    igniteHit(m, 0, flame, 10.5, 10.5);
    expect(cell(m, 10, 10)).toBe(BURNING);
    expect(m.events.filter((e) => e.type === 'fire').length).toBe(m.ground.fires.length);
    m.levels[0].incendiary = 1;
    igniteHit(m, 0, mortar, 18.5, 18.5);
    expect(cell(m, 18, 18)).toBe(BURNING);
    expect(m.ground.fires.length).toBeGreaterThan(3);
    igniteHit(m, 1, mortar, 3.5, 3.5);
    expect(cell(m, 3, 3)).toBe(0);
  });

  it('burns eight seconds, spreads once at three to green neighbours only, and leaves burnt ground', () => {
    const m = green();
    igniteHit(m, 0, { ...flame, splash: 0 }, 8.5, 8.5);
    expect(m.ground.fires).toHaveLength(1);
    burnFor(m, SPREAD_AT - 0.2);
    expect(m.ground.fires).toHaveLength(1);
    burnFor(m, 0.4);
    const caught = m.ground.fires.length - 1;
    expect(caught).toBeGreaterThanOrEqual(0);
    expect(caught).toBeLessThanOrEqual(2);
    burnFor(m, BURN - SPREAD_AT);
    expect(cell(m, 8, 8)).toBe(BURNT);
    expect(m.events.some((e) => e.type === 'burnt' && e.x === 8.5 && e.y === 8.5)).toBe(true);
    expect(cell(m, 7, 8)).toBe(0);
  });

  it('spreads the same way from the same seed', () => {
    const burnt = (seed: number): number[] => {
      const m = green(seed);
      igniteHit(m, 0, flame, 15.5, 15.5);
      burnFor(m, 40);
      return [...m.ground.brush].map((b, i) => (b === BURNT ? i : -1)).filter((i) => i >= 0);
    };
    expect(burnt(7)).toEqual(burnt(7));
    expect(burnt(7).length).toBeGreaterThan(1);
  });

  it('hurts a ground unit standing in it, not a flier over it', () => {
    const m = green();
    igniteHit(m, 0, { ...flame, splash: 0 }, 10.5, 10.5);
    const squad = addUnit(m, 1, 'warrior', 10.5, 10.5);
    const flier = addUnit(m, 1, 'glider', 10.5, 10.5);
    const [hp, air] = [squad.hp, flier.hp];
    burnFor(m, 1);
    expect(hp - squad.hp).toBeCloseTo(FIRE_DPS, 0);
    expect(flier.hp).toBe(air);
  });
});

describe('The BURN order (doc 223)', () => {
  it('sends a flame team into range of the green to set it alight; refused for rifles and on bare ground', () => {
    const m = green();
    const flame = addUnit(m, 0, 'flamer', 3.5, 14.5);
    const rifles = addUnit(m, 0, 'rifleman', 3.5, 16.5);
    expect(issue(m, 0, { type: 'burn', ids: [rifles.id], x: 12.5, y: 14.5 })).toBe('kind');
    expect(issue(m, 0, { type: 'burn', ids: [flame.id], x: 3.5, y: 3.5 })).toBe('place');
    expect(issue(m, 0, { type: 'burn', ids: [flame.id, rifles.id], x: 12.5, y: 14.5 })).toBeNull();
    expect(rifles.order.type).not.toBe('burn');
    for (let i = 0; i < 20 * 12 && cell(m, 12, 14) === GREEN; i++) stepMatch(m);
    expect(cell(m, 12, 14)).toBe(BURNING);
    expect(Math.hypot(flame.x - 12.5, flame.y - 14.5)).toBeLessThanOrEqual(UNITS.flamer.weapon.range);
    stepMatch(m);
    expect(flame.order.type).toBe('idle');
  });

  it('takes the commander\'s mortars once Incendiary Shells is researched', () => {
    const m = green();
    const mortar = addUnit(m, 0, 'mortar', 3.5, 14.5);
    expect(issue(m, 0, { type: 'burn', ids: [mortar.id], x: 12.5, y: 14.5 })).toBe('kind');
    m.levels[0].incendiary = 1;
    expect(issue(m, 0, { type: 'burn', ids: [mortar.id], x: 12.5, y: 14.5 })).toBeNull();
  });
});
