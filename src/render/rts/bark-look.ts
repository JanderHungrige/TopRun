import { worldToScreen, type Camera } from '../../game/rts/view';
import { setFont, text } from '../text';

// A trooper's answer over its head (doc 233): a small dark radio tag with a tail, kept on the screen.

export function drawBark(ctx: CanvasRenderingContext2D, cam: Camera, x: number, y: number, line: string, fade: number): void {
  const p = worldToScreen(cam, x, y);
  ctx.save();
  setFont(ctx, 14, true);
  const w = ctx.measureText(line).width + 20;
  const bx = Math.max(8, Math.min(1272 - w, p.x - w / 2));
  const by = Math.max(64, p.y - 34 - 30 * Math.min(1.4, cam.zoom));
  ctx.globalAlpha = Math.max(0, Math.min(1, fade));
  ctx.fillStyle = 'rgba(14,20,18,0.86)';
  ctx.strokeStyle = 'rgba(124,220,150,0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(bx, by, w, 24, 5);
  ctx.fill();
  ctx.stroke();
  const tail = Math.max(bx + 10, Math.min(bx + w - 10, p.x));
  ctx.beginPath();
  ctx.moveTo(tail - 5, by + 24);
  ctx.lineTo(tail, by + 31);
  ctx.lineTo(tail + 5, by + 24);
  ctx.fill();
  text(ctx, line, bx + w / 2, by + 17, { size: 14, align: 'center', color: '#d8f5dd' });
  ctx.restore();
}
