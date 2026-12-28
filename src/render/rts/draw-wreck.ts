import { MAP_ART } from '../../data/rts/art';
import { dirIndex } from '../../game/rts/facing';
import type { Wreck } from '../../game/rts/match';
import { CELL_PX, DEPTH, worldToScreen, type Camera } from '../../game/rts/view';
import type { ArtView } from './draw-unit';
import { frameIndex } from './sheet';

// Wrecks and scrap heaps (docs 157, 159), from the desert's wreck sheet: one of four heaps or two rubbles by the
// wreck's id, a burnt-out vehicle in 8 directions by its facing, darkening as it is looted. Until the sheet loads, a
// low pile of dark scrap plates drawn in code (shapes from the wreck's id, so they stay put).

/** The wreck sheet's frame for a wreck. */
export function wreckFrame(w: Wreck): string {
  const k = Math.abs(w.id);
  if (w.look === 'heap') return `heap${k % 4}`;
  if (w.look === 'rubble') return `rubble${k % 2}`;
  return `${w.look}_${dirIndex(w.facing, 8)}`;
}

/** A wreck from its sheet; false while the sheet loads (or has no frame for it). */
export function drawWreckArt(ctx: CanvasRenderingContext2D, v: ArtView, w: Wreck): boolean {
  const sheet = v.store.ready(MAP_ART.wrecks);
  const i = sheet ? frameIndex(sheet.manifest, wreckFrame(w)) : -1;
  if (!sheet || i < 0) return false;
  const g = worldToScreen(v.cam, w.x, w.y);
  sheet.draw(ctx, i, g.x, g.y, v.cam.zoom);
  const looted = 1 - w.amount / w.start;
  if (looted > 0.05) { // drawn again over itself, multiplied: the colours darken as the scrap goes
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = looted * 0.7;
    sheet.draw(ctx, i, g.x, g.y, v.cam.zoom);
    ctx.restore();
  }
  return true;
}

const SIZE: Readonly<Record<string, number>> = { heap: 0.7, rubble: 0.95, walker: 0.75, artillery: 0.65, gunship: 0.7 };
const PLATES = 7;

function rnd(seed: number): () => number {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export function drawWreck(ctx: CanvasRenderingContext2D, cam: Camera, w: Wreck): void {
  const g = worldToScreen(cam, w.x, w.y);
  const r = (SIZE[w.look] ?? 0.55) * CELL_PX * cam.zoom;
  const left = 0.55 + 0.45 * (w.amount / w.start);
  const next = rnd(w.id);
  ctx.save();
  ctx.fillStyle = 'rgba(40,30,26,0.35)';
  ctx.beginPath();
  ctx.ellipse(g.x, g.y, r * 1.1, r * 1.1 * DEPTH, 0, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < PLATES; i++) {
    const a = next() * Math.PI * 2;
    const d = next() * r * 0.7 * left;
    const [x, y] = [g.x + Math.cos(a) * d, g.y + Math.sin(a) * d * DEPTH - next() * r * 0.35 * left];
    const s = r * (0.25 + next() * 0.3) * left;
    ctx.fillStyle = next() < 0.3 ? '#6b4a32' : next() < 0.5 ? '#3d3833' : '#2b2724';
    ctx.beginPath();
    ctx.moveTo(x - s, y);
    ctx.lineTo(x - s * 0.2, y - s * 0.7);
    ctx.lineTo(x + s, y - s * 0.2);
    ctx.lineTo(x + s * 0.3, y + s * 0.4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
