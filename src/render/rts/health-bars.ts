import { hewn } from '../../game/rts/ice-coat';
import { shieldMax } from '../../game/rts/shields';
import type { Building, Unit } from '../../game/rts/match';

// The bars over units and buildings (docs 127, 152, 161): health, a shield's thin bar on top, a squad's rank.

function bar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, ratio: number, side: number): void {
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, 5);
  ctx.fillStyle = ratio > 0.5 ? (side === 0 ? '#5be37d' : '#ff7a5a') : ratio > 0.25 ? '#ffc83d' : '#ff4f4f';
  ctx.fillRect(x - w / 2, y, w * Math.max(0, ratio), 3);
}

/** A thing's health bar, with a thin bar on top for a shield, violet (doc 161), or a coat of ice, pale blue (doc 274). */
export function bars(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, t: Unit | Building, max: number): void {
  bar(ctx, x, y, w, t.hp / max, t.side);
  const sm = shieldMax(t);
  if (sm <= 0) return;
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(x - w / 2 - 1, y - 4, w + 2, 3);
  ctx.fillStyle = hewn(t) ? '#a9dcf2' : '#c9a2ff';
  ctx.fillRect(x - w / 2, y - 3.5, w * Math.max(0, t.shield / sm), 2);
}

/** A squad's rank (doc 152): gold chevrons over its bar. */
export function chevrons(ctx: CanvasRenderingContext2D, x: number, y: number, n: number): void {
  ctx.strokeStyle = '#ffd25a';
  ctx.lineWidth = 2;
  for (let i = 0; i < n; i++) {
    const cx = x + (i - (n - 1) / 2) * 9;
    ctx.beginPath();
    ctx.moveTo(cx - 4, y + 2);
    ctx.lineTo(cx, y - 2);
    ctx.lineTo(cx + 4, y + 2);
    ctx.stroke();
  }
}
