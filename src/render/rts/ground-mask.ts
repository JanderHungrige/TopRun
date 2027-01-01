import { CELL_PX, DEPTH, screenToWorld, worldToScreen, type Camera } from '../../game/rts/view';
import type { Sheet } from './sheet';

// A second ground laid over the first through a mask (docs 268, 273): wet earth, young grass or ice in the winter's snow. A mask
// has a few pixels a cell, soft between the cells and frayed at its edge; the ground goes through it on a canvas of its own.

const PX = 4; // mask pixels a cell
const SOFT = 0.32;

const canvas = (w: number, h: number): HTMLCanvasElement => {
  const c = document.createElement('canvas');
  [c.width, c.height] = [w, h];
  return c;
};
const frac = (v: number): number => v - Math.floor(v);
const grain = (x: number, y: number): number => frac(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453);
/** A soft noise from numbers a cell of its own grid apart. */
function soft(x: number, y: number): number {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [(x - i) ** 2 * (3 - 2 * (x - i)), (y - j) ** 2 * (3 - 2 * (y - j))];
  return (grain(i, j) * (1 - u) + grain(i + 1, j) * u) * (1 - v) + (grain(i, j + 1) * (1 - u) + grain(i + 1, j + 1) * u) * v;
}
/** A fixed noise, 0 … 1, that frays the edge: patches of three cells, of one, and a little grain. */
export const frayed = (x: number, y: number): number => 0.5 * soft(x / 2.6, y / 2.6) + 0.34 * soft(x / 0.9 + 7, y / 0.9) + 0.16 * grain(x, y);

/** One kind of ground: how much of it each cell shows, and its mask as a picture. */
export class Patchwork {
  readonly mask: HTMLCanvasElement;
  private readonly share: Float32Array;
  private readonly image: ImageData | null;
  private readonly fray: Float32Array;
  /** The cells it covers, from and to; null while it is nowhere. */
  box: { x0: number; y0: number; x1: number; y1: number } | null = null;

  constructor(private readonly n: number) {
    this.mask = canvas(n * PX, n * PX);
    this.share = new Float32Array(n * n);
    this.image = this.mask.getContext('2d')?.createImageData(n * PX, n * PX) ?? null;
    this.fray = Float32Array.from({ length: (n * PX) ** 2 }, (_, i) => frayed((i % (n * PX)) / PX, Math.floor(i / (n * PX)) / PX));
  }

  /** Every cell's share anew: `next` of the cell and what it was. Paints only when something has changed. */
  step(next: (i: number, was: number) => number): void {
    let changed = false;
    let [x0, y0, x1, y1] = [this.n, this.n, -1, -1];
    for (let i = 0; i < this.share.length; i++) {
      const was = this.share[i] ?? 0;
      const now = next(i, was);
      if (now !== was) [this.share[i], changed] = [now, true];
      if (now <= 0) continue;
      const [x, y] = [i % this.n, Math.floor(i / this.n)];
      [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
    }
    this.box = x1 < 0 ? null : { x0: x0 - 1, y0: y0 - 1, x1: x1 + 2, y1: y1 + 2 };
    if (changed) this.paint();
  }

  /** The share at a mask pixel, between the four cells round it. */
  private at(px: number, py: number): number {
    const n = this.n;
    const [fx, fy] = [Math.max(0, (px + 0.5) / PX - 0.5), Math.max(0, (py + 0.5) / PX - 0.5)];
    const [x, y] = [Math.min(n - 1, Math.floor(fx)), Math.min(n - 1, Math.floor(fy))];
    const [x1, y1, u, v] = [Math.min(n - 1, x + 1), Math.min(n - 1, y + 1), fx - x, fy - y];
    const s = this.share;
    return ((s[y * n + x] ?? 0) * (1 - u) + (s[y * n + x1] ?? 0) * u) * (1 - v) + ((s[y1 * n + x] ?? 0) * (1 - u) + (s[y1 * n + x1] ?? 0) * u) * v;
  }

  private paint(): void {
    if (!this.image) return;
    const [w, d] = [this.n * PX, this.image.data];
    for (let i = 0; i < w * w; i++) {
      const k = this.at(i % w, Math.floor(i / w));
      d[i * 4 + 3] = k <= 0 ? 0 : Math.round(255 * Math.max(0, Math.min(1, (k * 1.42 - (this.fray[i] ?? 0)) / SOFT)));
    }
    this.mask.getContext('2d')?.putImageData(this.image, 0, 0);
  }
}

/** Lays grounds through their masks over what has been drawn. */
export class MaskedGround {
  private readonly buffer: HTMLCanvasElement | null;

  constructor(private readonly w: number, private readonly h: number) {
    this.buffer = typeof document === 'undefined' ? null : canvas(w, h);
  }

  lay(ctx: CanvasRenderingContext2D, p: Patchwork, sheet: Sheet | null, fill: string, cam: Camera): void {
    const g = p.box && shows(p.box, cam) ? this.buffer?.getContext('2d') : null;
    if (!g || !this.buffer) return;
    g.setTransform(this.w / 1280, 0, 0, this.h / 720, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = fill;
    g.fillRect(0, 0, 1280, 720);
    if (sheet) tiled(g, sheet, cam);
    g.globalCompositeOperation = 'destination-in';
    g.imageSmoothingEnabled = true;
    const [o, size] = [worldToScreen(cam, 0, 0), (p.mask.width / PX) * CELL_PX * cam.zoom];
    g.drawImage(p.mask, o.x, o.y, size, size * DEPTH);
    ctx.drawImage(this.buffer, 0, 0, 1280, 720);
  }
}

function shows(b: { x0: number; y0: number; x1: number; y1: number }, cam: Camera): boolean {
  const [a, z] = [worldToScreen(cam, b.x0, b.y0), worldToScreen(cam, b.x1, b.y1)];
  return a.x < 1280 && a.y < 720 && z.x > 0 && z.y > 0;
}

/** A ground sheet laid tile by tile over the screen. */
export function tiled(ctx: CanvasRenderingContext2D, g: Sheet, cam: Camera): void {
  const [ax, ay] = g.manifest.anchorCell ?? [0, 32];
  const n = g.manifest.cells ?? 32;
  const [from, to] = [screenToWorld(cam, 0, 0), screenToWorld(cam, 1280, 720)];
  for (let oy = Math.floor(from.y / n) * n; oy < to.y; oy += n) {
    for (let ox = Math.floor(from.x / n) * n; ox < to.x; ox += n) {
      g.drawTile(ctx, 0, worldToScreen(cam, ox + ax, oy + ay), worldToScreen(cam, ox + n, oy + n), cam.zoom);
    }
  }
}
