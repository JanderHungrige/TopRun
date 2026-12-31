// Soft round puffs for smoke and dust (docs 252, 260): painted once a colour, then stamped, so a cloud costs a few pictures.

const SIZE = 96;
const made = new Map<string, HTMLCanvasElement | null>();

/** A puff's soft lumps: offsets and radii in its own size. */
const LUMPS: readonly (readonly [number, number, number])[] = [[0, 0, 0.36], [-0.2, 0.06, 0.24], [0.2, 0.03, 0.26], [-0.06, -0.17, 0.25], [0.12, -0.13, 0.2], [0.02, 0.17, 0.22]];

function paint(rgb: string): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  const g = c.getContext('2d');
  if (!g) return null;
  for (const [x, y, r] of LUMPS) {
    const [cx, cy, rr] = [SIZE * (0.5 + x), SIZE * (0.5 + y), SIZE * r];
    const f = g.createRadialGradient(cx, cy, 0, cx, cy, rr);
    f.addColorStop(0, `rgba(${rgb},0.55)`);
    f.addColorStop(0.55, `rgba(${rgb},0.3)`);
    f.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = f;
    g.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
  }
  return c;
}

/** A puff of a colour ('r,g,b') round (x, y), `w` wide and `h` high on the screen. */
export function puff(ctx: CanvasRenderingContext2D, rgb: string, x: number, y: number, w: number, h: number, alpha: number): void {
  if (alpha <= 0.004) return;
  if (!made.has(rgb)) made.set(rgb, paint(rgb));
  const c = made.get(rgb);
  if (!c) return;
  ctx.globalAlpha = Math.min(1, alpha);
  ctx.drawImage(c, x - w / 2, y - h / 2, w, h);
  ctx.globalAlpha = 1;
}
