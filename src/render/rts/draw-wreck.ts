import type { Wreck } from '../../game/rts/match';
import { CELL_PX, DEPTH, worldToScreen, type Camera } from '../../game/rts/view';

// Wrecks and scrap heaps (doc 157) until their Blender art comes (doc 159): a low pile of dark scrap plates with rust
// edges, bigger for rubble and heavy wrecks, fading as it is looted. Shapes come from the wreck's id, so they stay put.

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
