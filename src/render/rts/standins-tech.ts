import { UNITS, VENT_FUEL, type BuildingKind } from '../../data/rts/match-kinds';
import type { Vent } from '../../game/rts/match';
import { AIR_RISE } from '../../game/rts/match-intent';
import { CELL_PX, DEPTH, PITCH_DEG, worldToScreen, type Camera } from '../../game/rts/view';

// Stand-ins for wave 4 (doc 138): fuel vents, the pump and the tap, the armoury, lab and airfield, and the two
// machines without Blender art yet (artillery, gunship). Drawn in code until the art pass (wave 6).

const UP = Math.cos((PITCH_DEG * Math.PI) / 180);
const px = (cam: Camera): number => CELL_PX * cam.zoom;

export type TechLook = 'pump' | 'tap' | 'armoury' | 'lab' | 'airfield';
export const TECH_HEIGHT: Readonly<Record<TechLook, number>> = { pump: 0.8, tap: 0.7, armoury: 1, lab: 1.1, airfield: 0.25 };
export const isTechLook = (k: BuildingKind): k is TechLook => k in TECH_HEIGHT;

/** A fuel vent: a dark mouth in the ground with a green-yellow haze that thins as it empties. */
export function drawVent(ctx: CanvasRenderingContext2D, cam: Camera, v: Vent, time: number): void {
  const g = worldToScreen(cam, v.x, v.y);
  const s = px(cam);
  ctx.fillStyle = '#4a3f2c';
  ctx.beginPath();
  ctx.ellipse(g.x, g.y, s * 0.95, s * 0.95 * DEPTH, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#16120c';
  ctx.beginPath();
  ctx.ellipse(g.x, g.y, s * 0.55, s * 0.55 * DEPTH, 0, 0, Math.PI * 2);
  ctx.fill();
  drawSteam(ctx, cam, v, time);
}

const PUFF = 64;
let puff: HTMLCanvasElement | null = null;

/** One soft puff of the vents' gas, drawn scaled. */
function gasPuff(): HTMLCanvasElement | null {
  if (puff || typeof document === 'undefined') return puff;
  const c = document.createElement('canvas');
  c.width = c.height = PUFF;
  const g = c.getContext('2d');
  if (!g) return null;
  const fade = g.createRadialGradient(PUFF / 2, PUFF / 2, 0, PUFF / 2, PUFF / 2, PUFF / 2);
  fade.addColorStop(0, 'rgba(196,232,104,0.9)');
  fade.addColorStop(0.45, 'rgba(180,218,96,0.45)');
  fade.addColorStop(1, 'rgba(170,206,90,0)');
  g.fillStyle = fade;
  g.fillRect(0, 0, PUFF, PUFF);
  puff = c;
  return c;
}

const PUFFS = 6;

/** The vent's steam, rising, widening and fading, thinner as the fuel runs out. */
export function drawSteam(ctx: CanvasRenderingContext2D, cam: Camera, v: Vent, time: number): void {
  const c = gasPuff();
  const left = v.amount / VENT_FUEL;
  if (left <= 0 || !c) return;
  const g = worldToScreen(cam, v.x, v.y);
  const s = px(cam);
  ctx.save();
  for (let i = 0; i < PUFFS; i++) {
    const k = (time * 0.24 + i / PUFFS) % 1;
    const w = s * (0.38 + k * 0.75);
    ctx.globalAlpha = 0.5 * Math.min(1, k * 6) * (1 - k) * left;
    ctx.drawImage(c, g.x + Math.sin(i * 2.1 + time * 0.7) * s * 0.1 * (0.4 + k) + k * s * 0.35 - w, g.y - k * s * 1.7 * UP - w * 0.75, w * 2, w * 1.5);
  }
  ctx.restore();
}

type Sign = (ctx: CanvasRenderingContext2D, mid: number, roof: number, s: number, done: boolean) => void;

function cross(ctx: CanvasRenderingContext2D, mid: number, roof: number, s: number): void {
  ctx.beginPath();
  ctx.moveTo(mid - s * 0.35, roof - s * 0.2);
  ctx.lineTo(mid + s * 0.35, roof + s * 0.2);
  ctx.moveTo(mid + s * 0.35, roof - s * 0.2);
  ctx.lineTo(mid - s * 0.35, roof + s * 0.2);
  ctx.stroke();
}

function letterH(ctx: CanvasRenderingContext2D, mid: number, roof: number, s: number): void {
  ctx.beginPath();
  for (const dx of [-0.4, 0.4]) {
    ctx.moveTo(mid + dx * s, roof - s * 0.3);
    ctx.lineTo(mid + dx * s, roof + s * 0.3);
  }
  ctx.moveTo(mid - s * 0.4, roof);
  ctx.lineTo(mid + s * 0.4, roof);
  ctx.stroke();
}

const SIGNS: Readonly<Record<TechLook, Sign>> = {
  pump: (ctx, mid, roof, s, done) => {
    ctx.strokeStyle = '#3a3a2a';
    ctx.beginPath();
    ctx.moveTo(mid - s * 0.6, roof);
    ctx.lineTo(mid + s * 0.6, roof);
    ctx.stroke();
    ctx.fillStyle = done ? '#ff9a3c' : '#6b5040'; // the beacon
    ctx.beginPath();
    ctx.arc(mid, roof - s * 0.2, s * 0.14, 0, Math.PI * 2);
    ctx.fill();
  },
  tap: (ctx, mid, roof, s) => {
    ctx.fillStyle = 'rgba(190,230,90,0.7)';
    ctx.beginPath();
    ctx.arc(mid, roof, s * 0.22, 0, Math.PI * 2);
    ctx.fill();
  },
  armoury: (ctx, mid, roof, s) => {
    ctx.strokeStyle = '#d8c48a'; // crossed barrels
    cross(ctx, mid, roof, s);
  },
  lab: (ctx, mid, roof, s, done) => {
    ctx.fillStyle = '#c9d6e0'; // a dish and its mast
    ctx.beginPath();
    ctx.ellipse(mid, roof - s * 0.15, s * 0.38, s * 0.22, -0.4, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = done ? '#6fd3ff' : '#4a5a66';
    ctx.fillRect(mid - s * 0.04, roof - s * 0.45, s * 0.08, s * 0.3);
  },
  airfield: (ctx, mid, roof, s) => {
    ctx.strokeStyle = '#e8e2c8';
    letterH(ctx, mid, roof, s);
  },
};

/** The sign on a wave-4 building's roof (`y1` is the front's foot, `h` its height). */
export function techDetails(ctx: CanvasRenderingContext2D, kind: TechLook, x0: number, x1: number, y1: number, h: number,
  s: number, done: boolean): void {
  ctx.lineWidth = Math.max(1.5, s * 0.08);
  SIGNS[kind](ctx, (x0 + x1) / 2, y1 - h - (x1 - x0) * DEPTH * 0.5, s, done);
}

/** Mobile artillery: a long low hull on tracks with a long barrel along `turret`. */
function artillery(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, hull: number, turret: number): void {
  const [fx, fy] = [Math.sin(hull), -Math.cos(hull) * DEPTH];
  ctx.save();
  ctx.translate(x, y - r * 0.45);
  ctx.rotate(Math.atan2(fy, fx));
  ctx.fillStyle = '#2f3226';
  ctx.fillRect(-r * 1.1, -r * 0.62, r * 2.2, r * 1.24);
  ctx.fillStyle = '#7d7f62';
  ctx.fillRect(-r * 0.95, -r * 0.45, r * 1.9, r * 0.9);
  ctx.restore();
  const [tx, ty] = [Math.sin(turret), -Math.cos(turret) * DEPTH];
  ctx.strokeStyle = '#2a2c22';
  ctx.lineWidth = Math.max(2, r * 0.22);
  ctx.beginPath();
  ctx.moveTo(x, y - r * 0.8);
  ctx.lineTo(x + tx * r * 2.1, y - r * 0.8 + ty * r * 2.1 - r * 0.35);
  ctx.stroke();
  ctx.fillStyle = '#5f644d';
  ctx.beginPath();
  ctx.arc(x, y - r * 0.8, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
}

/** A gunship above its shadow: a body, a tail boom and a turning rotor disc. */
function gunship(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, hull: number, time: number): void {
  const [fx, fy] = [Math.sin(hull), -Math.cos(hull) * DEPTH];
  ctx.strokeStyle = '#3b3f30';
  ctx.lineWidth = Math.max(2, r * 0.2);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - fx * r * 1.6, y - fy * r * 1.6);
  ctx.stroke();
  ctx.fillStyle = '#6a6e52';
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.75, r * 0.5, Math.atan2(fy, fx), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(140,200,230,0.8)';
  ctx.beginPath();
  ctx.arc(x + fx * r * 0.45, y + fy * r * 0.45 - r * 0.1, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(220,220,200,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(x, y - r * 0.55, r * 1.5, r * 1.5 * DEPTH, 0, 0, Math.PI * 2);
  ctx.stroke();
  const a = time * 14;
  ctx.beginPath();
  ctx.moveTo(x - Math.cos(a) * r * 1.5, y - r * 0.55 - Math.sin(a) * r * 1.5 * DEPTH);
  ctx.lineTo(x + Math.cos(a) * r * 1.5, y - r * 0.55 + Math.sin(a) * r * 1.5 * DEPTH);
  ctx.stroke();
}

/** The machines drawn in code until their sheets load, with their shadows: the artillery and the fliers (the lifter
 * and the plane are drawn as the gunship). */
export type TechMachine = 'artillery' | 'gunship' | 'lifter' | 'strafer';
export const isTechMachine = (k: string): k is TechMachine => k === 'artillery' || k === 'gunship' || k === 'lifter' || k === 'strafer';

export function drawMachine(ctx: CanvasRenderingContext2D, cam: Camera, kind: TechMachine, x: number, y: number,
  hull: number, turret: number, time: number): void {
  const g = worldToScreen(cam, x, y);
  const r = UNITS[kind].radius * px(cam);
  ctx.fillStyle = kind === 'artillery' ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(g.x, g.y, r * 1.1, r * 1.1 * DEPTH, 0, 0, Math.PI * 2);
  ctx.fill();
  if (kind === 'artillery') return artillery(ctx, g.x, g.y, r, hull, turret);
  const up = worldToScreen(cam, x, y - AIR_RISE);
  gunship(ctx, up.x, up.y, r, hull, time);
}
