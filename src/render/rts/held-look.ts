import { BUILDINGS } from '../../data/rts/match-kinds';
import type { Match } from '../../game/rts/match';
import { CELL_PX, worldToScreen, type Camera } from '../../game/rts/view';
import { buildingHeight } from './standins';

// The people of a cut-off outpost (doc 262): paler than ours, a slate-grey, frayed pennant over each of their buildings, until somebody
// of ours stands at their gate.

export const HELD_ALPHA = 0.8;

/** The grey pennants over the outpost's buildings. */
export function drawPennants(ctx: CanvasRenderingContext2D, m: Match, cam: Camera): void {
  if (!m.outpost || m.outpost.relieved) return;
  const s = CELL_PX * cam.zoom;
  for (const b of m.buildings) {
    if (!b.held || b.hp <= 0 || BUILDINGS[b.kind].size < 2) continue;
    const p = worldToScreen(cam, b.x, b.cy);
    const [x, y] = [p.x, p.y - buildingHeight(b, cam) - s * 0.42];
    const wave = Math.sin(m.time * 3 + b.id) * s * 0.05;
    ctx.strokeStyle = 'rgba(20,24,28,0.85)';
    ctx.lineWidth = Math.max(1.2, s * 0.035);
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.42);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.fillStyle = '#6d7680';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + s * 0.2, y + s * 0.02 + wave, x + s * 0.42, y + s * 0.11 + wave);
    ctx.lineTo(x + s * 0.31, y + s * 0.13 + wave * 0.8);
    ctx.lineTo(x + s * 0.36, y + s * 0.19 + wave);
    ctx.lineTo(x, y + s * 0.22);
    ctx.fill();
  }
}
