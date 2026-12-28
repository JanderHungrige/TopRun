import type { BuildingKind } from '../../data/rts/match-kinds';
import { DEPTH } from '../../game/rts/view';

// Stand-ins for the commander's defences and quarters (doc 132), drawn in code in the angled view until the art pass:
// posts and wire, a concrete block, a row of sandbags, a cut in the ground, an MG nest, a bunker with a slit, a cannon
// tower and a flak gun that turn to their target, a long hut.

export interface Footprint {
  /** Screen corners of the footprint on the ground. */
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** How tall it is drawn, in screen px. */
  h: number;
  /** Screen px a cell. */
  s: number;
}

const SAND = { top: '#c2a673', front: '#97804f', edge: '#5d4d2c' };
const CONCRETE = { top: '#9a9a92', front: '#6c6c66', edge: '#3c3c38' };
const HUT = { top: '#7c8466', front: '#555b45', edge: '#30342a' };
const STEEL = '#2a2d26';

export const DEFENCE_HEIGHT = {
  quarters: 0.8, fence: 0.55, wall: 0.95, gate: 0.95, sandbags: 0.35, trench: 0, net: 0.5, mg: 0.45, bunker: 0.6, tower: 1.3, flak: 0.8,
} as const satisfies Partial<Record<BuildingKind, number>>;

export type DefenceKind = keyof typeof DEFENCE_HEIGHT;

export const isDefenceLook = (k: BuildingKind): k is DefenceKind => k in DEFENCE_HEIGHT;

function block(ctx: CanvasRenderingContext2D, f: Footprint, c: { top: string; front: string; edge: string }, inset = 0): void {
  const [x0, x1, y0, y1] = [f.x0 + inset, f.x1 - inset, f.y0 + inset * DEPTH, f.y1 - inset * DEPTH];
  ctx.fillStyle = c.front;
  ctx.fillRect(x0, y1 - f.h, x1 - x0, f.h);
  ctx.fillStyle = c.top;
  ctx.fillRect(x0, y0 - f.h, x1 - x0, y1 - y0);
  ctx.strokeStyle = c.edge;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x0, y0 - f.h, x1 - x0, y1 - y0);
  ctx.strokeRect(x0, y1 - f.h, x1 - x0, f.h);
}

function barrel(ctx: CanvasRenderingContext2D, x: number, y: number, aim: number, len: number, width: number, lift = 0): void {
  ctx.strokeStyle = STEEL;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.sin(aim) * len, y - Math.cos(aim) * len * DEPTH - lift);
  ctx.stroke();
}

/** A gate (doc 140): a wall block with yellow and black hazard stripes on its front. */
function gate(ctx: CanvasRenderingContext2D, f: Footprint): void {
  block(ctx, f, CONCRETE);
  const [x0, x1, top] = [f.x0 + 2, f.x1 - 2, f.y1 - f.h * 0.75];
  const w = (x1 - x0) / 4;
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#e0b62e' : '#23211c';
    ctx.fillRect(x0 + i * w, top, w, f.h * 0.3);
  }
}

function fence(ctx: CanvasRenderingContext2D, f: Footprint): void {
  const ym = (f.y0 + f.y1) / 2;
  ctx.strokeStyle = '#4a4436';
  ctx.lineWidth = Math.max(1.5, f.s * 0.06);
  for (const x of [f.x0 + f.s * 0.1, f.x1 - f.s * 0.1]) {
    ctx.beginPath();
    ctx.moveTo(x, ym);
    ctx.lineTo(x, ym - f.h);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(190,190,175,0.8)';
  ctx.lineWidth = 1;
  for (const k of [0.3, 0.6, 0.9]) {
    ctx.beginPath();
    ctx.moveTo(f.x0, ym - f.h * k);
    ctx.lineTo(f.x1, ym - f.h * k);
    ctx.stroke();
  }
}

function sandbags(ctx: CanvasRenderingContext2D, f: Footprint, ring: boolean): void {
  const cx = (f.x0 + f.x1) / 2;
  const cy = (f.y0 + f.y1) / 2;
  const rx = (f.x1 - f.x0) / 2;
  const ry = (f.y1 - f.y0) / 2;
  const n = ring ? 10 : 3;
  for (let i = 0; i < n; i++) {
    const a = ring ? (i / n) * Math.PI * 2 : 0;
    const x = ring ? cx + Math.cos(a) * rx * 0.75 : f.x0 + ((i + 0.5) / n) * (f.x1 - f.x0);
    const y = ring ? cy + Math.sin(a) * ry * 0.75 : cy;
    ctx.fillStyle = i % 2 ? SAND.top : SAND.front;
    ctx.beginPath();
    ctx.ellipse(x, y - f.h * 0.5, f.s * 0.2, f.h * 0.55 + 1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = SAND.edge;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function trench(ctx: CanvasRenderingContext2D, f: Footprint): void {
  const pad = f.s * 0.08;
  ctx.fillStyle = 'rgba(40,26,14,0.85)';
  ctx.fillRect(f.x0 + pad, f.y0 + pad * DEPTH, f.x1 - f.x0 - pad * 2, f.y1 - f.y0 - pad * 2 * DEPTH);
  ctx.fillStyle = 'rgba(190,160,110,0.5)';
  ctx.fillRect(f.x0 + pad, f.y1 - pad * DEPTH - 2, f.x1 - f.x0 - pad * 2, 2);
}

/** A camo net: an olive sheet with a mesh over it, see-through (doc 183). */
function net(ctx: CanvasRenderingContext2D, f: Footprint): void {
  const [x0, y0, w, d] = [f.x0 + f.s * 0.05, f.y0 - f.h, f.x1 - f.x0 - f.s * 0.1, f.y1 - f.y0];
  ctx.fillStyle = 'rgba(92,98,60,0.55)';
  ctx.fillRect(x0, y0, w, d);
  ctx.strokeStyle = 'rgba(48,52,30,0.6)';
  ctx.lineWidth = 1;
  for (let x = x0; x <= x0 + w; x += f.s * 0.12) {
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.lineTo(x, y0 + d);
    ctx.stroke();
  }
}

function hut(ctx: CanvasRenderingContext2D, f: Footprint): void {
  block(ctx, f, HUT, f.s * 0.1);
  ctx.strokeStyle = 'rgba(40,44,34,0.6)';
  ctx.lineWidth = 1;
  for (let x = f.x0 + f.s * 0.35; x < f.x1 - f.s * 0.2; x += f.s * 0.3) {
    ctx.beginPath();
    ctx.moveTo(x, f.y0 - f.h + 2);
    ctx.lineTo(x, f.y1 - f.h - 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#2d3026';
  ctx.fillRect((f.x0 + f.x1) / 2 - f.s * 0.18, f.y1 - f.h * 0.8, f.s * 0.36, f.h * 0.8);
}

function guns(ctx: CanvasRenderingContext2D, kind: DefenceKind, aim: number, f: Footprint): void {
  const cx = (f.x0 + f.x1) / 2;
  const top = (f.y0 + f.y1) / 2 - f.h;
  switch (kind) {
    case 'mg':
      sandbags(ctx, f, true);
      return barrel(ctx, cx, (f.y0 + f.y1) / 2 - f.h * 0.9, aim, f.s * 0.7, Math.max(2, f.s * 0.08));
    case 'tower':
      block(ctx, f, CONCRETE, f.s * 0.15);
      ctx.fillStyle = '#585a50';
      ctx.beginPath();
      ctx.ellipse(cx, top, f.s * 0.45, f.s * 0.45 * DEPTH + 3, 0, 0, Math.PI * 2);
      ctx.fill();
      return barrel(ctx, cx, top - 2, aim, f.s * 1.05, Math.max(3, f.s * 0.14));
    case 'flak':
      block(ctx, f, CONCRETE, f.s * 0.2);
      for (const side of [-1, 1]) barrel(ctx, cx + side * f.s * 0.14, top, aim, f.s * 0.5, Math.max(2, f.s * 0.08), f.s * 0.6);
      return;
    case 'bunker':
      block(ctx, f, CONCRETE, f.s * 0.05);
      ctx.fillStyle = '#141410';
      ctx.fillRect(f.x0 + f.s * 0.35, f.y1 - f.h * 0.7, f.x1 - f.x0 - f.s * 0.7, Math.max(2, f.h * 0.18));
      return;
    default:
      return;
  }
}

/** Draws one of the commander's defences or its quarters in the given footprint; guns point along `aim`. */
export function drawDefence(ctx: CanvasRenderingContext2D, kind: DefenceKind, aim: number, f: Footprint): void {
  switch (kind) {
    case 'fence':
      return fence(ctx, f);
    case 'wall':
      return block(ctx, f, CONCRETE);
    case 'gate':
      return gate(ctx, f);
    case 'sandbags':
      return sandbags(ctx, f, false);
    case 'trench':
      return trench(ctx, f);
    case 'net':
      return net(ctx, f);
    case 'quarters':
      return hut(ctx, f);
    case 'mg':
    case 'tower':
    case 'flak':
    case 'bunker':
      return guns(ctx, kind, aim, f);
    default:
      throw new Error(`unhandled: ${kind satisfies never}`);
  }
}
