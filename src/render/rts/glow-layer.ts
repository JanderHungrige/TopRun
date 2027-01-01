import { LIT } from '../../game/rts/glow';
import type { Match } from '../../game/rts/match';
import { CELL_PX, DEPTH, worldToScreen, type Camera } from '../../game/rts/view';
import { anyone } from '../../game/rts/allies';

// The Stewards' glowing ground (docs 162, 166): a violet sheen over the cells it has reached (a faint first one where
// it is still growing, burnt cells dark), one pixel a cell and stretched so its edges come out soft like the fog's; and
// thin magenta veins running between the lit cells, drawn into a map-sized picture. Both are redrawn once a glow step
// (a second), only where the commander has looked (the fog dims what is not seen now); the veins breathe slowly.

const PX = 16; // picture pixels a cell
const STEP = 20; // ticks: the glow's step

export type CellTone = 'lit' | 'growing' | 'burnt' | null;

/** How a cell shows: burnt, lit, still growing, or bare. */
export function cellTone(glow: number, scorch: number): CellTone {
  if (scorch > 0) return 'burnt';
  return glow >= LIT ? 'lit' : glow > 0 ? 'growing' : null;
}

/** The same small number for the same cell every time: where its vein knot sits and which way its veins run. */
export function cellHash(cx: number, cy: number): number {
  const h = Math.sin(cx * 127.1 + cy * 311.7) * 43758.5453;
  return Math.floor((h - Math.floor(h)) * 1024);
}

/** A lit cell's vein knot, in picture pixels: near the cell's middle, shifted by its hash. */
export function knot(cx: number, cy: number): [number, number] {
  const h = cellHash(cx, cy);
  return [(cx + 0.5 + ((h & 31) / 31 - 0.5) * 0.6) * PX, (cy + 0.5 + (((h >> 5) & 31) / 31 - 0.5) * 0.6) * PX];
}

/** The neighbours a lit cell's veins run to: right, down and on a diagonal, as its hash says (always at least one). */
export function veinsTo(cx: number, cy: number): [number, number][] {
  const h = cellHash(cx, cy);
  const out: [number, number][] = [];
  if (h & 1) out.push([cx + 1, cy]);
  if (h & 2 || out.length === 0) out.push([cx, cy + 1]);
  if (h & 4) out.push([cx + 1, cy + 1]);
  if (h & 8) out.push([cx - 1, cy + 1]);
  return out;
}

/** How much of the sheen lies on the winter's meadows (doc 273): more, and the grass under it looks brown. */
const MEADOW = 0.22;

/** A cell's sheen as an RGBA pixel: violet where lit or growing (a breath of it on a meadow), near black where burnt, clear where bare. */
export function sheen(tone: CellTone, glow: number, meadow = false): [number, number, number, number] {
  const k = meadow ? MEADOW : 1;
  switch (tone) {
    case 'lit':
      return [80, 14, 92, Math.round(64 * k)];
    case 'growing':
      return [80, 14, 92, Math.round((36 * k * glow) / LIT)];
    case 'burnt':
      return [22, 12, 14, 140];
    case null:
      return [0, 0, 0, 0];
    default:
      throw new Error(`unhandled: ${tone satisfies never}`);
  }
}

export class GlowLayer {
  private readonly veins: HTMLCanvasElement;
  private readonly sheen: HTMLCanvasElement;
  private readonly image: ImageData | null;
  private step = -1;

  constructor(private readonly cells: number) {
    this.veins = document.createElement('canvas');
    this.veins.width = this.veins.height = cells * PX;
    this.sheen = document.createElement('canvas');
    this.sheen.width = this.sheen.height = cells;
    this.image = this.sheen.getContext('2d')?.createImageData(cells, cells) ?? null;
  }

  private shows(m: Match, i: number): boolean {
    return !m.fog || Boolean(m.explored[0][i]);
  }

  private lit(m: Match, x: number, y: number): boolean {
    const i = y * this.cells + x;
    return x >= 0 && y >= 0 && x < this.cells && y < this.cells && this.shows(m, i) && (m.glow[i] ?? 0) >= LIT;
  }

  private refresh(m: Match): void {
    const step = Math.floor(m.tick / STEP);
    const g = this.veins.getContext('2d');
    if (!g || !this.image || step === this.step) return;
    this.step = step;
    const path = new Path2D();
    const knots = new Path2D();
    for (let i = 0; i < this.cells * this.cells; i++) {
      const [cx, cy] = [i % this.cells, Math.floor(i / this.cells)];
      const tone = this.shows(m, i) ? cellTone(m.glow[i] ?? 0, m.scorch[i] ?? 0) : null;
      this.image.data.set(sheen(tone, m.glow[i] ?? 0, m.cold !== null), i * 4);
      if (tone !== 'lit') continue;
      const [x0, y0] = knot(cx, cy);
      if (cellHash(cx, cy) % 7 === 0) knots.rect(x0 - 1, y0 - 1, 2, 2);
      for (const [nx, ny] of veinsTo(cx, cy)) {
        if (!this.lit(m, nx, ny)) continue;
        const [x1, y1] = knot(nx, ny);
        const bend = ((cellHash(nx, ny) & 15) / 15 - 0.5) * 0.7;
        path.moveTo(x0, y0);
        path.quadraticCurveTo((x0 + x1) / 2 - (y1 - y0) * bend, (y0 + y1) / 2 + (x1 - x0) * bend, x1, y1);
      }
    }
    this.sheen.getContext('2d')?.putImageData(this.image, 0, 0);
    g.clearRect(0, 0, this.veins.width, this.veins.height);
    for (const [w, a] of [[2.2, 0.08], [0.55, 0.55]] as const) {
      g.strokeStyle = `rgba(255,40,170,${a})`;
      g.lineWidth = w;
      g.stroke(path);
    }
    g.fillStyle = 'rgba(255,170,230,0.85)';
    g.fill(knots);
  }

  draw(ctx: CanvasRenderingContext2D, m: Match, cam: Camera): void {
    if (!anyone(m, 'glows')) return;
    this.refresh(m);
    const s = CELL_PX * cam.zoom;
    const o = worldToScreen(cam, 0, 0);
    const [w, h] = [this.cells * s, this.cells * s * DEPTH];
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.sheen, o.x, o.y, w, h);
    ctx.globalAlpha = 0.7 + 0.3 * Math.sin(m.time * 1.4);
    ctx.drawImage(this.veins, o.x, o.y, w, h);
    ctx.restore();
  }
}
