// Wave 16's Warpack shots (docs 200, 202): the scrap slug, the harpoon on its chain, the blimp's falling barrel and
// the hurler's burning chunk, drawn in code like every shot (doc 127). `k` runs 0 → 1 over the effect's life; `s` is a
// cell in screen px.

export type PackFx = 'slug' | 'harpoon' | 'bomb' | 'hurl';

export const PACK_LIFE: Readonly<Record<PackFx, number>> = { slug: 0.12, harpoon: 0.45, bomb: 1.0, hurl: 1.5 };

export const isPackFx = (kind: string): kind is PackFx =>
  kind === 'slug' || kind === 'harpoon' || kind === 'bomb' || kind === 'hurl';

function blob(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.5, r), 0, Math.PI * 2);
  ctx.fill();
}

function stroke(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, color: string, w: number): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

/** A burst of fire and dirt where something heavy lands. */
function burst(ctx: CanvasRenderingContext2D, x: number, y: number, g: number, s: number, size: number): void {
  blob(ctx, x, y - s * 0.5 * g * size, s * (0.3 + 0.9 * g) * size, `rgba(80,66,54,${0.7 * (1 - g)})`);
  if (g < 0.4) blob(ctx, x, y, s * (0.25 + 1.1 * g) * size, `rgba(255,160,60,${0.9 * (1 - g / 0.4)})`);
}

/** A scrap slug: a short, thick orange tracer that flies the whole way. */
function slug(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, k: number, s: number): void {
  const [f0, f1] = [Math.max(0, k * 1.4 - 0.4), Math.min(1, k * 1.4)];
  stroke(ctx, ax + (bx - ax) * f0, ay + (by - ay) * f0, ax + (bx - ax) * f1, ay + (by - ay) * f1, 'rgba(255,150,60,0.95)', Math.max(1.5, s * 0.06));
}

/** A harpoon: a dark barb that flies out on a thin chain, which stays a moment after it struck. */
function harpoon(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, k: number, s: number): void {
  const f = Math.min(1, k * 3);
  const [x, y] = [ax + (bx - ax) * f, ay + (by - ay) * f];
  const fade = k < 0.35 ? 1 : 1 - (k - 0.35) / 0.65;
  ctx.setLineDash([Math.max(1, s * 0.05), Math.max(1, s * 0.04)]);
  stroke(ctx, ax, ay, x, y, `rgba(60,56,50,${0.85 * fade})`, Math.max(1, s * 0.03));
  ctx.setLineDash([]);
  blob(ctx, x, y, s * 0.06, `rgba(40,36,32,${fade})`);
  if (f >= 1 && k < 0.5) blob(ctx, bx, by, s * 0.12 * (1 + k), `rgba(255,220,180,${0.8 * (1 - k * 2)})`);
}

/** A barrel bomb: it falls from the gondola, tumbling, and bursts. */
function bomb(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, k: number, s: number): void {
  const fall = 0.45;
  if (k < fall) {
    const f = (k / fall) ** 2;
    const [x, y] = [ax + (bx - ax) * f, ay + (by - ay) * f];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(k * 9);
    ctx.fillStyle = 'rgba(70,50,36,0.95)';
    ctx.fillRect(-s * 0.07, -s * 0.1, s * 0.14, s * 0.2);
    ctx.restore();
    return;
  }
  burst(ctx, bx, by, (k - fall) / (1 - fall), s, 1.2);
}

/** A hurled chunk: a burning lump on a high, slow arc with sparks behind, then a burst. */
function hurl(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, k: number, s: number): void {
  const fly = 0.75;
  if (k >= fly) return burst(ctx, bx, by, (k - fly) / (1 - fly), s, 1.1);
  const at = (f: number): [number, number] => [ax + (bx - ax) * f, ay + (by - ay) * f - Math.sin(f * Math.PI) * s * 3.2];
  const f = k / fly;
  for (let i = 1; i <= 3; i++) {
    const [x, y] = at(Math.max(0, f - i * 0.04));
    blob(ctx, x, y, s * 0.05, `rgba(255,170,70,${0.5 - i * 0.12})`);
  }
  const [x, y] = at(f);
  blob(ctx, x, y, s * 0.11, 'rgba(60,46,36,0.95)');
  blob(ctx, x, y, s * 0.06, 'rgba(255,140,40,0.9)');
}

export function drawPackFx(ctx: CanvasRenderingContext2D, kind: PackFx, ax: number, ay: number, bx: number, by: number,
  k: number, s: number): void {
  switch (kind) {
    case 'slug':
      return slug(ctx, ax, ay, bx, by, k, s);
    case 'harpoon':
      return harpoon(ctx, ax, ay, bx, by, k, s);
    case 'bomb':
      return bomb(ctx, ax, ay, bx, by, k, s);
    case 'hurl':
      return hurl(ctx, ax, ay, bx, by, k, s);
    default:
      throw new Error(`unhandled: ${kind satisfies never}`);
  }
}
