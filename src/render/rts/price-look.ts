import type { PricePart, Purse } from '../../game/rts/panel-tiles';
import { COLORS, measure, text } from '../text';

// Prices with the signs and colours of the top bar (doc 246): a crystal, a drop, a head, a bolt.

export const FUEL_COLOR = '#b9e35a';
export const PURSE_COLOR: Readonly<Record<Purse, string>> = {
  minerals: COLORS.cyan, fuel: FUEL_COLOR, supply: COLORS.gold, power: COLORS.amber,
};

type Ctx = CanvasRenderingContext2D;

function crystal(ctx: Ctx, s: number): void {
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.lineTo(s * 0.62, -s * 0.3);
  ctx.lineTo(s * 0.36, s);
  ctx.lineTo(-s * 0.36, s);
  ctx.lineTo(-s * 0.62, -s * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.lineTo(-s * 0.62, -s * 0.3);
  ctx.lineTo(-s * 0.08, -s * 0.1);
  ctx.closePath();
  ctx.fill();
}

function drop(ctx: Ctx, s: number): void {
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.bezierCurveTo(s * 0.35, -s * 0.35, s * 0.72, 0, s * 0.72, s * 0.32);
  ctx.arc(0, s * 0.32, s * 0.72, 0, Math.PI);
  ctx.bezierCurveTo(-s * 0.72, 0, -s * 0.35, -s * 0.35, 0, -s);
  ctx.fill();
}

function head(ctx: Ctx, s: number): void {
  ctx.beginPath();
  ctx.arc(0, -s * 0.42, s * 0.46, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, s, s * 0.82, s * 0.86, 0, Math.PI, Math.PI * 2);
  ctx.fill();
}

function bolt(ctx: Ctx, s: number): void {
  ctx.beginPath();
  const pts = [[0.25, -1], [-0.6, 0.15], [-0.05, 0.15], [-0.25, 1], [0.6, -0.2], [0.05, -0.2]] as const;
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * s, y * s) : ctx.moveTo(x * s, y * s)));
  ctx.closePath();
  ctx.fill();
}

const SIGN: Readonly<Record<Purse, (ctx: Ctx, s: number) => void>> = { minerals: crystal, fuel: drop, supply: head, power: bolt };

/** A purse's sign round (x, y), `s` = half its height. */
export function drawPurse(ctx: Ctx, purse: Purse, x: number, y: number, s: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = PURSE_COLOR[purse];
  SIGN[purse](ctx, s);
  ctx.restore();
}

/** What a building gives is shown with a plus. */
const amount = (p: PricePart): string => (p.n < 0 ? `+${-p.n}` : String(p.n));
const SHORT = 'rgba(190,34,34,0.72)';

interface Laid { p: PricePart; s: string; w: number }

function lay(ctx: Ctx, parts: readonly PricePart[], size: number): { items: Laid[]; width: number } {
  const items = parts.map((p) => ({ p, s: amount(p), w: size * 0.95 + measure(ctx, amount(p), size, true) }));
  return { items, width: items.reduce((sum, i) => sum + i.w, 0) + Math.max(0, items.length - 1) * size * 0.55 };
}

/** A price on the baseline `y`, as large as `size` and no wider than `maxW`; `at` is where `x` lies in it. */
export function drawPrice(ctx: Ctx, parts: readonly PricePart[], x: number, y: number, size: number, maxW: number, at: 'center' | 'right' = 'center'): void {
  const wide = lay(ctx, parts, size).width;
  const fit = Math.min(size, (size * maxW) / Math.max(1, wide));
  const { items, width } = lay(ctx, parts, fit);
  let cx = at === 'center' ? x - width / 2 : x - width;
  for (const i of items) {
    if (i.p.short) {
      ctx.fillStyle = SHORT;
      ctx.beginPath();
      ctx.roundRect(cx - 2, y - fit * 0.92, i.w + 4, fit * 1.2, 3);
      ctx.fill();
    }
    drawPurse(ctx, i.p.purse, cx + fit * 0.36, y - fit * 0.34, fit * 0.44);
    text(ctx, i.s, cx + fit * 0.95, y, { size: fit, display: true, color: i.p.short ? '#ffd9d0' : PURSE_COLOR[i.p.purse] });
    cx += i.w + fit * 0.55;
  }
}
