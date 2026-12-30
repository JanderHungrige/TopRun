import type { CamoScheme } from '../../data/rts/camo';
import { PICTURE_SCALE, type Pictures } from '../../game/rts/pictures';
import { SheetImage, type Drawable } from './sheet-image';
import { tintPixels } from './tint';

// Sprite sheets rendered in Blender for the real-time strategy campaign (doc 121): one WebP atlas and its JSON manifest.
// A frame's anchor (ax, ay) is the pixel of the model's ground point; sprites are rendered at pxPerCell (2× the 64
// logical px a cell has at zoom 1) and drawn scaled down. A unit's sheet has a camo mask beside it (same layout) and is
// drawn from a tinted copy. A sheet rendered with a shadow catcher has its shadows apart (doc 151): a second image in the
// same layout, black with the shadow in alpha, drawn into the match's one shadow layer.

export const CELL_PX = 64;

export interface SheetFrame {
  x: number;
  y: number;
  w: number;
  h: number;
  /** The ground point inside the frame. */
  ax: number;
  ay: number;
  name?: string;
}

export interface SheetManifest {
  image: string;
  width: number;
  height: number;
  frames: SheetFrame[];
  /** Directions of a turning sheet (frame i faces i × 360° / dirs, clockwise from north), 1 for still pictures. */
  dirs: number;
  pxPerCell: number;
  /** A turret sheet: its pivot sits this many sheet pixels above the hull's ground point (negative = up); its frames
   * share the hull's anchor, so this only says where shots leave. */
  pivotDy?: number;
  /** A posed sheet (doc 145): frames are dirs × poses, pose-major (frame = pose × dirs + dir). */
  poses?: string[];
  /** A ground sheet: its size in cells and the cell its anchor is. */
  cells?: number;
  anchorCell?: [number, number];
  /** A unit sheet: its camo mask image (same size and layout). */
  mask?: string;
  /** The shadow pass (doc 151): its image, same size and layout. */
  shadow?: string;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

function bad(why: string): never {
  throw new Error(`bad sprite sheet: ${why}`);
}

function parseFrame(v: unknown, width: number, height: number): SheetFrame {
  if (!isRecord(v)) bad('frame is not an object');
  const { x, y, w, h, ax, ay, name } = v;
  if (!isNum(x) || !isNum(y) || !isNum(w) || !isNum(h) || !isNum(ax) || !isNum(ay)) bad('frame field missing');
  if (x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > width || y + h > height) bad('frame outside the image');
  if (name !== undefined && typeof name !== 'string') bad('frame name is not text');
  return name === undefined ? { x, y, w, h, ax, ay } : { x, y, w, h, ax, ay, name };
}

function parsePoses(v: unknown): string[] | undefined {
  if (v === undefined) return undefined;
  if (!Array.isArray(v) || v.length === 0 || !v.every((p): p is string => typeof p === 'string')) bad('poses');
  return v;
}

function parseAnchorCell(v: unknown): [number, number] | undefined {
  if (v === undefined) return undefined;
  if (!Array.isArray(v) || v.length !== 2 || !isNum(v[0]) || !isNum(v[1])) bad('anchorCell');
  return [v[0], v[1]];
}

/** Checks a manifest written by tools/blender/rts/kit/atlas.py; throws on anything off. */
export function parseSheet(v: unknown): SheetManifest {
  if (!isRecord(v)) bad('not an object');
  const { image, width, height, frames, dirs, pxPerCell, pivotDy, cells, mask, shadow } = v;
  if (typeof image !== 'string' || !image.endsWith('.webp')) bad('image');
  if (!isNum(width) || !isNum(height) || width <= 0 || height <= 0) bad('size');
  if (!isNum(dirs) || !Number.isInteger(dirs) || dirs < 1) bad('dirs');
  if (!isNum(pxPerCell) || pxPerCell <= 0) bad('pxPerCell');
  if (!Array.isArray(frames) || frames.length === 0) bad('no frames');
  const list = frames.map((f) => parseFrame(f, width, height));
  const poses = parsePoses(v['poses']);
  if (poses && list.length !== dirs * poses.length) bad('a posed sheet needs dirs × poses frames');
  if (!poses && dirs > 1 && list.length !== dirs) bad('a turning sheet needs one frame per direction');
  if (pivotDy !== undefined && !isNum(pivotDy)) bad('pivotDy');
  if (cells !== undefined && !isNum(cells)) bad('cells');
  if (mask !== undefined && (typeof mask !== 'string' || !mask.endsWith('.mask.webp'))) bad('mask');
  if (shadow !== undefined && (typeof shadow !== 'string' || !shadow.endsWith('.shadow.webp'))) bad('shadow');
  const out: SheetManifest = { image, width, height, frames: list, dirs, pxPerCell };
  if (isNum(pivotDy)) out.pivotDy = pivotDy;
  if (isNum(cells)) out.cells = cells;
  const anchorCell = parseAnchorCell(v['anchorCell']);
  if (anchorCell) out.anchorCell = anchorCell;
  if (typeof mask === 'string') out.mask = mask;
  if (typeof shadow === 'string') out.shadow = shadow;
  if (poses) out.poses = poses;
  return out;
}

/** The frame of a pose facing direction `dir`; an unknown pose (or a sheet without poses) gives the first pose. */
export function poseFrame(m: SheetManifest, pose: string, dir: number): number {
  const p = m.poses ? Math.max(0, m.poses.indexOf(pose)) : 0;
  return p * m.dirs + (((dir % m.dirs) + m.dirs) % m.dirs);
}

/** The frame of a still picture by name, or -1. */
export const frameIndex = (m: SheetManifest, name: string): number => m.frames.findIndex((f) => f.name === name);

/** Logical px per sheet px at a zoom. */
export const sheetScale = (m: SheetManifest, zoom: number): number => (CELL_PX * zoom) / m.pxPerCell;

/** A picture's pixels, read through a scratch canvas that is let go at once (iPad Safari counts canvas memory). */
function pixels(img: Drawable, w: number, h: number): ImageData | null {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) return null;
  g.drawImage(img, 0, 0, w, h);
  const data = g.getImageData(0, 0, w, h);
  c.width = 0;
  return data;
}

/** A place on the screen, in logical px. */
export interface Point {
  x: number;
  y: number;
}

/** `v` moved onto a whole device pixel, for a canvas scaled by `k` and shifted by `o`. */
export const onPixel = (v: number, k: number, o: number): number => (k === 0 ? v : (Math.round(v * k + o - 1e-6) - o) / k);

export class Sheet {
  private img: SheetImage | null = null;
  private maskImg: SheetImage | null = null;
  private shadowImg: SheetImage | null = null;
  private readonly tints = new Map<string, HTMLCanvasElement>();
  private readonly variants = new Map<string, HTMLCanvasElement>();

  constructor(
    readonly manifest: SheetManifest,
    private readonly url: string,
    private readonly maskUrl?: string,
    private readonly shadowUrl?: string,
    private readonly pictures: Pictures = 'full',
  ) {}

  /** Starts the download; drawing waits for it (the shadows only for themselves). */
  load(): this {
    if (!this.img && typeof Image !== 'undefined') {
      const k = PICTURE_SCALE[this.pictures];
      this.img = new SheetImage(this.url, k.image);
      if (this.maskUrl) this.maskImg = new SheetImage(this.maskUrl, k.image);
      if (this.shadowUrl) this.shadowImg = new SheetImage(this.shadowUrl, k.shadow);
    }
    return this;
  }

  /** Whether the sheet's shadows are apart from it (doc 151): its own pictures carry none. */
  get hasShadow(): boolean {
    return this.shadowUrl !== undefined;
  }

  /** Draws frame `f` from a picture of the atlas, whatever share of the atlas's size it has (doc 235). */
  private blit(ctx: CanvasRenderingContext2D, src: Drawable, f: SheetFrame, x: number, y: number, w: number, h: number): void {
    const [kx, ky] = [src.width / this.manifest.width, src.height / this.manifest.height];
    ctx.drawImage(src, f.x * kx, f.y * ky, f.w * kx, f.h * ky, x, y, w, h);
  }

  /** Draws frame `i`'s shadow like the frame itself (into the shadow layer), once its image has arrived. */
  drawShadow(ctx: CanvasRenderingContext2D, i: number, x: number, y: number, zoom: number): void {
    const f = this.manifest.frames[i];
    const src = this.shadowImg?.src;
    if (!f || !src) return;
    const s = sheetScale(this.manifest, zoom);
    this.blit(ctx, src, f, x - f.ax * s, y - f.ay * s, f.w * s, f.h * s);
  }

  /** Draws frame `i` as one tile of a ground laid edge to edge, the next ones starting at `next`. Its edges lie on whole
   * device pixels and one that reaches its neighbour ends where that starts (a tile's picture is a whole number of
   * pixels, its cells are not), so no hairline shows between them (docs 186, 241); `shadow`: its shadow pass. */
  drawTile(ctx: CanvasRenderingContext2D, i: number, at: Point, next: Point, zoom: number, shadow = false): void {
    const f = this.manifest.frames[i];
    const src = shadow ? this.shadowImg?.src : this.img?.src;
    if (!f || !src || (!shadow && !this.ready)) return;
    const s = sheetScale(this.manifest, zoom);
    const t = ctx.getTransform();
    const [x, y] = [at.x - f.ax * s, at.y - f.ay * s];
    const end = (v: number, to: number): number => (Math.abs(v - to) < 1.5 * s ? to : v);
    const [x0, x1] = [onPixel(x, t.a, t.e), onPixel(end(x + f.w * s, next.x), t.a, t.e)];
    const [y0, y1] = [onPixel(y, t.d, t.f), onPixel(end(y + f.h * s, next.y), t.d, t.f)];
    this.blit(ctx, src, f, x0, y0, x1 - x0, y1 - y0);
  }

  get ready(): boolean {
    return !!this.img?.src && (!this.maskUrl || !!this.maskImg?.src);
  }

  /** The atlas tinted with a camo scheme, made once per key (null until loaded, or without a mask). */
  tinted(key: string, scheme: CamoScheme, fade: number): HTMLCanvasElement | null {
    const have = this.tints.get(key);
    if (have) return have;
    const [src, camo] = [this.img?.src, this.maskImg?.src];
    if (!src || !camo) return null;
    const [w, h] = [src.width, src.height];
    const base = pixels(src, w, h);
    const mask = pixels(camo, w, h);
    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const g = out.getContext('2d');
    if (!base || !mask || !g) return null;
    tintPixels(base.data, mask.data, scheme, fade);
    g.putImageData(base, 0, 0);
    this.tints.set(key, out);
    return out;
  }

  /** Lets every tinted copy go (a new scheme was picked). */
  dropTints(): void {
    for (const c of this.tints.values()) c.width = 0;
    this.tints.clear();
  }

  /** Frame `i` alone on a small canvas, painted over by `paint` (a blueprint tint), made once per key. */
  frameVariant(key: string, i: number, paint: (g: CanvasRenderingContext2D, w: number, h: number) => void): HTMLCanvasElement | null {
    const have = this.variants.get(key);
    if (have) return have;
    const f = this.manifest.frames[i];
    const src = this.img?.src;
    if (!f || !src || !this.ready) return null;
    const c = document.createElement('canvas');
    c.width = f.w;
    c.height = f.h;
    const g = c.getContext('2d');
    if (!g) return null;
    this.blit(g, src, f, 0, 0, f.w, f.h);
    paint(g, f.w, f.h);
    this.variants.set(key, c);
    return c;
  }

  /** Draws a frame variant like frame `i`: its anchor at logical (x, y). */
  drawVariant(ctx: CanvasRenderingContext2D, c: HTMLCanvasElement, i: number, x: number, y: number, zoom: number): void {
    const f = this.manifest.frames[i];
    if (!f) return;
    const s = sheetScale(this.manifest, zoom);
    ctx.drawImage(c, x - f.ax * s, y - f.ay * s, f.w * s, f.h * s);
  }

  /** Draws frame `i` fitted into a box (a portrait), centred, from the atlas or a tinted copy of it. */
  drawFit(ctx: CanvasRenderingContext2D, i: number, x: number, y: number, w: number, h: number, from?: HTMLCanvasElement): void {
    const f = this.manifest.frames[i];
    const src = from ?? this.img?.src;
    if (!f || !src || !this.ready) return;
    const s = Math.min(w / f.w, h / f.h);
    this.blit(ctx, src, f, x + (w - f.w * s) / 2, y + (h - f.h * s) / 2, f.w * s, f.h * s);
  }

  /** Draws frame `i` with its ground point at logical (x, y), from the atlas or a tinted copy of it. */
  draw(ctx: CanvasRenderingContext2D, i: number, x: number, y: number, zoom: number, from?: HTMLCanvasElement): void {
    const f = this.manifest.frames[i];
    const src = from ?? this.img?.src;
    if (!f || !src || !this.ready) return;
    const s = sheetScale(this.manifest, zoom);
    this.blit(ctx, src, f, x - f.ax * s, y - f.ay * s, f.w * s, f.h * s);
  }
}
