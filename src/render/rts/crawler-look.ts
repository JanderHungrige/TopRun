import type { Unit } from '../../game/rts/match';
import type { CrawlerLoads } from '../../game/rts/crawler-load';
import { loadPoses } from '../../game/rts/crawler-load';
import { CELL_PX, DEPTH } from '../../game/rts/view';
import type { Sheet } from './sheet';

// What a mining crawler carries (doc 247): the heap or the drums over its empty hopper, splinters flying from the grinder
// into it while it mines, and over the cab into the depot while it unloads.

type Ctx = CanvasRenderingContext2D;
/** Where the grinder, the hopper and the drop-off lie along the crawler (cells ahead of its middle), and how high. */
const DRUM = { ahead: 0.78, up: 0.12 };
const HOPPER = { ahead: -0.21, up: 0.36 };
const DEPOT = { ahead: 1.25, up: 0.3 };
const UP = Math.sqrt(1 - DEPTH * DEPTH);
const BITS = 6;
const ORE = ['#8ff0de', '#4fc9b6', '#2f9d90'] as const;

type Spot = { ahead: number; up: number };

/** Bits flying in an arc from one spot of the crawler to another, `at` its ground point on the screen. */
function flying(ctx: Ctx, at: { x: number; y: number }, s: number, facing: number, from: Spot, to: Spot, time: number, id: number): void {
  const [fx, fy] = [Math.sin(facing), -Math.cos(facing)];
  for (let i = 0; i < BITS; i++) {
    const q = (time * 1.5 + i / BITS + id * 0.37) % 1;
    const wide = Math.sin(i * 2.4 + Math.floor(time * 1.5 + i / BITS + id * 0.37) * 1.7) * 0.13;
    const ahead = from.ahead + (to.ahead - from.ahead) * q;
    const up = from.up + (to.up - from.up) * q + q * (1 - q) * 1.9;
    const x = at.x + (fx * ahead - fy * wide) * s;
    const y = at.y + (fy * ahead + fx * wide) * s * DEPTH - up * s * UP;
    const r = s * (0.026 + 0.014 * (i % 3));
    ctx.fillStyle = ORE[i % 3] ?? ORE[0];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(q * 9 + i);
    ctx.fillRect(-r, -r * 0.55, r * 2, r * 1.1);
    ctx.restore();
  }
}

/** Dust the grinder throws up. */
function dust(ctx: Ctx, at: { x: number; y: number }, s: number, facing: number, time: number, id: number): void {
  const [fx, fy] = [Math.sin(facing), -Math.cos(facing)];
  for (let i = 0; i < 4; i++) {
    const q = (time * 0.9 + i / 4 + id * 0.21) % 1;
    const side = Math.sin(i * 2.1 + id) * 0.22;
    const x = at.x + (fx * (DRUM.ahead + 0.06) - fy * side) * s;
    const y = at.y + (fy * (DRUM.ahead + 0.06) + fx * side) * s * DEPTH - q * 0.42 * s;
    ctx.globalAlpha = 0.34 * (1 - q);
    ctx.fillStyle = '#d9bf94';
    ctx.beginPath();
    ctx.ellipse(x, y, s * (0.07 + q * 0.15), s * (0.05 + q * 0.1), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Draws the load over the crawler's body at its ground point (x, y); `sheet` turns like the body. */
export function drawCrawlerLoad(ctx: Ctx, sheet: Sheet | null, loads: CrawlerLoads, u: Unit, dir: number, x: number, y: number, zoom: number, time: number): void {
  const { load, sinking } = loads.of(u.id);
  const { pose, next, mix } = loadPoses(load);
  const lay = (name: string | null, alpha: number): void => {
    const p = name && sheet ? sheet.manifest.poses?.indexOf(name) ?? -1 : -1;
    if (!sheet || p < 0 || alpha <= 0) return;
    ctx.globalAlpha = alpha;
    sheet.draw(ctx, p * sheet.manifest.dirs + dir, x, y, zoom);
  };
  ctx.save();
  const base = ctx.globalAlpha;
  lay(pose, base);
  lay(next, base * mix);
  ctx.globalAlpha = base;
  const s = CELL_PX * zoom;
  const at = { x, y };
  const mining = u.carry === 0 && u.order.type === 'gather' && u.order.phase === 'mine';
  if (mining && !load.fuel) {
    dust(ctx, at, s, u.hull, time, u.id);
    flying(ctx, at, s, u.hull, DRUM, HOPPER, time, u.id);
  } else if (sinking && !load.fuel) flying(ctx, at, s, u.hull, HOPPER, DEPOT, time, u.id);
  ctx.restore();
}
