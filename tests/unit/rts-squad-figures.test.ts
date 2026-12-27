import { describe, expect, it } from 'vitest';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { addUnit, makeMatch, type Unit } from '../../src/game/rts/match';
import {
  FADE_TIME, FALL_TIME, fallenAlpha, FallenFigures, figureSpots, slotSpot, spreadOf,
} from '../../src/render/rts/squad-figures';

// Where a squad's figures stand and how they fall (doc 152).

function squad(hp = 225, hull = 0): Unit {
  const m = makeMatch(SKIRMISH_MAP, 1);
  const u = addUnit(m, 0, 'rifleman', 10, 10);
  [u.hp, u.hull] = [hp, hull];
  return u;
}

describe('Squad figures (doc 152)', () => {
  it('puts the leader in front and turns the slots with the facing', () => {
    const north = figureSpots(squad(225, 0), 10, 10, 0);
    expect(north).toHaveLength(5);
    expect(north[0]?.y).toBeLessThan(Math.min(...north.slice(1).map((s) => s.y)));
    const east = figureSpots(squad(225, Math.PI / 2), 10, 10, 0);
    expect(east[0]?.x).toBeGreaterThan(Math.max(...east.slice(1).map((s) => s.x)));
    for (const s of north) expect(Math.hypot(s.x - 10, s.y - 10)).toBeLessThan(spreadOf(5) * 1.2 + 0.1);
    expect(spreadOf(3)).toBeLessThan(spreadOf(5));
  });

  it('loses figures from the back, so the leader falls last', () => {
    expect(figureSpots(squad(100), 10, 10, 0).map((s) => s.slot)).toEqual([0, 1, 2]);
    expect(figureSpots(squad(1), 10, 10, 0).map((s) => s.slot)).toEqual([0]);
  });

  it('keeps each slot where it was from frame to frame, swaying a little', () => {
    const a = slotSpot(5, 3, 10, 10, 0, 7, 1.0);
    expect(slotSpot(5, 3, 10, 10, 0, 7, 1.0)).toEqual(a);
    const b = slotSpot(5, 3, 10, 10, 0, 7, 1.05);
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(0.02);
    expect(slotSpot(5, 3, 10, 10, 0, 8, 1.0)).not.toEqual(a);
  });

  it('leaves the figures a squad lost lying where they stood, and all of a squad that died', () => {
    const fallen = new FallenFigures();
    const u = squad();
    const alive = new Set([u.id]);
    const see = (t: number): void => fallen.update([{ u, spots: figureSpots(u, 10, 10, t) }], (id) => !alive.has(id), t);
    see(0);
    u.hp = 170;
    see(0.1);
    expect(fallen.list.map((f) => f.slot)).toEqual([4]);
    alive.delete(u.id);
    fallen.update([], (id) => !alive.has(id), 0.2);
    expect(fallen.list.map((f) => f.slot)).toEqual([4, 0, 1, 2, 3]);
  });

  it('leaves no one lying when a squad walks into a bunker', () => {
    const fallen = new FallenFigures();
    const u = squad();
    fallen.update([{ u, spots: figureSpots(u, 10, 10, 0) }], () => false, 0);
    fallen.update([], () => false, 0.1);
    expect(fallen.list).toHaveLength(0);
  });

  it('shows a fallen figure lying, then fading, then gone', () => {
    expect(fallenAlpha(0)).toBe(1);
    expect(fallenAlpha(FALL_TIME + FADE_TIME / 2)).toBeCloseTo(0.5);
    expect(fallenAlpha(FALL_TIME + FADE_TIME)).toBeNull();
  });
});
