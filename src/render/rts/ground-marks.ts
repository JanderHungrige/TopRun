import type { Print } from '../../game/rts/tracks';
import { CELL_PX, DEPTH, worldToScreen, type Camera } from '../../game/rts/view';

// The ground-marks layer (doc 122): tread prints now, craters and scorch marks with combat (wave 2). It lies on the
// ground, foreshortened like it, in tiles of TILE × TILE cells that exist only where something left a mark. Marks build
// up where many units pass and fade away; a tile nobody touched for FREE_AFTER seconds is freed.

const TILE = 8; // cells a tile
const PX = 64; // layer px a cell, east–west
const TILE_W = TILE * PX;
const TILE_H = Math.ceil(TILE * PX * DEPTH);
const ROW_PX = TILE_H / TILE; // layer px a cell, north–south
const FADE_EVERY = 4; // seconds
const FADE = 0.06; // share of a mark's strength lost each time
const FREE_AFTER = 300; // seconds
const PRINT = 0.17; // cells: a print's width and length (the track is 0.17 wide; prints overlap a little)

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

export class GroundMarks {
  private readonly tiles = new Map<number, Tile>();
  private readonly stamp = treadStamp();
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
