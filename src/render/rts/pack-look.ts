import { UNITS } from '../../data/rts/match-kinds';
import { DRUM_REACH } from '../../game/rts/drums';
import { isUnit, type Match, type Unit } from '../../game/rts/match';
import { CELL_PX, DEPTH, worldToScreen, type Camera } from '../../game/rts/view';

// How wave 16's two new rules show (doc 202): the beat's reach pulses as a faint ring under a drummer, a little
// stronger on each beat, and a snared unit trails a short chain toward the harpooner who hit it, fading as the snare
// runs out. Both are drawn on the ground before the unit's sprite.

/** Beats a second, matching the drummer's act0/act1 loop (art-pose WORK_RATE). */
const BEAT_RATE = 2;
/** Cells of chain drawn from a snared unit toward its harpooner. */
const CHAIN = 1.4;
const LINKS = 7;
const SNARE_FADE = 2.5;

/** The faint ring of the beat's reach under a drummer standing outside. */
function beatRing(ctx: CanvasRenderingContext2D, cam: Camera, u: Unit, x: number, y: number, time: number): void {
  const g = worldToScreen(cam, x, y);
  const r = DRUM_REACH * CELL_PX * cam.zoom;
  const beat = (time * BEAT_RATE + u.id * 0.37) % 1;
  ctx.save();
  ctx.strokeStyle = `rgba(255,140,60,${0.16 + 0.22 * (1 - beat)})`;
  ctx.lineWidth = 1.5 + 1.5 * (1 - beat);
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.ellipse(g.x, g.y, r, r * DEPTH, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** The chain from a snared unit toward the harpooner who snared it (while that one lives). */
function snareChain(ctx: CanvasRenderingContext2D, cam: Camera, m: Match, u: Unit, x: number, y: number): void {
  const by = m.byId.get(u.snaredBy);
  if (!isUnit(by) || by.hp <= 0) return;
  const [dx, dy] = [by.x - u.x, by.y - u.y];
  const d = Math.hypot(dx, dy) || 1;
  const len = Math.min(CHAIN, d);
  const a = worldToScreen(cam, x, y - 0.15);
  const b = worldToScreen(cam, x + (dx / d) * len, y + (dy / d) * len - 0.15);
  ctx.save();
  ctx.globalAlpha = Math.min(1, u.snared / SNARE_FADE) * 0.9;
  ctx.fillStyle = '#3a342c';
  ctx.strokeStyle = '#8f8676';
  ctx.lineWidth = 1;
  const s = Math.max(1.5, cam.zoom * 2.2);
  for (let i = 0; i <= LINKS; i++) {
    const k = i / LINKS;
    ctx.beginPath();
    ctx.ellipse(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, s, s * 0.6, Math.atan2(b.y - a.y, b.x - a.x), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/** The Warpacks' ground marks for one drawn unit. */
export function drawPackMarks(ctx: CanvasRenderingContext2D, cam: Camera, m: Match, u: Unit, x: number, y: number): void {
  if (UNITS[u.kind].drums && u.inside === 0) beatRing(ctx, cam, u, x, y, m.time);
  if (u.snared > 0) snareChain(ctx, cam, m, u, x, y);
}
