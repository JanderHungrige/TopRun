// Fire and smoke over a burning building, or the Swarm's green ooze (doc 145), and the breathing glow of the Swarm's
// growths (doc 150): flames at three points on its roof,
// each flickering on its own, and puffs that rise and fade. Everything is a pure function of the match time and the
// building's id, so it needs no state and looks the same every frame it is drawn.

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

function flame(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, flicker: number): void {
  const h = s * (0.9 + 0.35 * flicker);
  const g = ctx.createRadialGradient(x, y - h * 0.3, 1, x, y - h * 0.3, h);
  g.addColorStop(0, 'rgba(255,240,170,0.95)');
  g.addColorStop(0.4, 'rgba(255,150,40,0.85)');
  g.addColorStop(1, 'rgba(200,40,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.45, y);
  ctx.quadraticCurveTo(x - s * 0.5, y - h * 0.6, x + (flicker - 0.5) * s * 0.4, y - h * 1.2);
  ctx.quadraticCurveTo(x + s * 0.5, y - h * 0.6, x + s * 0.45, y);
  ctx.closePath();
  ctx.fill();
}

function puffs(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, time: number, sp: Spot, ooze: boolean): void {
  for (let k = 0; k < 3; k++) {
    const a = puffAge(time, sp.shift, k);
    const rise = ooze ? -a * s * 0.6 : a * s * 3.2;
    const r = s * (ooze ? 0.18 + a * 0.12 : 0.3 + a * 0.9);
    const alpha = (ooze ? 0.75 : 0.45) * (1 - a);
    ctx.fillStyle = ooze ? `rgba(150,255,60,${alpha.toFixed(3)})` : `rgba(48,44,40,${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x + (ooze ? 0 : Math.sin(time + k) * s * 0.3 * a), y - rise, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** A tongue of flame: narrow and tall, swaying, hot at its root. */
function tongue(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, flicker: number, sway: number): void {
  const h = s * (1.7 + 0.9 * flicker);
  const g = ctx.createLinearGradient(x, y, x, y - h);
  g.addColorStop(0, 'rgba(255,236,160,0.95)');
  g.addColorStop(0.35, 'rgba(255,150,40,0.9)');
  g.addColorStop(1, 'rgba(190,40,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - s * 0.32, y);
  ctx.bezierCurveTo(x - s * 0.42, y - h * 0.45, x + sway * s - s * 0.1, y - h * 0.7, x + sway * s, y - h);
  ctx.bezierCurveTo(x + sway * s + s * 0.08, y - h * 0.6, x + s * 0.4, y - h * 0.4, x + s * 0.32, y);
  ctx.closePath();
  ctx.fill();
}

/** A burning bush of the jungle's green (doc 224): an orange glow on the ground, five tongues of flame of their own
 * sizes standing in the leaves, each swaying and flickering on its own, and their smoke. Sized to the cell (`cell`
 * screen px across); a pure function of the time and the cell. */
export function drawBushFire(ctx: CanvasRenderingContext2D, id: number, x: number, y: number, cell: number,
  time: number): void {
  const glow = ctx.createRadialGradient(x, y - cell * 0.1, 0, x, y - cell * 0.1, cell * 0.75);
  glow.addColorStop(0, `rgba(255,120,30,${(0.3 + 0.08 * Math.sin(time * 7 + id)).toFixed(3)})`);
  glow.addColorStop(1, 'rgba(255,120,30,0)');
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = glow;
  ctx.fillRect(x - cell * 0.75, y - cell * 0.85, cell * 1.5, cell * 1.5);
  ctx.restore();
  for (let k = 0; k < 5; k++) {
    const h = frac(Math.sin(id * 12.9898 + k * 78.233) * 43758.5453);
    const px = x + (k / 4 - 0.5) * cell * 0.7 + (h - 0.5) * cell * 0.12;
    const py = y - cell * (0.08 + 0.18 * frac(h * 7.3));
    const flicker = frac(Math.sin((time + h * 3) * 9.1) * 437.5);
    tongue(ctx, px, py, cell * (0.12 + 0.1 * h), flicker, Math.sin(time * 3.1 + h * 6) * 0.35);
    if (k % 2 === 0) puffs(ctx, px, py - cell * 0.4, cell * 0.2, time, { across: 0, up: 0, shift: h * 3 }, false);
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
    if (how === 'fire') flame(ctx, px, py, s, frac(Math.sin((time + sp.shift) * 9.1) * 437.5));
    puffs(ctx, px, how === 'fire' ? py - s : py, s, time, sp, how === 'ooze');
  }
}
