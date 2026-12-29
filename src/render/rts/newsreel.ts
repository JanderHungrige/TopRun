import type { ReelId } from '../../data/rts/reels';
import { WINDOW } from '../../game/intro';

// The Frontier Reel's picture (doc 221): the generated key frames (320 × 180 art) at 5 logical px per art px like the
// world welcomes (doc 97), and the old-film look over them — the 3-2-1 leader, a sepia wash, grain, a running scratch,
// flicker and a vignette, all on the same coarse grid.

type Ctx = CanvasRenderingContext2D;

const FILES = import.meta.glob<string>('../../assets/rts/reels/*.png', { eager: true, query: '?url', import: 'default' });
const images = new Map<string, HTMLImageElement>();
const SHOTS = ['a', 'b', 'c', 'd'] as const;
const PX = WINDOW.scale;

function image(reel: ReelId, shot: number): HTMLImageElement | null {
  const key = `${reel}${SHOTS[shot] ?? 'a'}`;
  const cached = images.get(key);
  if (cached) return cached;
  const url = FILES[`../../assets/rts/reels/${key}.png`];
  if (!url || typeof Image === 'undefined') return null;
  const img = new Image();
  img.src = url;
  images.set(key, img);
  return img;
}

const ready = (img: HTMLImageElement | null): img is HTMLImageElement => !!img && img.complete && img.naturalWidth > 0;

export function preloadReel(reel: ReelId): void {
  for (let s = 0; s < SHOTS.length; s++) image(reel, s);
}

/** A shot over the whole screen, its window's top-left at `cam` (art px). */
export function drawReelShot(ctx: Ctx, reel: ReelId, shot: number, cam: { x: number; y: number }, alpha: number): void {
  const img = image(reel, shot);
  if (!ready(img)) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, -Math.round(cam.x * PX), -Math.round(cam.y * PX), img.naturalWidth * PX, img.naturalHeight * PX);
  ctx.restore();
}

/** A reel's first shot fitted into a rectangle (the billboard shelf's thumbnail); false while it is not loaded. */
export function drawReelThumb(ctx: Ctx, reel: ReelId, r: { x: number; y: number; w: number; h: number }): boolean {
  const img = image(reel, 0);
  if (!ready(img)) return false;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, r.x, r.y, r.w, r.h);
  ctx.restore();
  return true;
}

const hash = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const snap = (v: number): number => Math.round(v / PX) * PX;

/** The leader: a grey frame with a sweeping hand, two rings and the count. */
export function drawLeader(ctx: Ctx, count: number, u: number): void {
  ctx.fillStyle = '#6b6152';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#8a7e6a';
  ctx.beginPath();
  ctx.moveTo(640, 360);
  ctx.arc(640, 360, 420, -Math.PI / 2, -Math.PI / 2 + u * Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#e8dcc0';
  ctx.lineWidth = PX * 2;
  for (const r of [230, 280]) {
    ctx.beginPath();
    ctx.arc(640, 360, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillRect(0, 358, 1280, 4);
  ctx.fillRect(638, 0, 4, 720);
  ctx.fillStyle = '#f3ead2';
  ctx.font = 'bold 260px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(count), 640, 372);
}

/** The old-film look over everything: a warm wash, grain, a scratch, flicker and a vignette. */
export function drawFilm(ctx: Ctx, t: number): void {
  const frame = Math.floor(t * 12);
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = 'rgba(232,206,160,0.9)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.restore();
  ctx.fillStyle = `rgba(255,244,220,${(0.04 + 0.05 * hash(frame)).toFixed(3)})`;
  ctx.fillRect(0, 0, 1280, 720);
  for (let i = 0; i < 70; i++) {
    const k = frame * 97 + i;
    ctx.fillStyle = hash(k * 3) > 0.5 ? 'rgba(20,14,8,0.45)' : 'rgba(255,248,230,0.35)';
    ctx.fillRect(snap(hash(k) * 1280), snap(hash(k * 7) * 720), PX, PX);
  }
  const sx = snap(200 + hash(Math.floor(t * 0.7)) * 880 + Math.sin(t * 3) * 10);
  ctx.fillStyle = 'rgba(255,248,230,0.28)';
  ctx.fillRect(sx, 0, PX, 720);
  if (hash(frame * 13) > 0.9) {
    ctx.fillStyle = 'rgba(20,14,8,0.5)';
    ctx.fillRect(snap(hash(frame * 17) * 1280), snap(hash(frame * 19) * 720), PX * 3, PX * 2);
  }
  const g = ctx.createRadialGradient(640, 360, 260, 640, 360, 760);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(16,10,4,0.75)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1280, 720);
}
