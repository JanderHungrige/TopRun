import type { Building } from '../../game/rts/match';
import { PITCH_DEG } from '../../game/rts/view';
import type { BuildingLook } from './building-look';
import { fireSpots, puffAge } from './burning';

// The Stewards' light drawn in code (doc 166): a building forming shimmers in from 30 % with no scaffold, a burning
// one spits magenta sparks, a renewal gate's niches light with the pods it holds, a rift's swirl turns between its
// blades; and the short flashes of their events — a shield flickering under a hit or shattering, a rift tearing open,
// a unit stepping through, a renewed one rising in a column of light. Pure functions of the time and the building.

export type LightFx = 'shield' | 'shieldBreak' | 'riftOpen' | 'stepped' | 'renewed';
export const LIGHT_LIFE: Readonly<Record<LightFx, number>> = { shield: 0.25, shieldBreak: 0.5, riftOpen: 0.8, stepped: 0.5, renewed: 0.9 };
export const isLightFx = (k: string): k is LightFx => k in LIGHT_LIFE;

const RISE = Math.cos((PITCH_DEG * Math.PI) / 180); // screen px a cell of height takes, per cell px
const MAGENTA = '255,40,170';
const frac = (v: number): number => v - Math.floor(v);

function glowDot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, alpha: number, rgb = MAGENTA): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(255,230,250,${alpha.toFixed(3)})`);
  g.addColorStop(0.35, `rgba(${rgb},${(alpha * 0.7).toFixed(3)})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** How far up a forming building a shimmer band is (0 … 1 of its height), each building on its own beat. */
export const shimmerAt = (time: number, id: number): number => frac(time * 0.6 + id * 0.13);

function shimmer(ctx: CanvasRenderingContext2D, id: number, x: number, y: number, width: number, height: number,
  time: number, strength: number): void {
  const by = y - height * shimmerAt(time, id);
  const g = ctx.createRadialGradient(x, by, 0, x, by, width * 0.45);
  g.addColorStop(0, `rgba(${MAGENTA},${(0.4 * strength).toFixed(3)})`);
  g.addColorStop(1, `rgba(${MAGENTA},0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, by, width * 0.45, width * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Magenta sparks spitting from three spots on a burning Steward building, arcing up and falling. */
export function drawSparks(ctx: CanvasRenderingContext2D, id: number, x: number, y: number, width: number, height: number,
  time: number): void {
  const s = Math.max(6, width * 0.12);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const sp of fireSpots(id)) {
    const [px, py] = [x + sp.across * width, y - sp.up * height];
    glowDot(ctx, px, py, s * (0.6 + 0.3 * Math.sin((time + sp.shift) * 11)), 0.5);
    for (let k = 0; k < 4; k++) {
      const a = puffAge(time * 1.6, sp.shift, k, 1.2);
      const dx = Math.sin(k * 2.1 + sp.shift * 5) * s * 1.4 * a;
      ctx.fillStyle = `rgba(255,${120 + 100 * (1 - a)},230,${(1 - a).toFixed(3)})`;
      ctx.fillRect(px + dx, py - s * 1.6 * a + a * a * s * 2.6, 2, 2);
    }
  }
  ctx.restore();
}

function pods(ctx: CanvasRenderingContext2D, b: Building, x: number, y: number, s: number, time: number): void {
  const py = y - s * 0.62 * RISE;
  for (let k = 0; k < b.pods.length && k < 4; k++) {
    glowDot(ctx, x + (-0.48 + k * 0.32) * s, py, s * 0.13, 0.65 + 0.25 * Math.sin(time * 3 + k));
  }
}

function swirl(ctx: CanvasRenderingContext2D, b: Building, x: number, y: number, s: number, time: number): void {
  const open = b.done ? 1 : Math.max(0, Math.min(1, b.progress));
  const closing = b.done && b.life > 0 && b.life < 5 ? 0.55 + 0.45 * Math.sin(time * 20) : 1;
  const [cx, cy] = [x, y - s * 0.76 * RISE];
  glowDot(ctx, cx, cy, s * 0.5 * open, 0.55 * closing);
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const r = 1 - i * 0.2;
    const a0 = time * (2.2 - i * 0.3) + i * Math.PI * 0.5;
    ctx.strokeStyle = `rgba(${i % 2 ? '255,200,240' : MAGENTA},${(0.85 * closing * open).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, s * 0.34 * r * open, s * 0.56 * r * open, 0, a0, a0 + Math.PI * 1.2);
    ctx.stroke();
  }
}

/** What a Steward building shows over its render: the shimmer while it forms, its pods or its swirl. */
export function drawLightWork(ctx: CanvasRenderingContext2D, b: Building, look: BuildingLook, x: number, y: number,
  s: number, height: number, time: number): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  if (look.shimmer) shimmer(ctx, b.id, x, y, b.size * s, height, time, 1.4 - look.fade);
  if (b.kind === 'renewal') pods(ctx, b, x, y, s, time);
  if (b.kind === 'rift') swirl(ctx, b, x, y, s, time);
  ctx.restore();
}

/** One of the Stewards' event flashes at ground point (x, y), `k` of the way through its life; `s` is a cell in px. */
export function drawLightFx(ctx: CanvasRenderingContext2D, kind: LightFx, x: number, y: number, k: number, s: number): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const fade = 1 - k;
  switch (kind) {
    case 'shield':
      ctx.strokeStyle = `rgba(200,120,255,${(0.8 * fade).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y - s * 0.3, s * 0.36, s * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'shieldBreak':
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + 0.3;
        const r = s * (0.3 + 0.6 * k);
        ctx.fillStyle = `rgba(220,150,255,${fade.toFixed(3)})`;
        ctx.fillRect(x + Math.cos(a) * r, y - s * 0.3 + Math.sin(a) * r * 0.8, 3, 2);
      }
      glowDot(ctx, x, y - s * 0.3, s * (0.3 + 0.4 * k), 0.6 * fade, '200,120,255');
      break;
    case 'riftOpen':
      glowDot(ctx, x, y - s * 0.6, s * (0.4 + 1.4 * k), 0.8 * fade);
      break;
    case 'stepped':
    case 'renewed': {
      const tall = s * (kind === 'renewed' ? 2.2 : 1.3);
      const g = ctx.createLinearGradient(x, y, x, y - tall);
      g.addColorStop(0, `rgba(255,220,250,${(0.85 * fade).toFixed(3)})`);
      g.addColorStop(1, `rgba(${MAGENTA},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x - s * 0.16, y - tall, s * 0.32, tall);
      glowDot(ctx, x, y, s * (0.3 + 0.5 * k), 0.6 * fade);
      break;
    }
    default:
      throw new Error(`unhandled: ${kind satisfies never}`);
  }
  ctx.restore();
}
