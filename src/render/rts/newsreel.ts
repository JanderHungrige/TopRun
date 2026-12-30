import { REELS, type ReelId } from '../../data/rts/reels';
import { WINDOW } from '../../game/intro';
import { drawReelAir } from './reel-air';

// The Frontier Reel's picture (doc 221): the painted key frames (320 × 180 art) at 5 logical px per art px like the world
// intros (doc 97), what moves over them (reel-air.ts), and the look of a far-off broadcast — the signal test, scan lines,
// a band of light rolling down, rows that slip sideways —, all on the same coarse grid.

type Ctx = CanvasRenderingContext2D;

const FILES = import.meta.glob<string>('../../assets/rts/reels/*.png', { eager: true, query: '?url', import: 'default' });
const images = new Map<string, HTMLImageElement>();
const PX = WINDOW.scale;
/** How badly the broadcast comes in, world by world (0 … 1): the share of time a few rows slip. */
const SIGNAL: Readonly<Record<ReelId, number>> = { welcome: 0.05, desert: 0.1, jungle: 0.34 };
const SHOTS = ['a', 'b', 'c', 'd'] as const;

function image(name: string): HTMLImageElement | null {
  const cached = images.get(name);
  if (cached) return cached;
  const url = FILES[`../../assets/rts/reels/${name}.png`];
  if (!url || typeof Image === 'undefined') return null;
  const img = new Image();
  img.src = url;
  images.set(name, img);
  return img;
}

const ready = (img: HTMLImageElement | null): img is HTMLImageElement => !!img && img.complete && img.naturalWidth > 0;

export function preloadReel(reel: ReelId): void {
  for (const s of SHOTS) image(`${reel}${s}`);
}

const hash = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const snap = (v: number): number => Math.round(v / PX) * PX;

export interface ReelView {
  reel: ReelId;
  shot: number;
  /** The window's top-left on the plate (art px). */
  cam: { x: number; y: number };
}

/** The shot's plate, moved aside by `slip` art px. */
function drawPlate(ctx: Ctx, v: ReelView, slip: number): void {
  const plate = image(`${v.reel}${SHOTS[v.shot] ?? 'a'}`);
  if (!ready(plate)) return;
  const [x, y] = [slip * PX - Math.round(v.cam.x * PX), -Math.round(v.cam.y * PX)];
  ctx.drawImage(plate, x, y, plate.naturalWidth * PX, plate.naturalHeight * PX);
}

/** A shot over the whole screen, a few of its rows slipping aside while the signal is bad; `t` is the reel's time. */
export function drawReelShot(ctx: Ctx, v: ReelView, alpha: number, t: number): void {
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = alpha;
  drawPlate(ctx, v, 0);
  const air = REELS[v.reel].air[v.shot];
  if (air) drawReelAir(ctx, air, v.cam, t);
  const beat = Math.floor(t * 9);
  if (hash(Math.floor(t * 1.7) * 5) < SIGNAL[v.reel]) {
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, snap(hash(beat * 3 + i) * 640), 1280, PX * (2 + Math.floor(hash(beat * 5 + i) * 9)));
      ctx.clip();
      drawPlate(ctx, v, Math.round((hash(beat * 7 + i) - 0.5) * 14));
      ctx.restore();
    }
  }
  ctx.restore();
}

/** A reel's first shot fitted into a rectangle (the screen shelf's thumbnail); false while it is not loaded. */
export function drawReelThumb(ctx: Ctx, reel: ReelId, r: { x: number; y: number; w: number; h: number }): boolean {
  const img = image(`${reel}a`);
  if (!ready(img)) return false;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, r.x, r.y, r.w, r.h);
  ctx.restore();
  return true;
}

/** The digits of the signal test, in blocks. */
const DIGITS: Readonly<Record<number, readonly string[]>> = {
  1: ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  2: ['####.', '....#', '....#', '.###.', '#....', '#....', '#####'],
  3: ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
};
const BARS = ['#e8f2f6', '#e6b93c', '#3fc4d8', '#4ba35c', '#b04a9c', '#c8432e', '#2c4fb0', '#101a30'];

/** The signal test: a dark studio, a ring of light turning around the count, colour bars; `u` runs 0 … 1. */
export function drawSignalTest(ctx: Ctx, count: number, u: number): void {
  ctx.fillStyle = '#081226';
  ctx.fillRect(0, 0, 1280, 720);
  for (let x = 0; x < 1280; x += 80) {
    ctx.fillStyle = 'rgba(70,130,190,0.14)';
    ctx.fillRect(x, 0, PX, 720);
    if (x < 720) ctx.fillRect(0, x, 1280, PX);
  }
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    const lit = ((i / 96 - u * 1.5) % 1 + 1) % 1;
    ctx.fillStyle = `rgba(111,211,255,${(0.16 + 0.84 * lit ** 3).toFixed(3)})`;
    for (const r of [210, 235]) ctx.fillRect(snap(640 + Math.cos(a) * r) - PX, snap(320 + Math.sin(a) * r) - PX, PX * 2, PX * 2);
  }
  const size = 30;
  ctx.fillStyle = '#eaf7ff';
  (DIGITS[count] ?? []).forEach((row, j) => [...row].forEach((c, i) => {
    if (c === '#') ctx.fillRect(640 + (i - 2.5) * size, 320 + (j - 3.5) * size, size - PX, size - PX);
  }));
  BARS.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(320 + i * 80, 625, 80, 40);
  });
}

/** The broadcast's look over everything: scan lines, a rolling band of light, specks of static, darker corners. */
export function drawBroadcast(ctx: Ctx, reel: ReelId, t: number): void {
  ctx.fillStyle = 'rgba(6,14,30,0.08)';
  for (let y = 0; y < 720; y += PX * 2) ctx.fillRect(0, y, 1280, PX);
  const roll = snap(((t * 0.16) % 1.2) * 900 - 120);
  for (const [dy, h, a] of [[0, 60, 0.035], [20, 25, 0.05]] as const) {
    ctx.fillStyle = `rgba(170,225,255,${a})`;
    ctx.fillRect(0, roll + dy, 1280, h);
  }
  const frame = Math.floor(t * 12);
  for (let i = 0; i < 90 * SIGNAL[reel]; i++) {
    const k = frame * 97 + i;
    ctx.fillStyle = hash(k * 3) > 0.5 ? 'rgba(6,12,24,0.5)' : 'rgba(220,240,255,0.4)';
    ctx.fillRect(snap(hash(k) * 1280), snap(hash(k * 7) * 720), PX * (1 + Math.floor(hash(k * 11) * 4)), PX);
  }
  const g = ctx.createRadialGradient(640, 360, 380, 640, 360, 800);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(4,8,20,0.55)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 720);
}
