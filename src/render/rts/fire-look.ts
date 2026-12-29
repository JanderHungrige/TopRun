// Wave 14's shots (doc 191): the flame team's jet and the mortar team's lobbed shell, and wave 15's rocket salvo
// (doc 197), drawn in code like every shot (doc 127). `k` runs 0 → 1 over the effect's life; `s` is a cell in screen px.

export type FireFx = 'flame' | 'mortar' | 'salvo';

export const FIRE_LIFE: Readonly<Record<FireFx, number>> = { flame: 0.4, mortar: 1.3, salvo: 0.75 };

export const isFireFx = (kind: string): kind is FireFx => kind === 'flame' || kind === 'mortar' || kind === 'salvo';

function blob(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.5, r), 0, Math.PI * 2);
  ctx.fill();
}

/** A jet of fire: tongues from the nozzle that swell, yellow to orange to smoke, and a flicker where it lands. */
function flame(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, k: number, s: number): void {
  const reach = Math.min(1, k * 2.5);
  for (let i = 0; i <= 6; i++) {
    const f = (i / 6) * reach;
    const [x, y] = [ax + (bx - ax) * f, ay + (by - ay) * f - Math.sin(f * Math.PI) * s * 0.12];
    const r = s * (0.05 + 0.16 * f) * (1 + 0.25 * Math.sin(i * 1.7 + k * 30));
    const g = Math.round(220 - 150 * f);
    blob(ctx, x, y, r, `rgba(255,${g},${Math.round(60 - 50 * f)},${0.85 * (1 - k * 0.8)})`);
  }
  if (k > 0.3) blob(ctx, bx, by - s * 0.3 * k, s * (0.15 + 0.35 * k), `rgba(60,52,46,${0.45 * (1 - k)})`);
  blob(ctx, bx, by, s * 0.18 * (1 - k), `rgba(255,240,170,${0.7 * (1 - k)})`);
}

/** A mortar shell: a dark dot on a high, slow arc, then a burst of dirt with a flash. */
function mortar(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, k: number, s: number): void {
  const fly = 0.82;
  if (k < fly) {
    const f = k / fly;
    blob(ctx, ax + (bx - ax) * f, ay + (by - ay) * f - Math.sin(f * Math.PI) * s * 2.6, s * 0.07, 'rgba(40,38,32,0.95)');
    return;
  }
  const g = (k - fly) / (1 - fly);
  blob(ctx, bx, by - s * 0.4 * g, s * (0.25 + 0.6 * g), `rgba(110,92,70,${0.75 * (1 - g)})`);
  if (g < 0.35) blob(ctx, bx, by, s * (0.2 + g), `rgba(255,180,80,${0.9 * (1 - g / 0.35)})`);
}

/** A plane's salvo: four rockets that leave one after another, fan out a little with smoke behind, and burst. */
function salvo(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, k: number, s: number): void {
  for (let i = 0; i < 4; i++) {
    const f = Math.min(1, Math.max(0, (k - i * 0.08) / 0.4));
    if (f <= 0) continue;
    const off = (i - 1.5) * s * 0.18;
    const [tx, ty] = [bx + off, by + Math.abs(off) * 0.3];
    if (f < 1) {
      const [x, y] = [ax + (tx - ax) * f, ay + (ty - ay) * f];
      const [px, py] = [ax + (tx - ax) * Math.max(0, f - 0.25), ay + (ty - ay) * Math.max(0, f - 0.25)];
      ctx.strokeStyle = 'rgba(200,196,184,0.55)';
      ctx.lineWidth = Math.max(1, s * 0.05);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(x, y);
      ctx.stroke();
      blob(ctx, x, y, s * 0.05, 'rgba(255,220,140,0.95)');
      continue;
    }
    const g = Math.min(1, (k - i * 0.08 - 0.4) / 0.35);
    blob(ctx, tx, ty - s * 0.2 * g, s * (0.12 + 0.3 * g), `rgba(90,80,70,${0.6 * (1 - g)})`);
    if (g < 0.4) blob(ctx, tx, ty, s * (0.1 + 0.4 * g), `rgba(255,170,70,${0.9 * (1 - g / 0.4)})`);
  }
}

export function drawFireFx(ctx: CanvasRenderingContext2D, kind: FireFx, ax: number, ay: number, bx: number, by: number,
  k: number, s: number): void {
  switch (kind) {
    case 'flame':
      return flame(ctx, ax, ay, bx, by, k, s);
    case 'mortar':
      return mortar(ctx, ax, ay, bx, by, k, s);
    case 'salvo':
      return salvo(ctx, ax, ay, bx, by, k, s);
    default:
      throw new Error(`unhandled: ${kind satisfies never}`);
  }
}
