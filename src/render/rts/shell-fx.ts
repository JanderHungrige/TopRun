// A gun's shell on its way to its burst (doc 277): the flash and smoke at the muzzle, a tank's round as a short streak along
// its path, a howitzer's as one that comes down from high above its mark.

export const SHELL_FX = ['muzzle', 'muzzleBig', 'round', 'howitzer'] as const;
export type ShellFx = (typeof SHELL_FX)[number];
export const isShellFx = (k: string): k is ShellFx => SHELL_FX.some((s) => s === k);

/** Seconds; a flight is cut where its burst begins. */
export const SHELL_LIFE: Readonly<Record<ShellFx, number>> = { muzzle: 0.55, muzzleBig: 0.9, round: 0.1, howitzer: 0.24 };

const BARREL = { muzzle: 0.62, muzzleBig: 1.05 } as const; // cells from a gun's middle to its muzzle
const HIGH = 6; // cells above its mark a howitzer's shell comes into sight
const SLANT = 1.1; // cells it still covers sideways on its way down

/** Draws one from a to b (pixels), k its age 0 … 1, s the pixels of a cell. */
export function drawShellFx(ctx: CanvasRenderingContext2D, kind: ShellFx, a: { x: number; y: number }, b: { x: number; y: number }, k: number, s: number): void {
  const far = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const [dx, dy] = [(b.x - a.x) / far, (b.y - a.y) / far];
  switch (kind) {
    case 'muzzle':
    case 'muzzleBig': {
      const r = BARREL[kind] * s;
      return muzzle(ctx, a.x + dx * r, a.y + dy * r, dx, dy, k, s * (kind === 'muzzle' ? 0.32 : 0.6));
    }
    case 'round': {
      const head = Math.min(1, k * 1.15);
      const tail = Math.max(0, head - 0.3);
      return streak(ctx, a.x + (b.x - a.x) * tail, a.y + (b.y - a.y) * tail, a.x + (b.x - a.x) * head, a.y + (b.y - a.y) * head, s * 0.05, '255,214,130');
    }
    case 'howitzer': {
      const up = (1 - k) * HIGH * s;
      const aside = -Math.sign(dx || 1) * (1 - k) * SLANT * s;
      return streak(ctx, b.x + aside * 1.25, b.y - up - s * 1.3, b.x + aside, b.y - up, s * 0.07, '52,44,38');
    }
    default:
      throw new Error(`unhandled: ${kind satisfies never}`);
  }
}

/** A tongue of fire out of the barrel for a moment, then smoke that rolls on and thins. */
function muzzle(ctx: CanvasRenderingContext2D, x: number, y: number, dx: number, dy: number, k: number, r: number): void {
  for (let i = 0; i < 3; i++) {
    const go = r * (0.5 + i * 0.75) * Math.sqrt(k);
    puff(ctx, x + dx * go + Math.sin(i * 2.1) * r * 0.25, y + dy * go - r * 0.5 * k, r * (0.35 + 0.75 * k) * (1 - i * 0.14), `rgba(186,176,162,${0.5 * (1 - k) ** 1.5})`);
  }
  if (k > 0.16) return;
  const long = r * (2.1 - k * 6);
  for (const [w, l, color] of [[0.55, 1, 'rgba(255,150,50,0.85)'], [0.3, 0.7, 'rgba(255,244,205,0.95)']] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - dx * r * 0.2, y - dy * r * 0.2);
    ctx.quadraticCurveTo(x + dx * long * 0.3 - dy * r * w, y + dy * long * 0.3 + dx * r * w, x + dx * long * l, y + dy * long * l);
    ctx.quadraticCurveTo(x + dx * long * 0.3 + dy * r * w, y + dy * long * 0.3 - dx * r * w, x - dx * r * 0.2, y - dy * r * 0.2);
    ctx.fill();
  }
}

function puff(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.8, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** A streak that is nothing at its tail and full at its head. */
function streak(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, w: number, rgb: string): void {
  const far = Math.hypot(x1 - x0, y1 - y0) || 1;
  const [nx, ny] = [(-(y1 - y0) / far) * w, ((x1 - x0) / far) * w];
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, `rgba(${rgb},0)`);
  g.addColorStop(1, `rgba(${rgb},0.95)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1 + nx, y1 + ny);
  ctx.lineTo(x1 - nx, y1 - ny);
  ctx.fill();
}
