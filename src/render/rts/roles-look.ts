import { UNITS } from '../../data/rts/match-kinds';
import { sees, seesThing } from '../../game/rts/fog';
import { isUnit, type Match, type MatchEvent, type Unit } from '../../game/rts/match';
import { FLARE_LIFE, FLARE_RADIUS } from '../../game/rts/recon';
import { CELL_PX, DEPTH, PITCH_DEG, worldToScreen, type Camera } from '../../game/rts/view';

// The new roles drawn in code (doc 171): a burning flare high over its lit circle, sinking as it burns down, with a
// soft white-yellow light on the ground; the flare's arc out of the buggy's tube; a thin white-green line from a
// healer to the one it heals; a small plus rising when a fallen figure is back; own hidden snipers half seen. Pure
// functions of the match and the time, and the drawing.

export type RoleFx = 'flareShot' | 'healed';
export const ROLE_LIFE: Readonly<Record<RoleFx, number>> = { flareShot: 0.6, healed: 1.0 };
export const isRoleFx = (k: string): k is RoleFx => k in ROLE_LIFE;

/** The opacity the commander's own hidden units are drawn at (hidden enemies are not drawn at all). */
export const HIDDEN_ALPHA = 0.45;
export const unitAlpha = (u: Pick<Unit, 'hidden'>): number => (u.hidden ? HIDDEN_ALPHA : 1);

/** How high a fresh flare hangs (cells); it sinks to the ground as it burns down. */
export const FLARE_TOP = 2.5;
const RISE = 0.25; // cells: a heal line runs between the units' middles, not their feet
const UP = Math.cos((PITCH_DEG * Math.PI) / 180); // screen px a cell of height takes, per cell px
const GREEN = '150,255,170';

/** The short effect an event shows and its two ends in world cells, if any. */
export function roleFxOf(e: MatchEvent): { kind: RoleFx; ends: [number, number, number, number] } | null {
  if (e.type === 'flare') return { kind: 'flareShot', ends: [e.x0, e.y0, e.x, e.y] };
  if (e.type === 'healed') return { kind: 'healed', ends: [e.x, e.y, e.x, e.y] };
  return null;
}

export const flareHeight = (left: number): number => FLARE_TOP * Math.max(0, Math.min(1, left / FLARE_LIFE));

/** The ground light's strength: full while it burns, fading over its last second and a half, flickering a little. */
export function flareLight(left: number, time: number, seed: number): number {
  const fade = Math.max(0, Math.min(1, left / 1.5));
  return 0.22 * fade * (0.88 + 0.12 * Math.sin(time * 23 + seed * 1.7));
}

/** The heal lines to draw: each healer the commander sees, at work, to its patient. */
export function healLines(m: Match): { from: Unit; to: Unit }[] {
  const out: { from: Unit; to: Unit }[] = [];
  for (const h of m.units) {
    if (h.heals === 0 || h.hp <= 0 || !UNITS[h.kind].heal || !seesThing(m, 0, h)) continue;
    const t = m.byId.get(h.heals);
    if (isUnit(t) && t.hp > 0) out.push({ from: h, to: t });
  }
  return out;
}

type At = (u: Unit) => { x: number; y: number };

/** The flares burning and the heal lines, over the world (after the fog: a flare lights what it shows). */
export function drawRoleLook(ctx: CanvasRenderingContext2D, cam: Camera, m: Match, at: At): void {
  const s = CELL_PX * cam.zoom;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  m.flares.forEach((f, i) => {
    if (f.side !== 0 && !sees(m, 0, f.x, f.y)) return;
    const g = worldToScreen(cam, f.x, f.y);
    const light = flareLight(f.left, m.time, i);
    const r = FLARE_RADIUS * s;
    const glow = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, r);
    glow.addColorStop(0, `rgba(255,245,200,${light.toFixed(3)})`);
    glow.addColorStop(1, 'rgba(255,230,160,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(g.x, g.y, r, r * DEPTH, 0, 0, Math.PI * 2);
    ctx.fill();
    const y = g.y - flareHeight(f.left) * s * UP;
    dot(ctx, g.x, y, s * 0.35, `rgba(255,240,190,${Math.min(1, light * 3).toFixed(3)})`);
    dot(ctx, g.x, y, s * 0.08, 'rgba(255,255,240,0.95)');
  });
  ctx.globalCompositeOperation = 'source-over';
  for (const { from, to } of healLines(m)) {
    const a = at(from);
    const b = at(to);
    const p = worldToScreen(cam, a.x, a.y - RISE);
    const q = worldToScreen(cam, b.x, b.y - RISE);
    const pulse = 0.55 + 0.35 * Math.sin(m.time * 6 + from.id);
    stroke(ctx, p.x, p.y, q.x, q.y, `rgba(${GREEN},${(pulse * 0.6).toFixed(3)})`, 3);
    stroke(ctx, p.x, p.y, q.x, q.y, `rgba(255,255,255,${pulse.toFixed(3)})`, 1);
  }
  ctx.restore();
}

/** A role's short effect at its age share k: the flare's arc out of the tube, the rising plus. */
export function drawRoleFx(ctx: CanvasRenderingContext2D, kind: RoleFx, ax: number, ay: number, bx: number, by: number,
  k: number, s: number): void {
  switch (kind) {
    case 'flareShot': {
      const x = ax + (bx - ax) * k;
      const y = ay + (by - ay) * k - (Math.sin(k * Math.PI * 0.5) * FLARE_TOP + Math.sin(k * Math.PI) * 1.5) * s * UP;
      stroke(ctx, ax + (x - ax) * 0.6, ay + (y - ay) * 0.6, x, y, `rgba(230,225,215,${(0.5 * (1 - k)).toFixed(3)})`, 2);
      return dot(ctx, x, y, s * 0.1, 'rgba(255,250,220,0.95)');
    }
    case 'healed': {
      const y = ay - (0.6 + 0.8 * k) * s;
      const w = s * 0.22;
      const alpha = (1 - k).toFixed(3);
      stroke(ctx, ax - w, y, ax + w, y, `rgba(${GREEN},${alpha})`, 3);
      return stroke(ctx, ax, y - w, ax, y + w, `rgba(${GREEN},${alpha})`, 3);
    }
    default:
      throw new Error(`unhandled: ${kind satisfies never}`);
  }
}

function stroke(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, color: string, w: number): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}
