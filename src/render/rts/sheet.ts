import type { CamoScheme } from '../../data/rts/camo';
import { tintPixels } from './tint';

// Sprite sheets rendered in Blender for the real-time strategy campaign (doc 121): one WebP atlas and its JSON manifest.
// A frame's anchor (ax, ay) is the pixel of the model's ground point; sprites are rendered at pxPerCell (2× the 64
// logical px a cell has at zoom 1) and drawn scaled down. A unit's sheet has a camo mask beside it (same layout) and is
// drawn from a tinted copy.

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
  /** A turret sheet: its pivot sits this many sheet pixels above the hull's ground point (negative = up). */
  pivotDy?: number;
  /** A ground sheet: its size in cells and the cell its anchor is. */
  cells?: number;
  anchorCell?: [number, number];
  /** A unit sheet: its camo mask image (same size and layout). */
  mask?: string;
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

function parseAnchorCell(v: unknown): [number, number] | undefined {
  if (v === undefined) return undefined;
  if (!Array.isArray(v) || v.length !== 2 || !isNum(v[0]) || !isNum(v[1])) bad('anchorCell');
  return [v[0], v[1]];
}

/** Checks a manifest written by tools/blender/rts/kit/atlas.py; throws on anything off. */
export function parseSheet(v: unknown): SheetManifest {
  if (!isRecord(v)) bad('not an object');
  const { image, width, height, frames, dirs, pxPerCell, pivotDy, cells, mask } = v;
  if (typeof image !== 'string' || !image.endsWith('.webp')) bad('image');
  if (!isNum(width) || !isNum(height) || width <= 0 || height <= 0) bad('size');
  if (!isNum(dirs) || !Number.isInteger(dirs) || dirs < 1) bad('dirs');
  if (!isNum(pxPerCell) || pxPerCell <= 0) bad('pxPerCell');
  if (!Array.isArray(frames) || frames.length === 0) bad('no frames');
  const list = frames.map((f) => parseFrame(f, width, height));
  if (dirs > 1 && list.length !== dirs) bad('a turning sheet needs one frame per direction');
  if (pivotDy !== undefined && !isNum(pivotDy)) bad('pivotDy');
  if (cells !== undefined && !isNum(cells)) bad('cells');
  if (mask !== undefined && (typeof mask !== 'string' || !mask.endsWith('.mask.webp'))) bad('mask');
  const out: SheetManifest = { image, width, height, frames: list, dirs, pxPerCell };
  if (isNum(pivotDy)) out.pivotDy = pivotDy;
  if (isNum(cells)) out.cells = cells;
  const anchorCell = parseAnchorCell(v['anchorCell']);
  if (anchorCell) out.anchorCell = anchorCell;
  if (typeof mask === 'string') out.mask = mask;
  return out;
}

/** The frame of a still picture by name, or -1. */
export const frameIndex = (m: SheetManifest, name: string): number => m.frames.findIndex((f) => f.name === name);

/** Logical px per sheet px at a zoom. */
export const sheetScale = (m: SheetManifest, zoom: number): number => (CELL_PX * zoom) / m.pxPerCell;

function image(url: string): HTMLImageElement {
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
  return img;
}

const loaded = (img: HTMLImageElement | null): boolean => !!img && img.complete && img.naturalWidth > 0;

/** An image's pixels, read through a scratch canvas that is let go at once (iPad Safari counts canvas memory). */
function pixels(img: HTMLImageElement, w: number, h: number): ImageData | null {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) return null;
  g.drawImage(img, 0, 0);
  const data = g.getImageData(0, 0, w, h);
  c.width = 0;
  return data;
}

export class Sheet {
  private img: HTMLImageElement | null = null;
  private maskImg: HTMLImageElement | null = null;
  private readonly tints = new Map<string, HTMLCanvasElement>();

  constructor(readonly manifest: SheetManifest, private readonly url: string, private readonly maskUrl?: string) {}

  /** Starts the download; drawing waits for it. */
  load(): this {
    if (!this.img && typeof Image !== 'undefined') {
      this.img = image(this.url);
      if (this.maskUrl) this.maskImg = image(this.maskUrl);
    }
    return this;
  }

  get ready(): boolean {
    return loaded(this.img) && (!this.maskUrl || loaded(this.maskImg));
  }

  /** The atlas tinted with a camo scheme, made once per key (null until loaded, or without a mask). */
  tinted(key: string, scheme: CamoScheme, fade: number): HTMLCanvasElement | null {
    const have = this.tints.get(key);
    if (have) return have;
    const { width: w, height: h } = this.manifest;
    if (!this.ready || !this.img || !this.maskImg) return null;
    const base = pixels(this.img, w, h);
    const mask = pixels(this.maskImg, w, h);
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

  /** Draws frame `i` with its ground point at logical (x, y), from the atlas or a tinted copy of it. */
  draw(ctx: CanvasRenderingContext2D, i: number, x: number, y: number, zoom: number, from?: HTMLCanvasElement): void {
    const f = this.manifest.frames[i];
    const src = from ?? this.img;
    if (!f || !src || !this.ready) return;
    const s = sheetScale(this.manifest, zoom);
    ctx.drawImage(src, f.x, f.y, f.w, f.h, x - f.ax * s, y - f.ay * s, f.w * s, f.h * s);
  }
}
