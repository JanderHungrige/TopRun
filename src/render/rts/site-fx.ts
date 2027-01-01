import type { Building } from '../../game/rts/match';
import { DEPTH } from '../../game/rts/view';

// What moves on a building site (doc 249): dust, the welder's light with its sparks, the bar under it, and the sign over
// one nobody works on. Pure functions of the match time and the building.

/** Seconds the scaffold takes to drop away when a building is done. */
export const FALL = 1.3;
export interface Spot { x: number; y: number }

const frac = (v: number): number => v - Math.floor(v);
const chance = (id: number, k: number): number => frac(Math.sin(id * 12.9898 + k * 78.233) * 43758.5453);

/** Dug earth under a low work: a trodden patch that runs out into the sand, clods round it. */
export function drawEarth(ctx: CanvasRenderingContext2D, b: Building, x: number, y: number, cell: number): void {
  const r = (b.size / 2) * cell;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, DEPTH);
  for (let i = 0; i < 9; i++) {
    const a = chance(b.id, i) * Math.PI * 2;
    const d = i ? r * 0.5 : 0;
    const w = r * (i ? 0.45 + chance(b.id, i + 20) * 0.25 : 0.95);
    const [px, py] = [Math.cos(a) * d, Math.sin(a) * d];
    const g = ctx.createRadialGradient(px, py, w * 0.3, px, py, w);
    g.addColorStop(0, i ? 'rgba(92,62,39,0.3)' : 'rgba(92,62,39,0.6)');
    g.addColorStop(1, 'rgba(92,62,39,0)');
    ctx.fillStyle = g;
    ctx.fillRect(px - w, py - w, w * 2, w * 2);
  }
  for (let i = 0; i < 60; i++) {
    const a = chance(b.id, i + 40) * Math.PI * 2;
    const d = r * (0.62 + chance(b.id, i + 80) * 0.42);
    const s = cell * (0.012 + chance(b.id, i + 120) ** 2 * 0.04);
    ctx.fillStyle = i % 3 ? 'rgba(98,68,43,0.9)' : 'rgba(140,103,68,0.9)';
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * d, Math.sin(a) * d, s * 1.2, s, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Puffs of dust drifting off round its foot; `much` scales how thick they are. */
export function drawDust(ctx: CanvasRenderingContext2D, b: Building, x: number, y: number, cell: number, time: number, much: number, color = '206,178,140'): void {
  const r = (b.size / 2) * cell;
  const n = 5 + b.size * 2;
  for (let i = 0; i < n; i++) {
    const age = frac(time / 1.8 + chance(b.id, i));
    const a = chance(b.id, i + Math.floor(time / 1.8 + chance(b.id, i)) * 7) * Math.PI * 2;
    const [px, py] = [x + Math.cos(a) * r * 0.95 + age * cell * 0.25, y + Math.sin(a) * r * 0.95 * DEPTH - age * cell * 0.35];
    const size = cell * (0.12 + age * 0.3);
    const g = ctx.createRadialGradient(px, py, 0, px, py, size);
    const alpha = Math.min(0.5, 0.3 * much) * Math.sin(Math.PI * age);
    g.addColorStop(0, `rgba(${color},${alpha.toFixed(3)})`);
    g.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(px - size, py - size, size * 2, size * 2);
  }
}

/** A welder's light, flickering in bursts, and the sparks that fall from it. */
export function drawWelding(ctx: CanvasRenderingContext2D, at: Spot, cell: number, time: number, id: number): void {
  const beat = frac(time / 1.7 + chance(id, 5));
  const lit = beat < 0.62 && chance(id, Math.floor(time * 24)) > 0.25;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  if (lit) {
    const r = cell * (0.28 + chance(id, Math.floor(time * 30)) * 0.12);
    const g = ctx.createRadialGradient(at.x, at.y, 0, at.x, at.y, r);
    g.addColorStop(0, 'rgba(235,248,255,0.95)');
    g.addColorStop(0.18, 'rgba(150,205,255,0.55)');
    g.addColorStop(1, 'rgba(90,150,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(at.x - r, at.y - r, r * 2, r * 2);
  }
  for (let k = 0; k < 7; k++) {
    const a = frac(time * 1.9 + k / 7);
    if (beat > 0.7) break;
    const dx = (chance(id, k + Math.floor(time * 1.9 + k / 7) * 11) - 0.5) * cell * 0.5 * a;
    const s = Math.max(1, cell * 0.022);
    ctx.fillStyle = `rgba(255,${Math.round(215 - 90 * a)},${Math.round(140 - 110 * a)},${(1 - a).toFixed(3)})`;
    ctx.fillRect(at.x + dx, at.y + a * a * cell * 0.7, s, s);
  }
  ctx.restore();
}

/** How far it is, under its foot. */
export function drawBar(ctx: CanvasRenderingContext2D, b: Building, x: number, y: number, cell: number): void {
  const w = b.size * cell * 0.9;
  const top = y + (b.size / 2) * cell * DEPTH + 5;
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x - w / 2, top, w, 5);
  ctx.fillStyle = '#ffc83d';
  ctx.fillRect(x - w / 2, top, w * b.progress, 5);
}

/** A hammer over a site nobody works on: tap it with an engineer (doc 251). */
export function drawIdle(ctx: CanvasRenderingContext2D, x: number, y: number, cell: number, time: number): void {
  const r = Math.max(11, cell * 0.24) * (1 + 0.06 * Math.sin(time * 4));
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(16,20,26,0.82)';
  ctx.strokeStyle = '#ffc83d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.rotate(-0.7);
  ctx.fillStyle = '#c99a5b';
  ctx.fillRect(-r * 0.09, -r * 0.35, r * 0.18, r * 0.95);
  ctx.fillStyle = '#d9dee4';
  ctx.fillRect(-r * 0.42, -r * 0.6, r * 0.84, r * 0.32);
  ctx.restore();
}
