import { leanOf } from '../../game/rts/gusts';
import type { Match } from '../../game/rts/match';
import { BURNING } from '../../game/rts/thickets';
import { CELL_PX, screenToWorld, worldToScreen, type Camera } from '../../game/rts/view';
import { WIND_DIRS, type Blow } from '../../game/rts/wind';
import { puffAge } from './burning';
import { drawFlame, FLAME_KINDS } from './flame-sprites';
import { puff } from './puffs';

// The fire in the jungle's green and the steppe's grass (docs 223, 224, 260): a glow on the ground, two or three flames of
// their own kind and size, sparks, and over all of it a trail of smoke. Where a wind blows, all of it leans and drifts with it. A pure
// function of the time and the cell.

type Ctx = CanvasRenderingContext2D;
const frac = (v: number): number => v - Math.floor(v);
const seedOf = (id: number, k: number): number => frac(Math.sin(id * 12.9898 + k * 78.233) * 43758.5453);

const SMOKE_LIFE = 4.2;

/** How far the wind carries what a fire sends up: across and down the screen. */
function windOf(blow: Blow | null): [number, number] {
  const [dx, dy] = (blow && WIND_DIRS[blow.dir]) ?? [0, 0];
  const push = blow ? 0.25 + blow.force * 0.55 : 0;
  return [dx * push, dy * push];
}

/** One burning cell's smoke: it rises, grows and thins out, carried off by the wind. */
function smoke(ctx: Ctx, id: number, x: number, y: number, cell: number, time: number, [dx, dy]: readonly [number, number]): void {
  for (let k = 0; k < 3; k++) {
    const age = puffAge(time, seedOf(id, 9) * SMOKE_LIFE, k, SMOKE_LIFE);
    const px = x + dx * cell * age * 3 + Math.sin(time * 0.9 + id + k) * cell * 0.16;
    const py = y - cell * (0.7 + age * 2.6) + dy * cell * age * 1.6;
    const size = cell * (1.1 + age * 3);
    puff(ctx, k === 1 ? '190,181,166' : '74,68,63', px, py, size, size * 0.82, 0.95 * Math.min(1, age * 5) * (1 - age) ** 1.1);
  }
}

/** The smoke of every fire in the green on the screen, over all that stands on the land. */
export function drawFireSmoke(ctx: Ctx, m: Match, cam: Camera): void {
  const [cell, a, z] = [CELL_PX * cam.zoom, screenToWorld(cam, 0, 0), screenToWorld(cam, 1280, 720)];
  const w = windOf(m.wind);
  for (let y = Math.max(0, Math.floor(a.y) - 4); y <= Math.min(m.cells - 1, z.y + 6); y++) {
    for (let x = Math.max(0, Math.floor(a.x) - 6); x <= Math.min(m.cells - 1, z.x + 6); x++) {
      const i = y * m.cells + x;
      if (m.ground.brush[i] !== BURNING || seedOf(i, 2) > 0.7) continue;
      const p = worldToScreen(cam, x + 0.5, y + 0.5);
      smoke(ctx, i, p.x, p.y, cell, m.time, w);
    }
  }
}

/** Sparks that shoot up out of the flames. */
function sparks(ctx: Ctx, id: number, x: number, y: number, cell: number, time: number, dx: number): void {
  for (let k = 0; k < 2; k++) {
    const age = frac(time * 0.9 + seedOf(id, 20 + k));
    const px = x + (seedOf(id, 30 + k) - 0.5) * cell * 0.7 + dx * cell * age * 1.3 + Math.sin(age * 9 + id) * cell * 0.07;
    ctx.fillStyle = `rgba(255,${Math.round(214 - 110 * age)},96,${(0.95 * (1 - age)).toFixed(3)})`;
    const r = Math.max(1, cell * 0.035 * (1 - age * 0.5));
    ctx.fillRect(px, y - cell * (0.35 + age * 1.5), r, r);
  }
}

/** A burning cell's plant, its foot at screen (x, y); `cell` screen px across. */
export function drawBushFire(ctx: Ctx, id: number, x: number, y: number, cell: number, time: number, blow: Blow | null, at: readonly [number, number]): void {
  const lean = blow ? Math.max(-0.7, Math.min(0.7, leanOf(blow, time, at[0], at[1]) * 0.42)) : Math.sin(time * 1.7 + id) * 0.07;
  puff(ctx, '18,11,7', x, y - cell * 0.14, cell * 1.5, cell * 0.95, 0.85);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  puff(ctx, '255,104,26', x, y - cell * 0.2, cell * 2.3, cell * 1.6, 0.42 + 0.1 * Math.sin(time * 7 + id));
  ctx.restore();
  const many = 2 + (id % 5 === 0 ? 1 : 0);
  for (let k = 0; k < many; k++) {
    const [h, q] = [seedOf(id, k), seedOf(id, k + 5)];
    const px = x + ((k + 0.5) / many - 0.5) * cell * 0.85 + (h - 0.5) * cell * 0.36;
    const high = cell * (0.62 + 0.75 * q);
    drawFlame(ctx, Math.floor(h * 97) % FLAME_KINDS, px, y + cell * (0.2 - 0.3 * h), high * (0.6 + 0.2 * h), high, lean, time * (0.85 + 0.3 * h), h);
  }
  if (id % 3 === 0) sparks(ctx, id, x, y, cell, time, windOf(blow)[0]);
}
