import type { Building } from '../../game/rts/match';
import { CELL_PX, DEPTH, worldToScreen, type Camera } from '../../game/rts/view';

// The rally point of the selected building (doc 258): a flag on a pole where its troops gather, and a dashed line that
// runs from the building to it.

const CLOTH = 'rgb(120,214,120)';
const CLOTH_DARK = 'rgb(70,150,84)';
const LINE = 'rgba(140,235,140,0.75)';
const DASH = 9;

/** Steps of dash a second the line runs toward the flag. */
const RUN = 22;

function line(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, time: number): void {
  ctx.setLineDash([DASH, DASH * 0.8]);
  ctx.lineDashOffset = -time * RUN;
  for (const [color, w] of [['rgba(6,10,18,0.55)', 4.5], [LINE, 2]] as const) {
    [ctx.strokeStyle, ctx.lineWidth] = [color, w];
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

/** The cloth from the pole's top, waving. */
function cloth(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, time: number): void {
  const long = 0.34 * s;
  const high = 0.2 * s;
  const wave = (t: number): number => Math.sin(time * 5 - t * 4) * 0.035 * s * t;
  for (let i = 0; i < 6; i++) {
    const [a, b] = [i / 6, (i + 1) / 6];
    ctx.fillStyle = Math.sin(time * 5 - a * 4 + 1) > 0 ? CLOTH : CLOTH_DARK;
    ctx.beginPath();
    ctx.moveTo(x + a * long, y + wave(a) + a * high * 0.28);
    ctx.lineTo(x + b * long + 0.5, y + wave(b) + b * high * 0.28);
    ctx.lineTo(x + b * long + 0.5, y + wave(b) + high * (1 - b * 0.28));
    ctx.lineTo(x + a * long, y + wave(a) + high * (1 - a * 0.28));
    ctx.fill();
  }
}

export function drawFlag(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, time: number): void {
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(x, y, 0.13 * s, 0.13 * s * DEPTH, 0, 0, Math.PI * 2);
  ctx.fill();
  const top = y - 0.72 * s;
  ctx.fillStyle = 'rgb(58,42,28)';
  ctx.fillRect(x - 0.025 * s, top, 0.05 * s, y - top);
  ctx.fillStyle = 'rgb(150,112,72)';
  ctx.fillRect(x - 0.025 * s, top, 0.022 * s, y - top);
  cloth(ctx, x + 0.025 * s, top + 0.02 * s, s, time);
}

/** Draws the flag and the line of a selected building that has a rally point. */
export function drawRally(ctx: CanvasRenderingContext2D, cam: Camera, b: Building, time: number): void {
  if (!b.rally) return;
  const from = worldToScreen(cam, b.x, b.cy + b.size);
  const to = worldToScreen(cam, b.rally.x, b.rally.y);
  ctx.save();
  line(ctx, from.x, from.y, to.x, to.y, time);
  drawFlag(ctx, to.x, to.y, CELL_PX * cam.zoom, time);
  ctx.restore();
}
