import { UNITS } from '../../data/rts/match-kinds';
import { CELL_PX, DEPTH, worldToScreen, type Camera } from '../../game/rts/view';

// Stand-ins for wave 10's and wave 14's machines (docs 171, 191) until their Blender sheets load: a hull in the
// commander's olive, turned to `hull`, with what tells each role apart — the crawler's hopper, the buggy's open frame and
// gun, the ambulance's first-aid square (white cross on green, never a red cross), the Stomper's legs and two guns, the
// carrier's MG, the flak tank's twin barrels; wave 16's Warpack machines (doc 202) in scrap brown.

export type RoleMachine =
  | 'crawler' | 'buggy' | 'ambulance' | 'kitchen' | 'stomper' | 'carrier' | 'flakTank' | 'minelayer'
  | 'racer' | 'rattler' | 'hauler' | 'blimp' | 'hurler' | 'sledge' | 'glacier';

const HULL: Readonly<Record<RoleMachine, string>> = {
  crawler: '#7a6a3a', buggy: '#8a7f58', ambulance: '#7d8068', kitchen: '#86806c', stomper: '#545a44', carrier: '#5f6448', flakTank: '#5a5e44',
  minelayer: '#66603e', racer: '#5b5249', rattler: '#4f463c', hauler: '#463f38', blimp: '#6b6157', hurler: '#544a40', sledge: '#8fb0c2', glacier: '#7fa6ba',
};

export const isRoleMachine = (kind: string): kind is RoleMachine => kind in HULL;

function hullBox(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, hull: number, kind: RoleMachine): void {
  const [fx, fy] = [Math.sin(hull), -Math.cos(hull) * DEPTH];
  ctx.save();
  ctx.translate(x, y - r * 0.45);
  ctx.rotate(Math.atan2(fy, fx));
  ctx.fillStyle = '#2b2d23';
  ctx.fillRect(-r * 1.05, -r * 0.7, r * 2.1, r * 1.4);
  ctx.fillStyle = HULL[kind];
  ctx.fillRect(-r * 0.9, -r * 0.52, r * 1.8, r * 1.04);
  if (kind === 'crawler') {
    ctx.fillStyle = '#4a3f26';
    ctx.fillRect(-r * 0.7, -r * 0.38, r * 0.9, r * 0.76);
  }
  ctx.restore();
}

function firstAid(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.fillStyle = '#1f8a4a';
  ctx.fillRect(x - r * 0.32, y - r * 0.32, r * 0.64, r * 0.64);
  ctx.fillStyle = '#f4f4ee';
  ctx.fillRect(x - r * 0.08, y - r * 0.24, r * 0.16, r * 0.48);
  ctx.fillRect(x - r * 0.24, y - r * 0.08, r * 0.48, r * 0.16);
}

function gun(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, turret: number, long: number): void {
  const [tx, ty] = [Math.sin(turret), -Math.cos(turret) * DEPTH];
  ctx.strokeStyle = '#26281f';
  ctx.lineWidth = Math.max(2, r * 0.16);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + tx * r * long, y + ty * r * long - r * 0.2);
  ctx.stroke();
}

function legs(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, time: number): void {
  ctx.strokeStyle = '#2b2d23';
  ctx.lineWidth = Math.max(3, r * 0.28);
  const step = Math.sin(time * 4) * r * 0.25;
  for (const [side, k] of [[-1, 1], [1, -1]] as const) {
    ctx.beginPath();
    ctx.moveTo(x + side * r * 0.45, y - r * 0.9);
    ctx.lineTo(x + side * r * 0.55 + k * step, y);
    ctx.stroke();
  }
}

/** A wave-10 machine without a sprite, with its shadow. */
export function drawRoleMachine(ctx: CanvasRenderingContext2D, cam: Camera, kind: RoleMachine, x: number, y: number,
  hull: number, turret: number, time: number): void {
  const g = worldToScreen(cam, x, y);
  const r = UNITS[kind].radius * CELL_PX * cam.zoom;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(g.x, g.y, r * 1.1, r * 1.1 * DEPTH, 0, 0, Math.PI * 2);
  ctx.fill();
  if (kind === 'stomper') {
    legs(ctx, g.x, g.y, r, time);
    hullBox(ctx, g.x, g.y - r * 0.8, r * 0.8, turret, kind);
    gun(ctx, g.x + r * 0.3, g.y - r * 1.5, r, turret, 1.6);
    return;
  }
  hullBox(ctx, g.x, g.y, r, hull, kind);
  if (kind === 'ambulance') firstAid(ctx, g.x, g.y - r * 0.75, r);
  if (kind === 'buggy' || kind === 'carrier' || kind === 'racer' || kind === 'hauler' || kind === 'sledge') gun(ctx, g.x, g.y - r * 0.8, r, turret, 1.2);
  if (kind === 'hurler' || kind === 'glacier') gun(ctx, g.x, g.y - r * 0.8, r, turret, 1.8);
  if (kind === 'flakTank' || kind === 'rattler') for (const dx of [-0.15, 0.15]) gun(ctx, g.x + dx * r, g.y - r * 0.8, r, turret, 1.5);
}
