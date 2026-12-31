import type { World } from '../../data/rts/match-map';
import { COLORS } from '../text';

// The gust button (doc 248): wind in the desert and the steppe, a cloud with rain in the jungle; while its storm blows, the
// rim shows how much of it is left.

type Ctx = CanvasRenderingContext2D;
interface Rect { x: number; y: number; w: number; h: number }

function wind(ctx: Ctx, x: number, y: number): void {
  ctx.beginPath();
  ctx.moveTo(x - 12, y - 5);
  ctx.lineTo(x + 3, y - 5);
  ctx.arc(x + 3, y - 9, 4, Math.PI / 2, -Math.PI, true);
  ctx.moveTo(x - 13, y);
  ctx.lineTo(x + 8, y);
  ctx.arc(x + 8, y - 4.5, 4.5, Math.PI / 2, -Math.PI * 0.9, true);
  ctx.moveTo(x - 9, y + 5);
  ctx.lineTo(x + 2, y + 5);
  ctx.arc(x + 2, y + 8.5, 3.5, -Math.PI / 2, Math.PI * 0.9);
  ctx.stroke();
}

function rain(ctx: Ctx, x: number, y: number): void {
  ctx.beginPath();
  ctx.moveTo(x - 8, y + 1);
  ctx.arc(x - 7, y - 3, 4.5, Math.PI * 0.6, Math.PI * 1.5);
  ctx.arc(x, y - 6, 6, Math.PI * 1.15, Math.PI * 1.9);
  ctx.arc(x + 7, y - 3, 4.5, Math.PI * 1.4, Math.PI * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  for (const dx of [-6, 0, 6]) {
    ctx.moveTo(x + dx, y + 5);
    ctx.lineTo(x + dx - 3, y + 11);
  }
  ctx.stroke();
}

/** `gone`: the share of a running storm that is over, null in calm weather. */
export function drawGustSign(ctx: Ctx, r: Rect, world: World, gone: number | null): void {
  const color = gone === null ? COLORS.ink : COLORS.gold;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.w, r.h, 8);
  ctx.fillStyle = 'rgba(20,32,48,0.92)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.stroke();
  if (gone !== null) {
    ctx.fillStyle = 'rgba(255,184,40,0.3)';
    ctx.save();
    ctx.clip();
    ctx.fillRect(r.x, r.y, r.w * (1 - gone), r.h);
    ctx.restore();
  }
  [ctx.strokeStyle, ctx.fillStyle, ctx.lineWidth, ctx.lineCap] = [color, color, 2, 'round'];
  if (world === 'jungle') rain(ctx, r.x + r.w / 2, r.y + r.h / 2);
  else wind(ctx, r.x + r.w / 2, r.y + r.h / 2 + 2);
  ctx.restore();
}
