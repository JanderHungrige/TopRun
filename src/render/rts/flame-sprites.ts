// Painted flames (docs 145, 223, 260): three kinds of fire, each a strip of frames that loops, painted pixel by pixel from
// noise that climbs through the shape of its tongues. Painted once, at the first fire, then only stamped.

type Ctx = CanvasRenderingContext2D;

const [W, H] = [52, 84];
export const FLAME_FRAMES = 14;
/** Frames a second. */
const PACE = 13;
/** How far up its round foot reaches: there it thins out, so no flame stands on a straight line. */
const FOOT = 0.13;

/** The tongues of each kind: middle, half width and height, in the picture's own size (−1 … 1 across, 0 … 1 up). */
const KINDS: readonly (readonly (readonly [number, number, number])[])[] = [
  [[0, 0.62, 1], [-0.42, 0.3, 0.42]],
  [[-0.32, 0.42, 0.74], [0.24, 0.46, 1]],
  [[-0.5, 0.3, 0.56], [0, 0.42, 0.98], [0.46, 0.32, 0.7]],
];
export const FLAME_KINDS = KINDS.length;

/** Heat → colour: dark red at the rim, orange, yellow, nearly white at the root. */
const RAMP: readonly (readonly [number, number, number, number])[] = [
  [0.1, 112, 22, 6], [0.38, 222, 70, 14], [0.62, 255, 148, 36], [0.84, 255, 214, 104], [1.05, 255, 246, 204],
];

const frac = (v: number): number => v - Math.floor(v);
const lattice = (x: number, y: number, seed: number): number => frac(Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453);

/** Smooth noise that repeats every `period` upwards, so a strip of frames can loop. */
function noise(x: number, y: number, period: number, seed: number): number {
  const [ix, iy] = [Math.floor(x), Math.floor(y)];
  const [fx, fy] = [x - ix, y - iy].map((t) => t * t * (3 - 2 * t)) as [number, number];
  const [low, high] = [iy, iy + 1].map((k) => ((k % period) + period) % period) as [number, number];
  const a = lattice(ix, low, seed) * (1 - fx) + lattice(ix + 1, low, seed) * fx;
  const b = lattice(ix, high, seed) * (1 - fx) + lattice(ix + 1, high, seed) * fx;
  return a * (1 - fy) + b * fy;
}

/** How hot a spot of a flame is, 0 … about 1.2: `u` −1 … 1 across, `v` 0 … 1 up, `t` 0 … 1 through the loop. */
export function heatAt(kind: number, u: number, v: number, t: number): number {
  const seed = kind * 17 + 3;
  const swayed = u + (noise(0.5, v * 2 - t * 2, 2, seed + 5) - 0.5) * 1.2 * v;
  let body = 0;
  for (const [c, half, high] of KINDS[kind % FLAME_KINDS] ?? []) {
    const q = v / high;
    if (q >= 1) continue;
    const foot = Math.min(1, v / FOOT);
    const wide = half * (1 - q) ** 0.62 * Math.sqrt(foot * (2 - foot)) + 0.001;
    const inside = 1 - Math.abs(swayed - c) / wide;
    if (inside > 0) body = Math.max(body, inside ** 0.75 * (1.08 - q * 0.62) * (0.5 + 0.5 * foot));
  }
  if (body <= 0) return 0;
  const lick = noise(u * 2.6 + 9, v * 3 - t * 4, 4, seed) * 0.62 + noise(u * 5.4 + 9, v * 6 - t * 8, 8, seed + 1) * 0.38;
  return Math.max(0, body + (lick - 0.56) * (0.6 + 1.1 * v));
}

function colourOf(heat: number): [number, number, number, number] {
  const last = RAMP[RAMP.length - 1] ?? [1, 255, 255, 255];
  let [from, to] = [RAMP[0] ?? last, last];
  for (let i = 1; i < RAMP.length; i++) {
    const [a, b] = [RAMP[i - 1] ?? last, RAMP[i] ?? last];
    if (heat >= a[0] && heat < b[0]) [from, to] = [a, b];
  }
  const k = heat >= last[0] ? 1 : Math.min(1, Math.max(0, (heat - from[0]) / (to[0] - from[0] || 1)));
  const alpha = Math.min(1, Math.max(0, (heat - 0.1) / 0.3));
  return [from[1] + (to[1] - from[1]) * k, from[2] + (to[2] - from[2]) * k, from[3] + (to[3] - from[3]) * k, alpha * 245];
}

const strips = new Map<number, HTMLCanvasElement | null>();

function paint(kind: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  [c.width, c.height] = [W * FLAME_FRAMES, H];
  const g = c.getContext('2d');
  if (!g) return null;
  const img = g.createImageData(c.width, H);
  for (let f = 0; f < FLAME_FRAMES; f++) {
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const heat = heatAt(kind, (x + 0.5) / W * 2 - 1, 1 - (y + 0.5) / H, f / FLAME_FRAMES);
        if (heat > 0.1) img.data.set(colourOf(heat), (y * c.width + f * W + x) * 4);
      }
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

/** A flame standing at (x, y), `w` wide and `h` high on the screen, its top blown `lean` of its height to the right. */
export function drawFlame(ctx: Ctx, kind: number, x: number, y: number, w: number, h: number, lean: number, time: number, shift: number): void {
  if (!strips.has(kind)) strips.set(kind, paint(kind));
  const strip = strips.get(kind);
  if (!strip) return;
  const f = Math.floor(frac(time * PACE / FLAME_FRAMES + shift) * FLAME_FRAMES);
  ctx.save();
  ctx.translate(x, y);
  ctx.transform(1, 0, -lean, 1, 0, 0);
  ctx.drawImage(strip, f * W, 0, W, H, -w / 2, -h, w, h);
  ctx.restore();
}
