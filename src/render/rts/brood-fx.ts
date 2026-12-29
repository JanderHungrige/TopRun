// Wave 18's Swarm shots (docs 209, 210, 212): the burster's acid blast, the bone spines of quills, delvers and thorns,
// the spinner's web, the borer's acid stream and the drifter's falling drops, drawn in code like every shot (doc 127)
// in the Swarm's acid green-yellow and bone. `k` runs 0 → 1 over the effect's life; `s` is a cell in screen px.

export type BroodFx = 'burst' | 'spine' | 'web' | 'bore' | 'drip';

export const BROOD_LIFE: Readonly<Record<BroodFx, number>> = { burst: 0.5, spine: 0.15, web: 0.4, bore: 0.3, drip: 0.45 };

export const isBroodFx = (kind: string): kind is BroodFx =>
  kind === 'burst' || kind === 'spine' || kind === 'web' || kind === 'bore' || kind === 'drip';

const ACID = (a: number): string => `rgba(200,224,74,${a})`;
const BONE = (a: number): string => `rgba(232,220,190,${a})`;
const SILK = (a: number): string => `rgba(240,236,226,${a})`;

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.5, r), 0, Math.PI * 2);
  ctx.fill();
}

/** A green blast ring with drops flung out, where the burster bursts. */
function burst(ctx: CanvasRenderingContext2D, bx: number, by: number, k: number, s: number): void {
  const fade = 1 - k;
  ctx.strokeStyle = ACID(0.8 * fade);
  ctx.lineWidth = Math.max(1.5, s * 0.08 * fade);
  ctx.beginPath();
  ctx.ellipse(bx, by, s * (0.2 + 0.9 * k), s * (0.12 + 0.55 * k), 0, 0, Math.PI * 2);
  ctx.stroke();
  dot(ctx, bx, by - s * 0.1, s * 0.35 * fade, ACID(0.5 * fade));
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785 + 0.3;
    const r = s * 0.9 * k;
    dot(ctx, bx + Math.cos(a) * r, by - s * 0.15 + Math.sin(a) * r * 0.6 - s * 0.4 * k * (1 - k), s * 0.05, ACID(fade));
  }
}

/** A short bone streak flying from the shooter to the target. */
function spine(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, k: number, s: number): void {
  const [dx, dy] = [bx - ax, by - ay];
  const [hx, hy] = [ax + dx * k, ay + dy * k];
  const tail = Math.min(1, s * 0.5 / (Math.hypot(dx, dy) || 1));
  ctx.strokeStyle = BONE(0.95);
  ctx.lineWidth = Math.max(1, s * 0.03);
  ctx.beginPath();
  ctx.moveTo(hx - dx * tail, hy - dy * tail);
  ctx.lineTo(hx, hy);
  ctx.stroke();
}

/** Three sagging strands from the spinner to its target and a white knot over the target. */
function web(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, k: number, s: number): void {
  const reach = Math.min(1, k * 3);
  const [ex, ey] = [ax + (bx - ax) * reach, ay + (by - ay) * reach];
  ctx.lineWidth = Math.max(0.8, s * 0.02);
  for (let i = -1; i <= 1; i++) {
    ctx.strokeStyle = SILK(0.8 * (1 - k * 0.7));
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo((ax + ex) / 2 + i * s * 0.12, (ay + ey) / 2 + s * 0.2, ex, ey);
    ctx.stroke();
  }
  if (reach >= 1) dot(ctx, bx, by - s * 0.2, s * 0.22, SILK(0.45 * (1 - k)));
}

/** A thick acid stream held a moment, with drops eating into the target. */
function bore(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, k: number, s: number): void {
  const f = Math.max(0, (k - 0.5) * 2);
  ctx.strokeStyle = ACID(0.85);
  ctx.lineWidth = Math.max(2.5, s * 0.1);
  ctx.beginPath();
  ctx.moveTo(ax + (bx - ax) * f, ay + (by - ay) * f);
  ctx.lineTo(bx, by);
  ctx.stroke();
  for (let i = 0; i < 4; i++) dot(ctx, bx + (i - 1.5) * s * 0.1, by + s * 0.15 * k * (1 + i % 2), s * 0.05, ACID(1 - k));
}

/** Drops falling from the drifter down to the ground, a splash where they land. */
function drip(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, k: number, s: number): void {
  for (let i = 0; i < 5; i++) {
    const t = Math.min(1, k * 1.6 - i * 0.12);
    if (t <= 0) continue;
    const x = ax + (bx - ax) * t + (i - 2) * s * 0.12;
    const y = ay + (by - ay) * t * t;
    dot(ctx, x, y, s * 0.06, ACID(0.95));
    if (t >= 1) dot(ctx, x, by, s * 0.2 * (1 - k), ACID(0.4));
  }
}

/** One of the Swarm's wave 18 shots from (ax, ay) to (bx, by), `k` of the way through its life. */
export function drawBroodFx(ctx: CanvasRenderingContext2D, kind: BroodFx, ax: number, ay: number, bx: number, by: number,
  k: number, s: number): void {
  ctx.save();
  switch (kind) {
    case 'burst':
      burst(ctx, bx, by, k, s);
      break;
    case 'spine':
      spine(ctx, ax, ay, bx, by, k, s);
      break;
    case 'web':
      web(ctx, ax, ay, bx, by, k, s);
      break;
    case 'bore':
      bore(ctx, ax, ay, bx, by, k, s);
      break;
    case 'drip':
      drip(ctx, ax, ay, bx, by, k, s);
      break;
    default:
      throw new Error(`unhandled: ${kind satisfies never}`);
  }
  ctx.restore();
}
