import { describe, expect, it } from 'vitest';
import { createRng } from '../../src/core/rng';
import { blockRect, flowDir, flowField, isOpen, makeGrid, nearestOpen } from '../../src/game/rts/flow';
import { SLOT_SPACING } from '../../src/game/rts/formation';
import { addTank, makeWorld, orderMove, spawnTanks, stepTanks, TANK } from '../../src/game/rts/look-sim';

// Flow-field pathing and the look test's tanks (doc 122).

function wallGrid() {
  const g = makeGrid(12, 12);
  blockRect(g, 5, 0, 6, 9); // a wall down column 5, open at the bottom (rows 9-11)
  return g;
}

const run = (w: ReturnType<typeof makeWorld>, seconds: number): void => {
  for (let i = 0; i < seconds * 60; i++) stepTanks(w, 1 / 60);
};

describe('Flow field (doc 122)', () => {
  it('leads around a wall instead of into it', () => {
    const g = wallGrid();
    const f = flowField(g, 10.5, 1.5);
    expect(f.dist[1 * 12 + 2]).toBeGreaterThan(f.dist[1 * 12 + 9] ?? 0);
    expect(flowDir(f, 2.5, 1.5).y).toBeGreaterThan(0); // west of the wall, head south toward the gap
    expect(flowDir(f, 10.5, 1.5)).toEqual({ x: 0, y: 0 }); // the goal cell
    expect(f.dist[3 * 12 + 5]).toBe(-1); // blocked
  });

  it('never cuts a blocked corner', () => {
    const g = makeGrid(4, 4);
    blockRect(g, 1, 0, 2, 1);
    const f = flowField(g, 2.5, 0.5);
    expect([f.dx[0], f.dy[0]]).toEqual([0, 1]); // from (0,0) it goes down, not diagonally past (1,0)
  });

  it('moves a blocked goal to the nearest open cell', () => {
    const g = wallGrid();
    expect(nearestOpen(g, 5, 4)).toEqual([4, 4]);
    const f = flowField(g, 5.5, 4.5);
    expect(isOpen(g, f.gx, f.gy)).toBe(true);
  });
});

describe('Look-test tanks (doc 122)', () => {
  it('drives around the wall to the goal, hull turning the way it goes', () => {
    const w = makeWorld(wallGrid());
    const t = addTank(w, 2.5, 1.5);
    orderMove(w, [t.id], 10.5, 1.5);
    let inWall = 0;
    let maxY = 0;
    for (let i = 0; i < 30 * 60; i++) {
      stepTanks(w, 1 / 60);
      if (!isOpen(w.grid, Math.floor(t.x), Math.floor(t.y))) inWall++;
      maxY = Math.max(maxY, t.y);
    }
    expect(inWall).toBe(0);
    expect(maxY).toBeGreaterThan(9); // it went through the gap
    expect(t.moving).toBe(false);
    expect(Math.hypot(t.x - 10.5, t.y - 1.5)).toBeLessThan(TANK.arrive + 0.05);
  });

  it('parks a group in formation, each tank on its own slot, none touching', () => {
    const w = makeWorld(makeGrid(32, 32));
    const ids = spawnTanks(w, 40, createRng(3), 1, 6);
    orderMove(w, ids, 26, 16);
    run(w, 40);
    expect(w.tanks.every((t) => !t.moving)).toBe(true);
    const onSlot = w.tanks.filter((t) => Math.hypot(t.x - t.sx, t.y - t.sy) < TANK.drift + 0.05).length;
    expect(onSlot).toBeGreaterThanOrEqual(36);
    let closest = Infinity;
    for (const a of w.tanks) for (const b of w.tanks) if (a !== b) closest = Math.min(closest, Math.hypot(a.x - b.x, a.y - b.y));
    expect(closest).toBeGreaterThan(TANK.radius * 2 * 0.95);
    expect(w.tanks.every((t) => Math.hypot(t.x - 26, t.y - 16) < SLOT_SPACING * 5)).toBe(true);
  });

  it('a tank driving past barely shoves a parked one', () => {
    const w = makeWorld(makeGrid(16, 16));
    const parked = addTank(w, 8, 8);
    const mover = addTank(w, 2, 8.3, Math.PI / 2);
    orderMove(w, [mover.id], 14, 8.3);
    run(w, 8);
    expect(Math.hypot(parked.x - 8, parked.y - 8)).toBeLessThan(0.3);
    expect(mover.x).toBeGreaterThan(12);
  });

  it('aims a moving turret at the goal and is the same every run', () => {
    const play = () => {
      const w = makeWorld(makeGrid(16, 16));
      const t = addTank(w, 2, 8, 0);
      orderMove(w, [t.id], 14, 8);
      run(w, 1);
      return t;
    };
    const t = play();
    expect(t.turret).toBeCloseTo(Math.PI / 2, 1);
    expect(play()).toEqual(t);
  });
});
