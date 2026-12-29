import { minesSeenBy } from '../../game/rts/mines';
import type { Match } from '../../game/rts/match';
import { FUSE } from '../../game/rts/charges';
import { sees } from '../../game/rts/fog';
import { CELL_PX, DEPTH, worldToScreen, type Camera } from '../../game/rts/view';

// Wave 15 on the ground (docs 195–197): the commander's mines, half sunk in the sand with a pressure plate (the enemy
// never sees them), and a charge on an enemy building, its light blinking faster as the fuse burns down. Drawn in code
// over the terrain, under the units.

/** How a charge's light blinks: on or off now, quicker as the fuse runs out (`left` seconds of FUSE). */
export function blinkOn(left: number, time: number): boolean {
  const rate = 2 + 8 * (1 - Math.max(0, Math.min(1, left / FUSE))); // blinks a second
  return Math.floor(time * rate * 2) % 2 === 0;
}

function mine(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  ctx.fillStyle = 'rgba(40,34,26,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y + s * 0.02, s * 0.2, s * 0.2 * DEPTH, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5b5a48';
  ctx.beginPath();
  ctx.ellipse(x, y, s * 0.15, s * 0.15 * DEPTH, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7d7b62';
  ctx.beginPath();
  ctx.ellipse(x, y - s * 0.015, s * 0.07, s * 0.07 * DEPTH, 0, 0, Math.PI * 2);
  ctx.fill();
}

function charge(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, lit: boolean): void {
  ctx.fillStyle = '#3c3a2c';
  ctx.fillRect(x - s * 0.12, y - s * 0.16, s * 0.24, s * 0.14);
  ctx.fillStyle = '#8a7a4a';
  ctx.fillRect(x - s * 0.1, y - s * 0.14, s * 0.06, s * 0.1);
  ctx.fillRect(x + s * 0.04, y - s * 0.14, s * 0.06, s * 0.1);
  ctx.fillStyle = lit ? '#ff3a2a' : '#5a1a14';
  ctx.beginPath();
  ctx.arc(x, y - s * 0.2, Math.max(1.5, s * 0.035), 0, Math.PI * 2);
  ctx.fill();
  if (!lit) return;
  ctx.fillStyle = 'rgba(255,70,50,0.35)';
  ctx.beginPath();
  ctx.arc(x, y - s * 0.2, s * 0.1, 0, Math.PI * 2);
  ctx.fill();
}

/** The commander's mines and every charge where the commander sees it. */
export function drawRaids(ctx: CanvasRenderingContext2D, cam: Camera, m: Match): void {
  if (m.mines.length === 0 && m.charges.length === 0) return;
  const s = CELL_PX * cam.zoom;
  for (const p of minesSeenBy(m, 0)) {
    const g = worldToScreen(cam, p.x, p.y);
    if (g.x > -s && g.x < 1280 + s && g.y > -s && g.y < 720 + s) mine(ctx, g.x, g.y, s);
  }
  for (const c of m.charges) {
    if (c.side !== 0 && !sees(m, 0, c.x, c.y)) continue;
    const g = worldToScreen(cam, c.x, c.y);
    charge(ctx, g.x, g.y, s, blinkOn(c.left, m.time));
  }
}
