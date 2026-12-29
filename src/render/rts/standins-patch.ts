import type { Patch } from '../../game/rts/match';
import { CELL_PX, DEPTH, PITCH_DEG, worldToScreen, type Camera } from '../../game/rts/view';

// A mineral patch's stand-in (doc 127), for the moment before the desert's crystal sheet loads (moved out of
// standins.ts in doc 218).

const UP = Math.cos((PITCH_DEG * Math.PI) / 180);
const px = (cam: Camera): number => CELL_PX * cam.zoom;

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
