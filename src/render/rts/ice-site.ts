import type { Building } from '../../game/rts/match';
import { DEPTH } from '../../game/rts/view';
import { cellHash } from '../../game/rts/cell-hash';

// An Ice Hewer's building site (doc 276): trodden snow with hewn blocks lying ready round it, fewer the higher the walls stand;
// the walls themselves close bay by bay as on any site (site-look.ts), without scaffold, crane or welder.

type Ctx = CanvasRenderingContext2D;
/** Blocks that lie round a site a cell of its size, and how much of them is used up when it stands. */
const BLOCKS = 5;

/** One hewn block with its foot at (x, y), `s` wide. */
function block(ctx: Ctx, x: number, y: number, s: number): void {
  const [w, h, d] = [s * 0.5, s * 0.5, s * 0.34];
  ctx.fillStyle = 'rgba(28,44,66,0.3)';
  ctx.beginPath();
  ctx.ellipse(x + s * 0.25, y + s * 0.05, s * 0.62, s * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const [color, pts] of [
    ['#6f9cb4', [[-w, -d / 2], [0, 0], [0, -h], [-w, -h - d / 2]]], ['#96bfd2', [[0, 0], [w, -d / 2], [w, -h - d / 2], [0, -h]]],
    ['#d3e8f0', [[-w, -h - d / 2], [0, -h], [w, -h - d / 2], [0, -h - d]]],
  ] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const [px, py] of pts) ctx.lineTo(x + px, y + py);
    ctx.closePath();
    ctx.fill();
  }
}

/** The blocks that still lie ready: each goes as the walls rise. */
export function blocksLeft(b: Pick<Building, 'size' | 'progress'>): number {
  return Math.ceil(b.size * BLOCKS * (1 - Math.max(0, Math.min(1, b.progress))));
}

/** Trodden snow under the site and the blocks round its edge, those behind it first. */
export function drawIceGround(ctx: Ctx, b: Building, x: number, y: number, cell: number): void {
  const r = (b.size / 2) * cell;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, DEPTH);
  const g = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 1.15);
  g.addColorStop(0, 'rgba(122,146,172,0.62)');
  g.addColorStop(0.75, 'rgba(150,170,192,0.45)');
  g.addColorStop(1, 'rgba(170,188,206,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-r * 1.15, -r * 1.15, r * 2.3, r * 2.3);
  ctx.restore();
  const spots = Array.from({ length: blocksLeft(b) }, (_, k) => {
    const a = (k * 2.39996 + cellHash(b.cx, b.cy, 7)) % (Math.PI * 2);
    const d = r * (0.9 + 0.045 * cellHash(b.cx + k, b.cy, 5));
    return { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * DEPTH, s: cell * (0.2 + 0.025 * cellHash(b.cx, b.cy + k, 4)) };
  }).sort((p, q) => p.y - q.y);
  for (const p of spots) block(ctx, p.x, p.y, p.s);
}
