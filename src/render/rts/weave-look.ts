import { UNITS } from '../../data/rts/match-kinds';
import type { Match, Unit } from '../../game/rts/match';
import { shieldMax } from '../../game/rts/shields';
import { CELL_PX, DEPTH, PITCH_DEG, worldToScreen, type Camera } from '../../game/rts/view';

// How wave 17's two Steward auras show (doc 207): a weaver trails swaying threads of light to the friends in its
// weave whose shields are not whole, over a faint ring of its reach; a shroud's veil is a slow-turning ring of violet
// dashes on the ground with a haze inside. Both are drawn on the ground before the unit's sprite.

/** The most threads one weaver draws. */
const THREADS = 5;
/** Cells a thread's middle sways off the straight line. */
const SWAY = 0.35;
/** Cells up a weaver's hands and a friend's chest are. */
const HAND = 0.55;
const CHEST = 0.3;
const RISE = Math.cos((PITCH_DEG * Math.PI) / 180);
const VIOLET = '170,90,255';
const MAGENTA = '255,40,170';

/** The friends in a weaver's reach whose shields are not whole (hidden ones left out: a thread must not give them away). */
function woven(m: Match, u: Unit, reach: number): Unit[] {
  const out: Unit[] = [];
  for (const f of m.units) {
    if (out.length >= THREADS) break;
    if (f === u || f.side !== u.side || f.hp <= 0 || f.inside !== 0 || f.hidden) continue;
    if (f.shield < shieldMax(f) && Math.hypot(f.x - u.x, f.y - u.y) <= reach) out.push(f);
  }
  return out;
}

function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, alpha: number): void {
  ctx.strokeStyle = `rgba(${rgb},${alpha.toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * DEPTH, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function weaveThreads(ctx: CanvasRenderingContext2D, cam: Camera, m: Match, u: Unit, x: number, y: number, reach: number): void {
  const px = CELL_PX * cam.zoom;
  const g = worldToScreen(cam, x, y);
  ctx.save();
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 10]);
  ring(ctx, g.x, g.y, reach * px, MAGENTA, 0.14);
  ctx.setLineDash([]);
  ctx.globalCompositeOperation = 'lighter';
  const hand = { x: g.x, y: g.y - HAND * px * RISE };
  for (const f of woven(m, u, reach)) {
    const t = worldToScreen(cam, f.x, f.y);
    const end = { x: t.x, y: t.y - CHEST * px * RISE };
    const sway = Math.sin(m.time * 3 + f.id * 1.7) * SWAY * px;
    const [mx, my] = [(hand.x + end.x) / 2, (hand.y + end.y) / 2 - sway];
    ctx.strokeStyle = `rgba(255,170,235,${(0.45 + 0.2 * Math.sin(m.time * 6 + f.id)).toFixed(3)})`;
    ctx.lineWidth = Math.max(1, cam.zoom * 1.4);
    ctx.beginPath();
    ctx.moveTo(hand.x, hand.y);
    ctx.quadraticCurveTo(mx, my, end.x, end.y);
    ctx.stroke();
  }
  ctx.restore();
}

function veilRing(ctx: CanvasRenderingContext2D, cam: Camera, m: Match, u: Unit, x: number, y: number, reach: number): void {
  const g = worldToScreen(cam, x, y);
  const r = reach * CELL_PX * cam.zoom;
  ctx.save();
  const haze = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, r);
  haze.addColorStop(0, `rgba(${VIOLET},0)`);
  haze.addColorStop(0.75, `rgba(${VIOLET},0.05)`);
  haze.addColorStop(1, `rgba(${VIOLET},0.12)`);
  ctx.fillStyle = haze;
  ctx.beginPath();
  ctx.ellipse(g.x, g.y, r, r * DEPTH, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = Math.max(1, cam.zoom * 1.6);
  ctx.setLineDash([12, 9]);
  ctx.lineDashOffset = -(m.time * 6 + u.id * 3);
  ring(ctx, g.x, g.y, r, VIOLET, 0.32 + 0.1 * Math.sin(m.time * 1.5 + u.id));
  ctx.restore();
}

/** The Stewards' weave and veil marks for one drawn unit standing outside. */
export function drawWeaveMarks(ctx: CanvasRenderingContext2D, cam: Camera, m: Match, u: Unit, x: number, y: number): void {
  if (u.inside !== 0 || u.hp <= 0) return;
  const stats = UNITS[u.kind];
  if (stats.weave) weaveThreads(ctx, cam, m, u, x, y, stats.weave);
  if (stats.veil) veilRing(ctx, cam, m, u, x, y, stats.veil);
}
