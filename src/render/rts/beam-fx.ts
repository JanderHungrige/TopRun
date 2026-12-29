// Wave 17's Steward shots (docs 204, 205, 207): the duelist's blades, the piercer's lance, the binder's winding beam,
// the sail's searing beam and the luminary's chain, drawn in code like every shot (doc 127) in the family's magenta and
// white. `k` runs 0 → 1 over the effect's life; `s` is a cell in screen px.

export type BeamFx = 'blade' | 'lance' | 'bind' | 'sear' | 'chain';

export const BEAM_LIFE: Readonly<Record<BeamFx, number>> = { blade: 0.18, lance: 0.35, bind: 0.4, sear: 0.3, chain: 0.25 };

export const isBeamFx = (kind: string): kind is BeamFx =>
  kind === 'blade' || kind === 'lance' || kind === 'bind' || kind === 'sear' || kind === 'chain';

const MAGENTA = (a: number): string => `rgba(255,63,191,${a})`;
const CORE = (a: number): string => `rgba(255,235,250,${a})`;

function stroke(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, color: string, w: number): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.5, r), 0, Math.PI * 2);
  ctx.fill();
}

/** Two quick crossing arcs of light at the target. */
function blade(ctx: CanvasRenderingContext2D, bx: number, by: number, k: number, s: number): void {
  const r = s * 0.35;
  ctx.lineWidth = Math.max(1.2, s * 0.05);
  for (const [from, sign] of [[-2.4, 1], [-0.7, -1]] as const) {
    ctx.strokeStyle = sign > 0 ? MAGENTA(1 - k) : CORE(1 - k);
    ctx.beginPath();
    ctx.arc(bx, by - s * 0.2, r, from, from + sign * 1.6 * Math.min(1, k * 2.5), sign < 0);
    ctx.stroke();
  }
}

/** A thick white-magenta lance held a moment, then fading from the shooter to the target. */
function lance(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, k: number, s: number): void {
  const f = Math.max(0, (k - 0.5) * 2);
  const [x0, y0] = [ax + (bx - ax) * f, ay + (by - ay) * f];
  stroke(ctx, x0, y0, bx, by, MAGENTA(0.85), Math.max(3, s * 0.14));
  stroke(ctx, x0, y0, bx, by, CORE(0.95), Math.max(1.5, s * 0.05));
  glow(ctx, bx, by, s * (0.18 + 0.2 * k), MAGENTA(0.7 * (1 - k)));
}

/** A wavy beam that winds round its target. */
function bind(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, k: number, s: number): void {
  const [dx, dy] = [bx - ax, by - ay];
  const d = Math.hypot(dx, dy) || 1;
  const [nx, ny] = [-dy / d, dx / d];
  ctx.strokeStyle = MAGENTA(0.9 * (1 - k * 0.6));
  ctx.lineWidth = Math.max(1, s * 0.035);
  ctx.beginPath();
  for (let i = 0; i <= 16; i++) {
    const f = i / 16;
    const w = Math.sin(f * 14 + k * 20) * s * 0.08;
    const [x, y] = [ax + dx * f + nx * w, ay + dy * f + ny * w];
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = CORE(0.7 * (1 - k));
  ctx.beginPath();
  ctx.ellipse(bx, by - s * 0.1, s * 0.3, s * 0.13, 0, k * 6, k * 6 + Math.PI * 1.5);
  ctx.stroke();
}

/** A wide beam down from the sail with a glowing patch where it burns. */
function sear(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, k: number, s: number): void {
  stroke(ctx, ax, ay, bx, by, MAGENTA(0.45 * (1 - k)), Math.max(4, s * 0.3));
  stroke(ctx, ax, ay, bx, by, CORE(0.85 * (1 - k)), Math.max(1.5, s * 0.08));
  ctx.fillStyle = MAGENTA(0.55 * (1 - k));
  ctx.beginPath();
  ctx.ellipse(bx, by, s * 0.6, s * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** A jagged bolt from one target to the next. */
function chain(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, k: number, s: number): void {
  const [dx, dy] = [bx - ax, by - ay];
  const d = Math.hypot(dx, dy) || 1;
  const [nx, ny] = [-dy / d, dx / d];
  for (const [color, w] of [[MAGENTA(0.9 * (1 - k)), Math.max(2, s * 0.07)], [CORE(1 - k), Math.max(1, s * 0.025)]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    for (let i = 1; i < 6; i++) {
      const j = (((i * 7919) % 13) / 13 - 0.5) * s * 0.35;
      ctx.lineTo(ax + (dx * i) / 6 + nx * j, ay + (dy * i) / 6 + ny * j);
    }
    ctx.lineTo(bx, by);
    ctx.stroke();
  }
  glow(ctx, bx, by, s * 0.16, CORE(0.8 * (1 - k)));
}

export function drawBeamFx(ctx: CanvasRenderingContext2D, kind: BeamFx, ax: number, ay: number, bx: number, by: number,
  k: number, s: number): void {
  switch (kind) {
    case 'blade':
      return blade(ctx, bx, by, k, s);
    case 'lance':
      return lance(ctx, ax, ay, bx, by, k, s);
    case 'bind':
      return bind(ctx, ax, ay, bx, by, k, s);
    case 'sear':
      return sear(ctx, ax, ay, bx, by, k, s);
    case 'chain':
      return chain(ctx, ax, ay, bx, by, k, s);
    default:
      throw new Error(`unhandled: ${kind satisfies never}`);
  }
}
