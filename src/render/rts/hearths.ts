import { BRAZIER_LIFE } from '../../data/rts/cold';
import { firesOf, type FireAt } from '../../game/rts/heat';
import type { Building, Match } from '../../game/rts/match';
import { CELL_PX, DEPTH, worldToScreen, type Camera } from '../../game/rts/view';
import { puffAge } from './burning';
import { drawFlame, FLAME_KINDS } from './flame-sprites';
import { puff } from './puffs';

// The winter's fires (docs 267, 273): a warm light on the ground round every one of them, the flames in a drum, the heat plant's firebox
// and smoke, a kitchen's steam, what fell and burns on, and the glow of the enemy's fires through the fog.

type Ctx = CanvasRenderingContext2D;
const UP = Math.sqrt(1 - DEPTH * DEPTH);
const frac = (v: number): number => v - Math.floor(v);

/** How much light each kind of fire gives: its strength, and its reach as a share of what it warms. */
const SHINE: Readonly<Record<FireAt['from'], readonly [number, number]>> = {
  heater: [0.5, 0.42], brazier: [0.62, 0.9], kitchen: [0.4, 0.55], house: [0.2, 0.6], torch: [0.3, 0.8], ember: [0.66, 1],
};

/** The light on the ground, before anything stands on it. */
export function drawFireLight(ctx: Ctx, m: Match, cam: Camera, shown: (x: number, y: number) => boolean): void {
  if (!m.cold) return;
  const cell = CELL_PX * cam.zoom;
  for (const f of firesOf(m)) {
    if (f.side === 1 && !shown(f.x, f.y)) continue;
    const [k, reach] = SHINE[f.from];
    const p = worldToScreen(cam, f.x, f.y);
    const r = f.r * reach * cell;
    if (p.x < -r || p.x > 1280 + r || p.y < -r || p.y > 720 + r) continue;
    const flicker = 1 + 0.07 * Math.sin(m.time * 9 + f.x * 3) + 0.05 * Math.sin(m.time * 15.7 + f.y * 5);
    puff(ctx, '255,140,58', p.x, p.y, r * 2.7, r * 2.7 * DEPTH, 0.5 * k * flicker);
    puff(ctx, '255,190,104', p.x, p.y, r * 1.5, r * 1.5 * DEPTH, 0.7 * k * flicker);
  }
}

/** What fell and burns on: small flames over its place, sinking as it burns out. */
export function drawEmbers(ctx: Ctx, m: Match, cam: Camera): void {
  const cell = CELL_PX * cam.zoom;
  for (const e of m.cold?.embers ?? []) {
    const p = worldToScreen(cam, e.x, e.y);
    if (p.x < -200 || p.x > 1480 || p.y < -200 || p.y > 920) continue;
    const k = Math.min(1, 0.3 + e.t / 14);
    const n = e.r > 2 ? 6 : 3;
    for (let i = 0; i < n; i++) {
      const [a, b] = [frac(Math.sin(e.x * 12.9 + i * 78.2) * 43758.5), frac(Math.sin(e.y * 12.9 + i * 39.4) * 43758.5)];
      const [x, y] = [p.x + (a - 0.5) * e.r * 0.62 * cell, p.y + (b - 0.5) * e.r * 0.5 * cell * DEPTH];
      const h = cell * (0.4 + 0.5 * a) * k;
      drawFlame(ctx, Math.floor(a * 97) % FLAME_KINDS, x, y, h * 0.7, h, Math.sin(m.time + i) * 0.06, m.time, b);
    }
    smoke(ctx, p.x, p.y - cell * 0.4, cell * 0.9, m.time, e.x, '92,88,88', 0.55 * k);
  }
}

/** Smoke or steam that rises from a point, `s` its size. */
function smoke(ctx: Ctx, x: number, y: number, s: number, time: number, seed: number, tone: string, alpha: number): void {
  for (let k = 0; k < 4; k++) {
    const age = frac(puffAge(time, seed, 0, 5.2) + k / 4);
    const w = s * (0.5 + 1.9 * age);
    puff(ctx, tone, x + Math.sin(time * 0.7 + seed + k) * s * 0.16 * age + s * 0.9 * age * age, y - s * 2.6 * age, w, w * 0.9, alpha * Math.min(1, age * 6) * (1 - age));
  }
}

/** Places on the heat plant's model, in cells from its middle: the mouth of its stack, its firebox. */
const STACK = { x: 0.01, y: -0.66, z: 2.05 } as const;
const MOUTH = { x: 0, y: 0.5, z: 0.42 } as const;
const spot = (x: number, y: number, cell: number, s: { x: number; y: number; z: number }): [number, number] => [x + s.x * cell, y + s.y * cell * DEPTH - s.z * UP * cell];

/** The fire of a drum or a heat plant whose picture stands at (x, y). */
export function drawHearth(ctx: Ctx, b: Building, x: number, y: number, cell: number, time: number): void {
  if (!b.done || b.hp <= 0) return;
  if (b.kind === 'heater' && b.lit && !b.off) {
    const [[sx, sy], [fx, fy]] = [spot(x, y, cell, STACK), spot(x, y, cell, MOUTH)];
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    puff(ctx, '255,120,40', fx, fy, cell * 1.3, cell * 1.1, 0.4 + 0.1 * Math.sin(time * 8 + b.id));
    ctx.restore();
    smoke(ctx, sx, sy, cell * 0.75, time, b.id, '214,216,222', 0.9);
  }
  if (b.kind !== 'brazier') return;
  const left = b.life === 0 ? 1 : Math.min(1, 0.35 + (b.life / BRAZIER_LIFE) * 1.3);
  const top = y - 0.5 * UP * cell;
  for (let i = 0; i < 3; i++) {
    const h = cell * (0.5 + 0.16 * Math.sin(b.id * 1.3 + i * 2.1)) * left;
    drawFlame(ctx, (b.id + i) % FLAME_KINDS, x + (i - 1) * cell * 0.11, top + (i === 1 ? cell * 0.05 : 0), h * 0.62, h, Math.sin(time * 1.6 + b.id + i) * 0.08, time, frac(b.id * 0.37 + i * 0.31));
  }
  for (let k = 0; k < 3; k++) {
    const age = frac(time * 0.7 + k / 3 + b.id * 0.17);
    ctx.fillStyle = `rgba(255,${Math.round(200 - 90 * age)},90,${(0.9 * (1 - age) * left).toFixed(3)})`;
    const r = Math.max(1, cell * 0.03);
    ctx.fillRect(x + Math.sin(k * 2.4 + b.id + age * 5) * cell * 0.16, top - cell * (0.3 + age * 1.1), r, r);
  }
}

/** The steam over every field kitchen that stands. */
export function drawSteam(ctx: Ctx, m: Match, cam: Camera, shown: (x: number, y: number) => boolean): void {
  const cell = CELL_PX * cam.zoom;
  for (const u of m.units) {
    if (u.kind !== 'kitchen' || u.inside !== 0 || u.hp <= 0 || !shown(u.x, u.y)) continue;
    const p = worldToScreen(cam, u.x, u.y);
    smoke(ctx, p.x, p.y - cell * 0.75, cell * (u.still > 2 ? 0.55 : 0.35), m.time, u.id, '236,240,245', 0.8);
  }
}

/** How far off the enemy's fires show through the fog, in cells (doc 267). */
const FAR = 30;
interface Seen { at: number; fires: readonly FireAt[] }
const watches = new WeakMap<Match, Seen>();

/** The enemy's fires the commander only sees glow: near enough to one of ours, out of sight. Worked out twice a second. */
export function farFires(m: Match, shown: (x: number, y: number) => boolean): readonly FireAt[] {
  if (!m.cold || !m.fog) return [];
  const have = watches.get(m);
  if (have && Math.abs(m.time - have.at) < 0.5) return have.fires;
  const ours = [...m.units, ...m.buildings].filter((t) => t.side === 0 && t.hp > 0);
  const fires = firesOf(m).filter((f) => f.side === 1 && !shown(f.x, f.y) && ours.some((t) => Math.hypot(t.x - f.x, t.y - f.y) <= FAR));
  watches.set(m, { at: m.time, fires });
  return fires;
}

/** Their glow over the fog. */
export function drawFarFires(ctx: Ctx, m: Match, cam: Camera, shown: (x: number, y: number) => boolean): void {
  const cell = CELL_PX * cam.zoom;
  const fires = farFires(m, shown);
  if (fires.length === 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const f of fires) {
    const p = worldToScreen(cam, f.x, f.y);
    const k = 0.34 + 0.06 * Math.sin(m.time * 2.3 + f.x);
    puff(ctx, '255,110,40', p.x, p.y, cell * 9, cell * 9 * DEPTH, k);
    puff(ctx, '255,176,96', p.x, p.y, cell * 3.4, cell * 3.4 * DEPTH, k * 0.9);
  }
  ctx.restore();
}
