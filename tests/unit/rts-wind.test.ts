import { describe, expect, it } from 'vitest';
import { GREENS } from '../../src/data/rts/greens';
import type { MatchMap } from '../../src/data/rts/match-map';
import { terrain } from '../../src/data/rts/terrain-kit';
import { seesThing, updateVision } from '../../src/game/rts/fog';
import { addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { BURNING, BURNT, GREEN, ignite, stepFires, thicketPace } from '../../src/game/rts/thickets';
import { between, catchChance, FORETOLD, stepWind, WIND_DIRS, type Blow } from '../../src/game/rts/wind';

// The steppe's tall grass and its wind (doc 260): it hides who goes on foot, burns with the wind and grows back.

const GRASS: MatchMap = {
  id: 'longgrass', world: 'steppe', cells: 48, rocks: [], terrain: terrain({ thickets: [[8, 8, 39, 39]] }), patches: [], vents: [],
  starts: { 0: { cx: 1, cy: 1 }, 1: { cx: 44, cy: 1 } }, workers: 0, minerals: 500,
};

function field(seed = 1, map = GRASS): Match {
  const m = makeMatch(map, seed);
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
}
const blow = (m: Match, dir: number, force: 0 | 1 | 2): void => void (m.wind = { dir, force, left: 999, next: null });
const count = (m: Match, kind: number): number => m.ground.brush.reduce((n, b) => n + (b === kind ? 1 : 0), 0);

describe('The wind (doc 260)', () => {
  it('blows only in the steppe, the same for the same seed', () => {
    expect(makeMatch({ ...GRASS, world: 'jungle' }, 1).wind).toBeNull();
    expect(makeMatch({ ...GRASS, world: 'desert' }, 1).wind).toBeNull();
    const run = (seed: number): string => {
      const m = field(seed);
      const out: string[] = [];
      for (let i = 0; i < 20 * 900; i++) {
        stepWind(m, 0.05);
        if (i % 400 === 0 && m.wind) out.push(`${m.wind.dir}${m.wind.force}`);
      }
      return out.join();
    };
    expect(run(4)).toBe(run(4));
    expect(run(4)).not.toBe(run(5));
  });

  it('turns by a quarter at most, a step of force at most, foretold a while before, and tells the change once', () => {
    const m = field(9);
    let was: Blow = { ...m.wind! };
    let told: Blow | null = null;
    let turns = 0;
    for (let i = 0; i < 20 * 1200; i++) {
      m.events.length = 0;
      stepWind(m, 0.05);
      const w = m.wind!;
      if (w.next) {
        expect(w.left).toBeLessThanOrEqual(FORETOLD);
        told = { ...w.next };
      }
      if (!m.events.some((e) => e.type === 'wind')) continue;
      turns += 1;
      expect({ dir: w.dir, force: w.force }).toEqual(told);
      expect(between(was.dir, w.dir)).toBeLessThanOrEqual(2);
      expect(Math.abs(was.force - w.force)).toBeLessThanOrEqual(1);
      was = { dir: w.dir, force: w.force };
    }
    expect(turns).toBeGreaterThan(7);
  });

  it('a neighbour downwind catches more surely than one upwind', () => {
    for (const force of [1, 2] as const) {
      const chances = [0, 1, 2, 3, 4].map((d) => catchChance({ dir: 0, force }, d, 0.3));
      expect([...chances].sort((a, b) => b - a)).toEqual(chances);
      expect(chances[0]! / Math.max(chances[4]!, 0.001)).toBeGreaterThan(10);
    }
    expect(WIND_DIRS.map((_, d) => catchChance(null, d, 0.3))).toEqual([0.3, 0, 0.3, 0, 0.3, 0, 0.3, 0]);
  });
});

describe('Grass that burns with the wind (doc 260)', () => {
  it('a fire runs downwind, much further than against it', () => {
    let [down, up] = [0, 0];
    for (let seed = 1; seed <= 8; seed++) {
      const m = field(seed);
      blow(m, 2, 2); // to the east
      ignite(m, 24 * 48 + 24, 0);
      for (let i = 0; i < 20 * 12; i++) stepFires(m, 0.05);
      m.ground.brush.forEach((b, i) => {
        if (b !== BURNING && b !== BURNT) return;
        if (i % 48 > 24) down += 1;
        if (i % 48 < 24) up += 1;
      });
    }
    expect(down).toBeGreaterThan(up * 6);
  });

  it('grows back after its while, not under a building', () => {
    const m = field();
    blow(m, 2, 0);
    ignite(m, 24 * 48 + 24, 0);
    for (let i = 0; i < 20 * 60; i++) stepFires(m, 0.05);
    expect(count(m, BURNT)).toBeGreaterThan(0);
    for (let i = 0; i < 20 * GREENS.steppe.regrow; i++) stepFires(m, 0.05);
    expect(count(m, BURNT)).toBe(0);
    expect(m.ground.brush[24 * 48 + 24]).toBe(GREEN);
  });

  it('hides who walks, not who drives or flies, and hardly slows', () => {
    const m = field();
    addUnit(m, 0, 'rifleman', 6, 20);
    const foes = (['gunner', 'walker', 'warrior'] as const).map((k, i) => addUnit(m, 1, k, 11.5, 18.5 + i));
    updateVision(m);
    expect(foes.map((u) => seesThing(m, 0, u))).toEqual([false, true, false]);
    addUnit(m, 0, 'rifleman', 10.2, 18.5);
    updateVision(m);
    expect(seesThing(m, 0, foes[0]!), 'seen from close by').toBe(true);
    expect(thicketPace(m, foes[0]!)).toBe(GREENS.steppe.pace);
    expect(GREENS.steppe.pace).toBeGreaterThan(GREENS.jungle.pace);
  });
});
