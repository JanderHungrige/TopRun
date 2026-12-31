// Fire and smoke over a burning building, or the Swarm's green ooze (doc 145), and the breathing glow of the Swarm's
// growths (doc 150): flames at three points on its roof,
// each flickering on its own, and a soft plume of smoke off each that leans, pales and fades. Everything is a pure function of the match time and the
// building's id, so it needs no state and looks the same every frame it is drawn.

import { drawFlame, FLAME_KINDS } from './flame-sprites';
import { puff } from './puffs';

export interface Spot {
  /** Across the footprint (−0.5 … 0.5 of its width) and up its height (0 … 1). */
  across: number;
  up: number;
  /** Seconds the spot's cycles are shifted by. */
  shift: number;
}

const frac = (v: number): number => v - Math.floor(v);

/** Three spots on the roof, spread out, the same every time for the same building. */
export function fireSpots(id: number): Spot[] {
  return [0, 1, 2].map((i) => {
    const h = frac(Math.sin(id * 12.9898 + i * 78.233) * 43758.5453);
    return { across: -0.3 + i * 0.3 + (h - 0.5) * 0.16, up: 0.7 + h * 0.3, shift: h * 3 };
  });
}

/** A puff's rise (0 … 1 of its life) at a time, for puff k of a spot. */
export const puffAge = (time: number, shift: number, k: number, life = 2.4): number => frac((time + shift) / life + k / 3);

/** The Swarm's ooze: bright drops that swell and run down. */
function drops(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, time: number, sp: Spot): void {
  for (let k = 0; k < 3; k++) {
    const a = puffAge(time, sp.shift, k);
    ctx.fillStyle = `rgba(150,255,60,${(0.75 * (1 - a)).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y + a * s * 0.6, s * (0.18 + a * 0.12), 0, Math.PI * 2);
    ctx.fill();
  }
}

const PLUME = 6;
/** Smoke off one burning spot: soft puffs, dark at the flame, paler and wider as they rise and lean downwind. */
function plume(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, time: number, sp: Spot): void {
  for (let k = PLUME - 1; k >= 0; k--) {
    const a = frac((time + sp.shift) / 4.6 + k / PLUME);
    const w = s * (1.7 + a * 5);
    const lean = s * (2.6 * a * a + 0.35 * Math.sin(time * 0.9 + sp.shift * 3 + a * 5) * a);
    const tone = a < 0.22 ? '70,60,52' : a < 0.5 ? '112,103,95' : '148,141,133';
    puff(ctx, tone, x + lean, y - a * s * 7.6, w, w * 0.86, 1.3 * Math.min(1, a * 6) * (1 - a) ** 0.8);
  }
}

/** How strongly a Swarm growth's glow breathes at a time (0.35 … 1), each growth on its own beat. */
export const pulseOf = (time: number, id: number): number => 0.675 + 0.325 * Math.sin(time * 2.1 + id * 1.7);

/** The Swarm's growths breathe: a soft green light over the render, waxing and waning (doc 150). */
export function drawPulse(ctx: CanvasRenderingContext2D, id: number, x: number, y: number, width: number, height: number,
  time: number): void {
  const r = width * 0.55;
  const cy = y - height * 0.35;
  const g = ctx.createRadialGradient(x, cy, 0, x, cy, r);
  g.addColorStop(0, `rgba(150,255,40,${(0.22 * pulseOf(time, id)).toFixed(3)})`);
  g.addColorStop(1, 'rgba(150,255,40,0)');
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, cy, r, r * 0.7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Fire or ooze over a building whose footprint is `width` screen px wide and `height` tall, ground middle at (x, y). */
export function drawBurning(ctx: CanvasRenderingContext2D, how: 'fire' | 'ooze', id: number, x: number, y: number,
  width: number, height: number, time: number): void {
  const s = Math.max(6, width * 0.12);
  for (const sp of fireSpots(id)) {
    const px = x + sp.across * width;
    const py = y - sp.up * height;
    if (how === 'fire') drawFlame(ctx, Math.floor(sp.shift * 31) % FLAME_KINDS, px, py + s * 0.2, s * 1.7, s * 2.7, 0.06 * Math.sin(time * 1.9 + sp.shift), time, sp.shift);
    if (how === 'fire') plume(ctx, px, py - s, s, time, sp);
    else drops(ctx, px, py, s, time, sp);
  }
}
