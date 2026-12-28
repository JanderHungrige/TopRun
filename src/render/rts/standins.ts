import { BUILDINGS, UNITS, type Side } from '../../data/rts/match-kinds';
import type { Building, Patch } from '../../game/rts/match';
import { AIR_RISE } from '../../game/rts/match-intent';
import { CELL_PX, DEPTH, PITCH_DEG, worldToScreen, type Camera } from '../../game/rts/view';
import { DEFENCE_HEIGHT, drawDefence, isDefenceLook } from './standins-defence';
import { isTechLook, TECH_HEIGHT, techDetails } from './standins-tech';
import { bodyRadius } from '../../game/rts/squads';
import { BODY, BUILDING_LOOK, type FigureKind } from './standins-bodies';

// Stand-in art for the playable match (docs 127, 132): everything without Blender art yet, drawn in code in the angled
// view (the defences in standins-defence.ts). Clear shapes in each side's colours; the art pass (initiative ground-command, wave 6) replaces them.

const UP = Math.cos((PITCH_DEG * Math.PI) / 180); // screen px a world height cell rises, per ground px
const SIDE_COLORS: Readonly<Record<Side, { top: string; front: string; edge: string }>> = {
  0: { top: '#8e9378', front: '#5f644d', edge: '#34382b' },
  1: { top: '#86506f', front: '#53304a', edge: '#2a1626' },
};
const HEIGHT: Readonly<Record<Building['kind'], number>> = {
  hq: 1.4, generator: 0.9, barracks: 1.2, depot: 1.1, hive: 1.7, nest: 1.1, camp: 1.5, pit: 0.8, yard: 1.2,
  beacon: 2.2, chamber: 1.2, spire: 1.8, cradle: 1.1, renewal: 1.4, rift: 0.2,
  ...DEFENCE_HEIGHT, ...TECH_HEIGHT,
};

const px = (cam: Camera): number => CELL_PX * cam.zoom;

/** A building: an angled box (the commander) or a dome (the hive); scaffolding and a bar while it grows. */
export function drawBuilding(ctx: CanvasRenderingContext2D, cam: Camera, b: Building): void {
  const p0 = worldToScreen(cam, b.cx, b.cy);
  const p1 = worldToScreen(cam, b.cx + b.size, b.cy + b.size);
  const grow = b.done ? 1 : 0.35 + 0.65 * b.progress;
  const h = HEIGHT[b.kind] * px(cam) * UP * grow;
  const c = BUILDING_LOOK[b.kind] ?? SIDE_COLORS[b.side];
  ctx.save();
  if (isDefenceLook(b.kind)) {
    drawDefence(ctx, b.kind, b.aim, { x0: p0.x, y0: p0.y, x1: p1.x, y1: p1.y, h, s: px(cam) });
    if (!b.done) scaffold(ctx, p0.x, p0.y - h, p1.x, p1.y, b.progress);
    return ctx.restore();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  if (b.side === 0) ctx.fillRect(p0.x + 4, p0.y + 4, p1.x - p0.x, p1.y - p0.y);
  else ellipse(ctx, (p0.x + p1.x) / 2 + 4, (p0.y + p1.y) / 2 + 4, (p1.x - p0.x) / 2, (p1.y - p0.y) / 2);
  if (b.side === 1 && !BUILDING_LOOK[b.kind]) dome(ctx, p0.x, p0.y, p1.x, p1.y, h, c);
  else box(ctx, p0.x, p0.y, p1.x, p1.y, h, c);
  if (isTechLook(b.kind)) techDetails(ctx, b.kind, p0.x, p1.x, p1.y, h, px(cam), b.done);
  else details(ctx, b, p0.x, p1.x, p1.y, h, px(cam));
  if (!b.done) scaffold(ctx, p0.x, p0.y - h, p1.x, p1.y, b.progress);
  ctx.restore();
}

function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function box(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, h: number,
  c: { top: string; front: string; edge: string }): void {
  ctx.fillStyle = c.front;
  ctx.fillRect(x0, y1 - h, x1 - x0, h);
  ctx.fillStyle = c.top;
  ctx.fillRect(x0, y0 - h, x1 - x0, y1 - y0);
  ctx.strokeStyle = c.edge;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x0, y0 - h, x1 - x0, y1 - y0);
  ctx.strokeRect(x0, y1 - h, x1 - x0, h);
}

function dome(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, h: number,
  c: { top: string; front: string; edge: string }): void {
  const cx = (x0 + x1) / 2;
  const rx = (x1 - x0) / 2;
  const ry = (y1 - y0) / 2;
  const base = (y0 + y1) / 2;
  ctx.fillStyle = c.front;
  ctx.beginPath();
  ctx.ellipse(cx, base, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(cx - rx * 0.3, base - h * 0.8, 2, cx, base - h * 0.3, rx * 1.1);
  g.addColorStop(0, c.top);
  g.addColorStop(1, c.front);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(cx, base - h * 0.45, rx * 0.92, h * 0.6 + ry * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = c.edge;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function glow(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, r: number): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function disc(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, r: number): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** A sign of what the building is: a power core, doors, a vent. */
function details(ctx: CanvasRenderingContext2D, b: Building, x0: number, x1: number, y1: number, h: number, s: number): void {
  const mid = (x0 + x1) / 2;
  switch (b.kind) {
    case 'generator':
      return disc(ctx, b.done ? '#ffd65a' : '#6b6340', mid, y1 - h - s * 0.55, s * 0.28);
    case 'barracks':
    case 'depot':
    case 'hq': {
      const w = b.kind === 'depot' ? s * 1.6 : s * 0.7;
      ctx.fillStyle = '#2d3026';
      ctx.fillRect(mid - w / 2, y1 - h * 0.75, w, h * 0.75);
      return;
    }
    case 'camp':
    case 'pit':
    case 'yard':
      return glow(ctx, 'rgba(255,150,60,0.7)', mid, y1 - h * 0.6, s * 0.14); // a fire pit
    case 'beacon':
    case 'chamber':
    case 'spire':
    case 'cradle':
    case 'renewal':
    case 'rift':
      return glow(ctx, 'rgba(255,63,191,0.75)', mid, y1 - h * 0.95, s * (b.kind === 'beacon' ? 0.3 : 0.16)); // a magenta core
    case 'hive':
    case 'nest':
      return glow(ctx, 'rgba(150,255,120,0.55)', mid, y1 - h * 0.9, s * (b.kind === 'hive' ? 0.3 : 0.18));
    case 'quarters':
    case 'fence':
    case 'wall':
    case 'gate':
    case 'sandbags':
    case 'trench':
    case 'net':
    case 'mg':
    case 'bunker':
    case 'tower':
    case 'flak':
      return; // drawn by drawDefence
    case 'pump':
    case 'tap':
    case 'armoury':
    case 'lab':
    case 'airfield':
      return; // drawn by techDetails
    default:
      throw new Error(`unhandled: ${b.kind satisfies never}`);
  }
}

export function scaffold(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, progress: number): void {
  ctx.strokeStyle = 'rgba(230,200,120,0.7)';
  ctx.lineWidth = 1;
  for (let x = x0; x <= x1; x += 10) {
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.lineTo(x, y1);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(x0, y1 + 4, x1 - x0, 5);
  ctx.fillStyle = '#ffc83d';
  ctx.fillRect(x0, y1 + 4, (x1 - x0) * progress, 5);
}

/** A mineral patch: a cluster of cyan crystals that shrinks as it is mined. */
export function drawPatch(ctx: CanvasRenderingContext2D, cam: Camera, p: Patch): void {
  const g = worldToScreen(cam, p.x, p.y);
  const s = px(cam) * (0.45 + 0.55 * Math.min(1, p.amount / 1500));
  const shards: readonly [number, number, number][] = [[-0.28, 0.75, 0.16], [0.02, 1, 0.2], [0.3, 0.7, 0.15]];
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(g.x, g.y, s * 0.5, s * 0.5 * DEPTH, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const [dx, tall, wide] of shards) {
    const x = g.x + dx * s;
    ctx.fillStyle = '#4fd8ff';
    ctx.beginPath();
    ctx.moveTo(x - wide * s, g.y);
    ctx.lineTo(x, g.y - tall * s * UP);
    ctx.lineTo(x + wide * s, g.y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(220,250,255,0.75)';
    ctx.beginPath();
    ctx.moveTo(x - wide * s * 0.2, g.y - 2);
    ctx.lineTo(x, g.y - tall * s * UP);
    ctx.lineTo(x + wide * s * 0.35, g.y - 2);
    ctx.closePath();
    ctx.fill();
  }
}

export type { FigureKind } from './standins-bodies';

/** A unit without a sprite: a figure (the commander's infantry) or a beetle (the hive), facing `hull`. */
export function drawFigure(ctx: CanvasRenderingContext2D, cam: Camera, kind: FigureKind, x: number,
  y: number, hull: number): void {
  const g = worldToScreen(cam, x, y);
  const look = BODY[kind];
  const r = bodyRadius(kind) * px(cam) * look.size;
  const fx = Math.sin(hull);
  const fy = -Math.cos(hull) * DEPTH;
  const air = UNITS[kind].air;
  ctx.fillStyle = air ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(g.x, g.y, r, r * DEPTH, 0, 0, Math.PI * 2);
  ctx.fill();
  if (air) {
    const up = worldToScreen(cam, x, y - AIR_RISE);
    wings(ctx, up.x, up.y - r * 0.5, r, fx, fy);
    return beetle(ctx, up.x, up.y, r, fx, fy, look, false);
  }
  if (UNITS[kind].side === 0 || look.upright) figure(ctx, g.x, g.y, r, fx, fy, look, kind === 'engineer' ? 0 : kind === 'rocket' ? 2 : 1);
  else beetle(ctx, g.x, g.y, r, fx, fy, look, kind === 'spitter' || kind === 'bombard');
  if (kind === 'brute') plates(ctx, g.x, g.y, r, fx, fy);
}

/** A glider's two pale wings, spread across its heading. */
function wings(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fx: number, fy: number): void {
  ctx.fillStyle = 'rgba(200,230,170,0.45)';
  ctx.strokeStyle = 'rgba(60,80,40,0.7)';
  ctx.lineWidth = 1;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(x - fy * side * r * 1.1, y + fx * side * r * 0.55, r * 1.1, r * 0.42, Math.atan2(fy, fx) + side * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

/** A figure; `gun` 0 none, 1 a rifle, 2 a rocket tube over the shoulder. */
function figure(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fx: number, fy: number,
  look: { body: string; head: string }, gun: number): void {
  ctx.fillStyle = look.body;
  ctx.beginPath();
  ctx.ellipse(x, y - r * 0.9, r * 0.55, r * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();
  if (gun > 0) {
    const [len, rise] = gun === 2 ? [1.3, 1.6] : [1.6, 1];
    ctx.strokeStyle = gun === 2 ? '#4a4f36' : '#222';
    ctx.lineWidth = Math.max(1.5, r * (gun === 2 ? 0.34 : 0.18));
    ctx.beginPath();
    ctx.moveTo(x - fx * r * 0.6, y - r * rise - fy * r * 0.6);
    ctx.lineTo(x + fx * r * len, y - r * rise + fy * r * len);
    ctx.stroke();
  }
  ctx.fillStyle = look.head;
  ctx.beginPath();
  ctx.arc(x, y - r * 1.9, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
}

function beetle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fx: number, fy: number,
  look: { body: string; head: string }, sac: boolean): void {
  ctx.strokeStyle = '#1d1410';
  ctx.lineWidth = Math.max(1, r * 0.14);
  for (const side of [-1, 1]) {
    for (const k of [-0.5, 0, 0.5]) {
      ctx.beginPath();
      ctx.moveTo(x + k * fx * r, y - r * 0.4 + k * fy * r);
      ctx.lineTo(x + k * fx * r - fy * side * r * 1.1, y - r * 0.2 + k * fy * r + fx * side * r * 0.5);
      ctx.stroke();
    }
  }
  ctx.fillStyle = look.body;
  ctx.beginPath();
  ctx.ellipse(x, y - r * 0.5, r * 0.9, r * 0.65, Math.atan2(fy, fx), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = look.head;
  ctx.beginPath();
  ctx.arc(x + fx * r * 0.85, y - r * 0.55 + fy * r * 0.85, r * 0.4, 0, Math.PI * 2);
  ctx.fill();
  if (!sac) return;
  ctx.fillStyle = 'rgba(126,217,87,0.85)';
  ctx.beginPath();
  ctx.arc(x - fx * r * 0.3, y - r * 0.95 - fy * r * 0.3, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
}

/** A brute's armour plates across its back. */
function plates(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fx: number, fy: number): void {
  ctx.strokeStyle = 'rgba(30,10,14,0.8)';
  ctx.lineWidth = Math.max(1.5, r * 0.12);
  for (const k of [-0.35, 0, 0.35]) {
    ctx.beginPath();
    ctx.moveTo(x + k * fx * r - fy * r * 0.6, y - r * 0.5 + k * fy * r + fx * r * 0.3);
    ctx.lineTo(x + k * fx * r + fy * r * 0.6, y - r * 0.5 + k * fy * r - fx * r * 0.3);
    ctx.stroke();
  }
}

/** How tall a building is drawn, in screen px (for labels and bars above it). */
export const buildingHeight = (b: Building, cam: Camera): number => HEIGHT[b.kind] * px(cam) * UP;

export const footprintOf = (kind: Building['kind']): number => BUILDINGS[kind].size;
