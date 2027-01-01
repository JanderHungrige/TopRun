// The Ice Hewers' shots and blows (doc 276), drawn in code like every shot: a block of ice on a high arc that bursts white, a
// flying icicle, a shovel of snow; splinters off a coat of ice and its break; the rings of a horn. `k` runs 0 → 1, `s` is a
// cell in screen px.

export type IceFx = 'iceblock' | 'icicle' | 'snow' | 'chip' | 'shatter' | 'horn';

export const ICE_LIFE: Readonly<Record<IceFx, number>> = { iceblock: 0.9, icicle: 0.16, snow: 0.6, chip: 0.25, shatter: 0.55, horn: 2.4 };

export const isIceFx = (kind: string): kind is IceFx => kind in ICE_LIFE;

const WHITE = '240,248,255';
const BLUE = '150,200,226';
const DEEP = '74,122,152';

function blob(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, a: number): void {
  if (a <= 0) return;
  ctx.fillStyle = `rgba(${rgb},${a.toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.5, r), 0, Math.PI * 2);
  ctx.fill();
}

/** Splinters flung out from a point and falling back. */
function splinters(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, s: number, n: number, wide: number): void {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + x * 0.13;
    const far = s * wide * k * (0.6 + 0.4 * Math.sin(i * 5.1));
    const px = x + Math.cos(a) * far;
    const py = y + Math.sin(a) * far * 0.6 - Math.sin(k * Math.PI) * s * 0.35;
    const size = Math.max(1.5, s * 0.07 * (1 - 0.5 * k));
    ctx.fillStyle = `rgba(${i % 3 === 0 ? WHITE : BLUE},${(0.95 * (1 - k)).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(px + Math.cos(a) * size, py + Math.sin(a) * size);
    ctx.lineTo(px - Math.sin(a) * size * 0.5, py + Math.cos(a) * size * 0.5);
    ctx.lineTo(px - Math.cos(a) * size, py - Math.sin(a) * size);
    ctx.fill();
  }
}

/** A hewn lump's outline and its lit and broken faces, in parts of its size. */
const LUMP: readonly (readonly [string, readonly (readonly [number, number])[]])[] = [
  [DEEP, [[-0.95, 0.15], [-0.6, -0.7], [0.15, -0.95], [0.85, -0.45], [1, 0.35], [0.35, 0.85], [-0.5, 0.75]]],
  [BLUE, [[-0.95, 0.15], [-0.6, -0.7], [0.15, -0.95], [0.3, -0.1], [-0.25, 0.4]]],
  [WHITE, [[-0.6, -0.7], [0.15, -0.95], [0.3, -0.1], [-0.15, -0.35]]],
];

function facets(ctx: CanvasRenderingContext2D, r: number): void {
  for (const [rgb, pts] of LUMP) {
    ctx.fillStyle = `rgba(${rgb},0.95)`;
    ctx.beginPath();
    for (const [x, y] of pts) ctx.lineTo(x * r, y * r);
    ctx.fill();
  }
}

/** A block of ice: tumbling on its arc, then a white burst with splinters and a breath of snow. */
function iceblock(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, k: number, s: number): void {
  const fly = 0.55;
  if (k >= fly) {
    const g = (k - fly) / (1 - fly);
    blob(ctx, bx, by - s * 0.15 * g, s * (0.2 + 0.5 * g), WHITE, 0.6 * (1 - g));
    return splinters(ctx, bx, by, g, s, 9, 0.8);
  }
  const f = k / fly;
  const high = Math.min(3.2, Math.hypot(bx - ax, by - ay) / s * 0.28) * s;
  const [x, y] = [ax + (bx - ax) * f, ay + (by - ay) * f - Math.sin(f * Math.PI) * high];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(f * 7);
  facets(ctx, s * 0.15);
  ctx.restore();
}

/** An icicle: a short pale streak that flies the whole way. */
function icicle(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, k: number, s: number): void {
  const [f0, f1] = [Math.max(0, k * 1.35 - 0.3), Math.min(1, k * 1.35)];
  ctx.strokeStyle = `rgba(${WHITE},0.95)`;
  ctx.lineWidth = Math.max(1.5, s * 0.06);
  ctx.beginPath();
  ctx.moveTo(ax + (bx - ax) * f0, ay + (by - ay) * f0);
  ctx.lineTo(ax + (bx - ax) * f1, ay + (by - ay) * f1);
  ctx.stroke();
}

/** A shovel of snow: a loose cloud that flies, spreads and settles where it lands. */
function snow(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, k: number, s: number): void {
  const f = Math.min(1, k / 0.45);
  for (let i = 0; i < 7; i++) {
    const g = Math.max(0, f - i * 0.05);
    const [x, y] = [ax + (bx - ax) * g, ay + (by - ay) * g - Math.sin(g * Math.PI) * s * 0.7];
    const off = Math.sin(i * 2.7 + ax) * s * 0.14 * (0.4 + f);
    blob(ctx, x + off, y + off * 0.5, s * (0.07 + 0.16 * k), WHITE, 0.55 * (1 - k));
  }
}

/** The horn: three rings running out over the ground. */
function horn(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, s: number): void {
  for (let i = 0; i < 3; i++) {
    const g = k * 1.5 - i * 0.25;
    if (g <= 0 || g >= 1) continue;
    ctx.strokeStyle = `rgba(${WHITE},${(0.7 * (1 - g)).toFixed(3)})`;
    ctx.lineWidth = Math.max(1.5, s * 0.07);
    ctx.beginPath();
    ctx.ellipse(x, y, s * 5 * g, s * 3.2 * g, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawIceFx(ctx: CanvasRenderingContext2D, kind: IceFx, ax: number, ay: number, bx: number, by: number, k: number, s: number): void {
  switch (kind) {
    case 'iceblock':
      return iceblock(ctx, ax, ay, bx, by, k, s);
    case 'icicle':
      return icicle(ctx, ax, ay, bx, by, k, s);
    case 'snow':
      return snow(ctx, ax, ay, bx, by, k, s);
    case 'chip':
      return splinters(ctx, bx, by - s * 0.3, k, s, 4, 0.5);
    case 'shatter':
      blob(ctx, bx, by - s * 0.3, s * (0.25 + 0.4 * k), WHITE, 0.45 * (1 - k));
      return splinters(ctx, bx, by - s * 0.3, k, s, 12, 1);
    case 'horn':
      return horn(ctx, ax, ay, k, s);
    default:
      throw new Error(`unhandled: ${kind satisfies never}`);
  }
}
