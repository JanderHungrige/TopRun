import type { Print } from '../../game/rts/tracks';
import { CELL_PX, DEPTH, worldToScreen, type Camera } from '../../game/rts/view';

// The ground-marks layer (docs 122, 132): tread prints, shell craters and the scorch a fallen building leaves. It lies
// on the ground, foreshortened like it, in tiles of TILE × TILE cells that exist only where something left a mark.
// Marks build up where many units pass and fade away; craters and scorch are pressed in darker, so they last longer. A
// tile nobody touched for FREE_AFTER seconds is freed.

const TILE = 8; // cells a tile
const PX = 64; // layer px a cell, east–west
const TILE_W = TILE * PX;
const TILE_H = Math.ceil(TILE * PX * DEPTH);
const ROW_PX = TILE_H / TILE; // layer px a cell, north–south
const FADE_EVERY = 4; // seconds
const FADE = 0.06; // share of a mark's strength lost each time
const FREE_AFTER = 300; // seconds
const PRINT = 0.17; // cells: a print's width and length (the track is 0.17 wide; prints overlap a little)
const CRATER = 0.42; // cells: a shell crater's radius
const SCORCH = 0.8; // of a fallen building's footprint: the scorch mark's radius

interface Tile {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  last: number;
}

/** One tread print: a dark, slightly sunken patch with the track's cleats across it and a faint bright rim. */
function treadStamp(): HTMLCanvasElement {
  const s = Math.round(PRINT * PX);
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const g = c.getContext('2d');
  if (!g) return c;
  g.fillStyle = 'rgba(62,40,22,0.13)';
  g.fillRect(0, 0, s, s);
  g.fillStyle = 'rgba(48,30,16,0.16)';
  for (let y = 1; y < s; y += 4) g.fillRect(1, y, s - 2, 2);
  g.fillStyle = 'rgba(255,236,200,0.07)';
  g.fillRect(0, 0, 1, s);
  return c;
}

function round(r: number, paint: (g: CanvasRenderingContext2D, s: number) => void): HTMLCanvasElement {
  const s = Math.ceil(r * 2 * PX);
  const c = document.createElement('canvas');
  [c.width, c.height] = [s, s];
  const g = c.getContext('2d');
  if (g) paint(g, s);
  return c;
}

/** A shell crater: a dark bowl with a lighter thrown-up rim. */
const craterStamp = (): HTMLCanvasElement => round(CRATER, (g, s) => {
  const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grad.addColorStop(0, 'rgba(30,18,10,0.7)');
  grad.addColorStop(0.55, 'rgba(52,34,20,0.5)');
  grad.addColorStop(0.78, 'rgba(210,180,130,0.22)');
  grad.addColorStop(1, 'rgba(210,180,130,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, s, s);
});

/** Scorched ground: soot, darkest in the middle, ragged at the edge. */
const scorchStamp = (): HTMLCanvasElement => round(1, (g, s) => {
  const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  grad.addColorStop(0, 'rgba(12,8,6,0.75)');
  grad.addColorStop(0.6, 'rgba(25,16,10,0.45)');
  grad.addColorStop(1, 'rgba(25,16,10,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, s, s);
  g.fillStyle = 'rgba(10,6,4,0.35)';
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    g.beginPath();
    g.arc(s / 2 + Math.cos(a) * s * 0.3, s / 2 + Math.sin(a) * s * 0.3, s * (0.06 + (i % 3) * 0.03), 0, Math.PI * 2);
    g.fill();
  }
});

export class GroundMarks {
  private readonly tiles = new Map<number, Tile>();
  private readonly stamp = treadStamp();
  private readonly crater = craterStamp();
  private readonly scorch = scorchStamp();
  private clock = 0;
  private fadeClock = 0;
  private readonly across: number;

  constructor(cells: number) {
    this.across = Math.ceil(cells / TILE);
  }

  get tileCount(): number {
    return this.tiles.size;
  }

  private tile(tx: number, ty: number): Tile | null {
    if (tx < 0 || ty < 0 || tx >= this.across || ty >= this.across) return null;
    const key = ty * this.across + tx;
    const have = this.tiles.get(key);
    if (have) return have;
    const canvas = document.createElement('canvas');
    canvas.width = TILE_W;
    canvas.height = TILE_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const made = { canvas, ctx, last: this.clock };
    this.tiles.set(key, made);
    return made;
  }

  /** Presses tread prints into the layer (into every tile a print overlaps). */
  addPrints(prints: readonly Print[]): void {
    const r = PRINT * 0.75;
    for (const p of prints) {
      for (let ty = Math.floor((p.y - r) / TILE); ty <= Math.floor((p.y + r) / TILE); ty++) {
        for (let tx = Math.floor((p.x - r) / TILE); tx <= Math.floor((p.x + r) / TILE); tx++) {
          const t = this.tile(tx, ty);
          if (!t) continue;
          t.last = this.clock;
          t.ctx.setTransform(1, 0, 0, ROW_PX / PX, (p.x - tx * TILE) * PX, (p.y - ty * TILE) * ROW_PX);
          t.ctx.rotate(p.angle);
          t.ctx.drawImage(this.stamp, -this.stamp.width / 2, -this.stamp.height / 2);
        }
      }
    }
  }

  /** Presses a round mark of radius `r` cells centred on (x, y), turned by `angle`. */
  private press(img: HTMLCanvasElement, x: number, y: number, r: number, angle: number): void {
    const k = (r * 2 * PX) / img.width;
    for (let ty = Math.floor((y - r) / TILE); ty <= Math.floor((y + r) / TILE); ty++) {
      for (let tx = Math.floor((x - r) / TILE); tx <= Math.floor((x + r) / TILE); tx++) {
        const t = this.tile(tx, ty);
        if (!t) continue;
        t.last = this.clock;
        t.ctx.setTransform(k, 0, 0, (k * ROW_PX) / PX, (x - tx * TILE) * PX, (y - ty * TILE) * ROW_PX);
        t.ctx.rotate(angle);
        t.ctx.drawImage(img, -img.width / 2, -img.height / 2);
      }
    }
  }

  /** A crater where a shell landed. */
  addCrater(x: number, y: number): void {
    this.press(this.crater, x, y, CRATER, (x * 7.3 + y * 3.1) % (Math.PI * 2));
  }

  /** The scorch a fallen building leaves, the size of its footprint. */
  addScorch(x: number, y: number, size: number): void {
    this.press(this.scorch, x, y, size * SCORCH, (x * 5.7 + y * 2.3) % (Math.PI * 2));
  }

  /** Fades every mark a little every few seconds and frees tiles nobody touched for a long time. */
  update(dt: number): void {
    this.clock += dt;
    this.fadeClock += dt;
    if (this.fadeClock < FADE_EVERY) return;
    this.fadeClock = 0;
    for (const [key, t] of this.tiles) {
      if (this.clock - t.last > FREE_AFTER) {
        t.canvas.width = 0;
        this.tiles.delete(key);
        continue;
      }
      t.ctx.setTransform(1, 0, 0, 1, 0, 0);
      t.ctx.globalCompositeOperation = 'destination-out';
      t.ctx.fillStyle = `rgba(0,0,0,${FADE})`;
      t.ctx.fillRect(0, 0, TILE_W, TILE_H);
      t.ctx.globalCompositeOperation = 'source-over';
    }
  }

  /** Draws the layer over the ground. */
  draw(ctx: CanvasRenderingContext2D, cam: Camera): void {
    const w = TILE * CELL_PX * cam.zoom;
    const h = TILE * CELL_PX * DEPTH * cam.zoom;
    for (const [key, t] of this.tiles) {
      const p = worldToScreen(cam, (key % this.across) * TILE, Math.floor(key / this.across) * TILE);
      if (p.x > 1280 || p.y > 720 || p.x + w < 0 || p.y + h < 0) continue;
      ctx.drawImage(t.canvas, p.x, p.y, w, h);
    }
  }
}
