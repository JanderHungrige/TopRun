import { describe, expect, it } from 'vitest';
import { CALIBRE, CALIBRES, calibreOf, collapseOf } from '../../src/data/rts/calibres';
import { UNITS, type UnitKind } from '../../src/data/rts/match-kinds';
import { addBursts, BURSTS_MAX, burstsOf, CRATERS_MAX, fillCraters, newBursts, stepBursts, type Burst } from '../../src/game/rts/bursts';
import type { MatchEvent } from '../../src/game/rts/event-types';
import type { GroundKind } from '../../src/game/rts/terrain-types';
import { SHELL_LIFE } from '../../src/render/rts/shell-fx';

// Doc 277: which weapon throws up which calibre's earth, where the shells land, which bursts are shown and which craters stay.

const shot = (more: Partial<Extract<MatchEvent, { type: 'shot' }>>): MatchEvent => ({ type: 'shot', side: 0, look: 'cannon', x0: 0, y0: 0, x1: 10, y1: 12, n: 1, ...more });
const at = (calibre: Burst['calibre'], x: number, y: number, time = 0, scar = true): Burst => ({ calibre, x, y, at: time, pick: 0.5, scar, wet: null });
const onLand = (): GroundKind => 'open';

describe('calibres', () => {
  it('grow from the hand grenade to the demolition charge', () => {
    const deep = CALIBRES.map((c) => CALIBRE[c].deep);
    expect(deep).toEqual([...deep].sort((a, b) => a - b));
  });

  it('know the tank from the artillery behind the same kind of shot', () => {
    expect(calibreOf('cannon', 'tank')?.calibre).toBe('tank');
    expect(calibreOf('cannon', 'artillery')?.calibre).toBe('gun155');
    expect(calibreOf('mortar', 'mortar')?.calibre).toBe('mortar');
    expect(calibreOf('rocket')?.calibre).toBe('grenade');
  });

  it("let a howitzer's shell drop from above before it bursts, and a tank's round strike at once", () => {
    expect(calibreOf('cannon', 'artillery')?.flight).toBe(SHELL_LIFE.howitzer);
    expect(calibreOf('cannon', 'tank')?.flight).toBe(0);
  });

  it('leave the ground alone for bullets, beams, acid and blades', () => {
    for (const look of ['rifle', 'mg', 'beam', 'acid', 'melee', 'blade', 'flame', 'flak', 'iceblock'] as const) expect(calibreOf(look), look).toBeNull();
  });

  it('give every splashing gun of the commander and the Warpacks that fires at the ground a burst', () => {
    for (const k of ['tank', 'artillery', 'mortar', 'stomper', 'strafer', 'hurler'] satisfies UnitKind[]) {
      const w = UNITS[k].weapon;
      expect(w && calibreOf(w.look, k), k).toBeTruthy();
    }
  });

  it('let a falling building throw up the more the bigger it is, and a fence post nothing', () => {
    expect([1, 2, 3, 4].map(collapseOf)).toEqual([null, 'mortar', 'gun155', 'charge']);
  });
});

describe('bursts', () => {
  it('go off where a shell lands, a mortar shell only after its flight', () => {
    expect(burstsOf(shot({ by: 'tank' }), 5, onLand)).toMatchObject([{ calibre: 'tank', x: 10, y: 12, at: 5, scar: true }]);
    expect(burstsOf(shot({ look: 'mortar', by: 'mortar' }), 5, onLand)[0]?.at).toBeCloseTo(6.07);
  });

  it('stay off a flier, and leave no crater on a building', () => {
    expect(burstsOf(shot({ look: 'rocket', air: true }), 0, onLand)).toEqual([]);
    const hit = burstsOf(shot({ by: 'tank', size: 3 }), 0, onLand)[0];
    expect(hit?.scar).toBe(false);
    expect(hit?.y).toBeGreaterThan(12.5); // on its front, not under its roof
  });

  it('come as four from a plane and side by side from a squad, three at most', () => {
    expect(burstsOf(shot({ look: 'salvo' }), 0, onLand)).toHaveLength(4);
    const squad = burstsOf(shot({ look: 'rocket', n: 5 }), 0, onLand);
    expect(squad).toHaveLength(3);
    expect(new Set(squad.map((b) => b.x)).size).toBe(3);
  });

  it('come from a mine, a charge and a building that falls, not from one that was burnt for its heat', () => {
    expect(burstsOf({ type: 'mine', side: 0, x: 1, y: 2 }, 0, onLand)).toMatchObject([{ calibre: 'mine' }]);
    expect(burstsOf({ type: 'charge', side: 0, x: 1, y: 2, blast: false }, 0, onLand)).toEqual([]);
    expect(burstsOf({ type: 'charge', side: 0, x: 1, y: 2, blast: true }, 0, onLand)).toMatchObject([{ calibre: 'charge', scar: true }]);
    const fall: MatchEvent = { type: 'death', side: 0, kind: 'hq', x: 4, y: 4, building: true, size: 4 };
    expect(burstsOf(fall, 0, onLand)).toMatchObject([{ scar: false }]);
    expect(burstsOf({ ...fall, burnt: true }, 0, onLand)).toEqual([]);
  });

  it('throw up water in a river and on a frozen lake, and leave a crater in earth alone', () => {
    const on = (kind: GroundKind): Burst | undefined => burstsOf(shot({ by: 'tank' }), 0, () => kind)[0];
    expect(['open', 'ramp', 'bridge', 'ford', 'river', 'ice'].map((k) => [on(k as GroundKind)?.wet, on(k as GroundKind)?.scar])).toEqual([
      [null, true], [null, true], [null, false], ['water', false], ['water', false], ['ice', false],
    ]);
  });

  it("keep no crater that would reach over a cliff's edge or into a river", () => {
    const cliffAt = (edge: number) => (x: number): GroundKind => (x < edge ? 'open' : 'cliff');
    const scar = (by: UnitKind, edge: number): boolean | undefined => burstsOf(shot({ by }), 0, cliffAt(edge))[0]?.scar; // it lands at x = 10
    expect([scar('artillery', 11), scar('artillery', 10.5), scar('tank', 10.5)]).toEqual([true, false, true]);
  });

  it('show each of their three looks about as often as the others', () => {
    const seen = [0, 0, 0];
    for (let i = 0; i < 900; i++) {
      const look = Math.floor((burstsOf(shot({ x1: 10 + (i % 7) * 0.4, y1: 12 }), i * 0.35, onLand)[0]?.pick ?? 0) * 3);
      seen[look] = (seen[look] ?? 0) + 1;
    }
    expect(Math.min(...seen)).toBeGreaterThan(240);
  });

  it('are over after their time', () => {
    const f = newBursts();
    addBursts(f, [at('tank', 1, 1), at('gun155', 9, 9)]);
    stepBursts(f, CALIBRE.tank.life + 0.01);
    expect(f.list.map((b) => b.calibre)).toEqual(['gun155']);
  });

  it('past the limit the smallest go unseen, and still leave their crater', () => {
    const f = newBursts();
    addBursts(f, [at('grenade', 50, 50), ...Array.from({ length: BURSTS_MAX }, (_, i) => at('tank', i * 2, 0))]);
    expect(f.list).toHaveLength(BURSTS_MAX);
    expect(f.list.some((b) => b.calibre === 'grenade')).toBe(false);
    expect(f.craters.some((c) => c.calibre === 'grenade')).toBe(true);
  });
});

describe('craters', () => {
  it('stay when the burst is over', () => {
    const f = newBursts();
    addBursts(f, [at('mortar', 3, 3)]);
    stepBursts(f, 600);
    expect([f.list.length, f.craters.length]).toEqual([0, 1]);
  });

  it('swallow smaller ones and take in a shell that falls into them', () => {
    const f = newBursts();
    addBursts(f, [at('tank', 3, 3)]);
    addBursts(f, [at('gun155', 3.2, 3)]);
    addBursts(f, [at('grenade', 3.3, 3.1)]);
    expect(f.craters.map((c) => c.calibre)).toEqual(['gun155']);
    addBursts(f, [at('tank', 6, 3)]);
    expect(f.craters).toHaveLength(2);
  });

  it('are a limited number, the oldest go first', () => {
    const f = newBursts();
    for (let i = 0; i < CRATERS_MAX + 5; i++) addBursts(f, [at('grenade', (i % 60) * 2, Math.floor(i / 60) * 2, i)]);
    expect(f.craters).toHaveLength(CRATERS_MAX);
    expect(f.craters[0]?.at).toBe(5);
  });

  it('are filled by a storm, but not one whose shell is still in the air', () => {
    const f = newBursts();
    addBursts(f, [at('tank', 1, 1, 2), at('mortar', 9, 9, 8)]);
    fillCraters(f, 5);
    expect(f.craters.map((c) => c.calibre)).toEqual(['mortar']);
  });
});
