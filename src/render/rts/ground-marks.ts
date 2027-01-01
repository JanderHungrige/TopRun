import type { Print } from '../../game/rts/tracks';
import { GroundWear } from '../../game/rts/ground-wear';
import { CELL_PX, DEPTH, worldToScreen, type Camera } from '../../game/rts/view';
import { onPixel } from './sheet';
import { CRATER, craterStamp, earthStamp, gaitStamps, scorchStamp } from './mark-stamps';

// The ground-marks layer (docs 122, 132, 236): tracks of every kind, trodden ways, shell craters and the scorch a fallen
// building leaves. It lies on the ground, foreshortened like it, in tiles of TILE × TILE cells that exist only where
// something left a mark. Marks fade over many minutes; where many units pass, the ground wears to bare earth instead of
// piling up prints. A tile nobody touched for FREE_AFTER seconds is freed.

const TILE = 8; // cells a tile
const FADE_EVERY = 15; // seconds
const FADE = 0.028; // share of a mark's strength lost each time: half is gone after about six minutes
const WEAR_FADE = 0.01; // the same for a worn way
const FREE_AFTER = 1500; // seconds
const SCORCH = 0.8; // of a fallen building's footprint: the scorch mark's radius
const EARTH = 0.75; // cells: the radius of a dab of trodden earth

interface Tile {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  last: number;
}

type Rgb = readonly [number, number, number];
/** The desert's tone for trodden earth. */
const SAND: Rgb = [136, 95, 62];

export class GroundMarks {
  private readonly tiles = new Map<number, Tile>();
  private readonly stamps: ReturnType<typeof gaitStamps>;
  private readonly hollows: ReturnType<typeof gaitStamps> | null;
  private readonly crater: HTMLCanvasElement;
  private readonly scorch: HTMLCanvasElement;
  private readonly earth: HTMLCanvasElement;
  readonly wear: GroundWear;
  private clock = 0;
  private fadeClock = 0;
  private readonly across: number;
  private readonly rowPx: number;

  /** `earth`: the world's tone for trodden earth (`WorldLook`'s way); `px`: layer pixels a cell, east–west (half with
   * reduced pictures, doc 235); `snowAt`: where snow lies, tracks are blue hollows (doc 273). */
  constructor(cells: number, earth: Rgb = SAND, private readonly px = 64, private readonly snowAt: ((x: number, y: number) => boolean) | null = null) {
    this.across = Math.ceil(cells / TILE);
    this.rowPx = Math.ceil(TILE * px * DEPTH) / TILE;
    this.wear = new GroundWear(cells);
    [this.stamps, this.hollows] = [gaitStamps(px), snowAt ? gaitStamps(px, true) : null];
    [this.crater, this.scorch, this.earth] = [craterStamp(px), scorchStamp(px), earthStamp(px, earth)];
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
    canvas.width = TILE * this.px;
    canvas.height = TILE * this.rowPx;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const made = { canvas, ctx, last: this.clock };
    this.tiles.set(key, made);
    return made;
  }

  /** Presses prints into the layer: fainter on worn ground, which shows its earth. */
  addPrints(prints: readonly Print[]): void {
    for (const p of prints) {
      const { strength, dab } = this.wear.press(p.x, p.y, p.weight);
      if (dab) this.press(this.earth, p.x, p.y, EARTH, (p.x * 5.1 + p.y * 3.7) % (Math.PI * 2));
      const stamps = this.hollows && this.snowAt?.(p.x, p.y) ? this.hollows : this.stamps;
      if (strength > 0) this.press(stamps[p.kind], p.x, p.y, null, p.angle, strength * (p.faint ?? 1));
    }
  }

  /** Presses a mark centred on (x, y), turned by `angle`: a round one of radius `r` cells, or a print at its own size
   * (null), into every tile it overlaps. */
  private press(img: HTMLCanvasElement, x: number, y: number, r: number | null, angle: number, alpha = 1): void {
    const k = r === null ? 1 : (r * 2 * this.px) / img.width;
    const reach = r ?? Math.max(img.width, img.height) / this.px;
    for (let ty = Math.floor((y - reach) / TILE); ty <= Math.floor((y + reach) / TILE); ty++) {
      for (let tx = Math.floor((x - reach) / TILE); tx <= Math.floor((x + reach) / TILE); tx++) {
        const t = this.tile(tx, ty);
        if (!t) continue;
        t.last = this.clock;
        t.ctx.globalAlpha = alpha;
        t.ctx.setTransform(k, 0, 0, (k * this.rowPx) / this.px, (x - tx * TILE) * this.px, (y - ty * TILE) * this.rowPx);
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
    this.wear.recover(WEAR_FADE);
    for (const [key, t] of this.tiles) {
      if (this.clock - t.last > FREE_AFTER) {
        t.canvas.width = 0;
        this.tiles.delete(key);
        continue;
      }
      t.ctx.setTransform(1, 0, 0, 1, 0, 0);
      t.ctx.globalAlpha = 1;
      t.ctx.globalCompositeOperation = 'destination-out';
      t.ctx.fillStyle = `rgba(0,0,0,${FADE})`;
      t.ctx.fillRect(0, 0, t.canvas.width, t.canvas.height);
      t.ctx.globalCompositeOperation = 'source-over';
    }
  }

  /** Wipes every mark off the ground: a storm went over it (doc 248). */
  clear(): void {
    for (const t of this.tiles.values()) t.canvas.width = 0;
    this.tiles.clear();
    this.wear.clear();
  }

  /** Draws the layer over the ground, its tiles' edges on whole device pixels so that no hairline shows between them
   * (doc 186); `left`: how much of it still shows under a storm. */
  draw(ctx: CanvasRenderingContext2D, cam: Camera, left = 1): void {
    if (left <= 0) return;
    ctx.save();
    ctx.globalAlpha *= left;
    const w = TILE * CELL_PX * cam.zoom;
    const h = TILE * CELL_PX * DEPTH * cam.zoom;
    const { a, d, e, f } = ctx.getTransform();
    for (const [key, t] of this.tiles) {
      const p = worldToScreen(cam, (key % this.across) * TILE, Math.floor(key / this.across) * TILE);
      if (p.x > 1280 || p.y > 720 || p.x + w < 0 || p.y + h < 0) continue;
      const [x0, y0, x1, y1] = [onPixel(p.x, a, e), onPixel(p.y, d, f), onPixel(p.x + w, a, e), onPixel(p.y + h, d, f)];
      ctx.drawImage(t.canvas, x0, y0, x1 - x0, y1 - y0);
    }
    ctx.restore();
  }
}
