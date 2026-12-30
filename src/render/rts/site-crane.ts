import { ARM_STEP, MAST, REACH } from '../../data/rts/site-art';
import type { Building } from '../../game/rts/match';
import { craneAt } from '../../game/rts/site-stage';
import { DEPTH, worldToScreen, type Camera } from '../../game/rts/view';
import { frameIndex, type Sheet } from './sheet';

// The crane at a big site (doc 249): its mast by the site's south-west corner, the arm's frame for its turn, the rope
// and the steel that hangs on it. `clock` is the seconds built so far, so it stands still when nobody builds.

const UP = Math.sqrt(1 - DEPTH * DEPTH);

export function drawCrane(ctx: CanvasRenderingContext2D, cam: Camera, kit: Sheet, sheet: Sheet, b: Building, clock: number, drop: number): void {
  const [x, y] = [b.cx - 0.12, b.cy + b.size - 0.05];
  const foot = worldToScreen(cam, x, y);
  const c = craneAt(clock, b.id, Math.min(0.7, drop));
  const cell = worldToScreen(cam, x + 1, y).x - foot.x;
  kit.draw(ctx, Math.max(0, frameIndex(kit.manifest, 'mast')), foot.x, foot.y, cam.zoom);
  const a = (c.arm * ARM_STEP * Math.PI) / 180;
  const under = worldToScreen(cam, x + Math.sin(a) * REACH, y - Math.cos(a) * REACH);
  const [top, hook] = [under.y - MAST * UP * cell, under.y - c.hook * MAST * UP * cell];
  ctx.strokeStyle = 'rgba(20,18,16,0.9)';
  ctx.lineWidth = Math.max(0.8, cell * 0.014);
  ctx.beginPath();
  ctx.moveTo(under.x, top);
  ctx.lineTo(under.x, hook);
  ctx.stroke();
  if (c.loaded) sheet.draw(ctx, Math.max(0, frameIndex(sheet.manifest, 'load')), under.x, hook + 0.24 * UP * cell, cam.zoom);
  sheet.draw(ctx, Math.max(0, frameIndex(sheet.manifest, `arm${c.arm}`)), foot.x, foot.y, cam.zoom);
}
