import type { ReelId } from '../../data/rts/reels';

// The Frontier Reels' painted key frames (doc 221), loaded one by one: for the reel itself and, small, for the hangar's TV
// (doc 253), so the shelf needs nothing of the Ground Command's own chunk.

const FILES = import.meta.glob<string>('../../assets/rts/reels/*.png', { eager: true, query: '?url', import: 'default' });
const images = new Map<string, HTMLImageElement>();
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

/** A shot's plate, null while it loads. */
export function reelPlate(reel: ReelId, shot: number): HTMLImageElement | null {
  const img = image(`${reel}${SHOTS[shot] ?? 'a'}`);
  return img && img.complete && img.naturalWidth > 0 ? img : null;
}

export function preloadReel(reel: ReelId): void {
  for (const s of SHOTS) image(`${reel}${s}`);
}

/** A reel's first plate on a small screen; false while it loads. */
export function drawReelStill(ctx: CanvasRenderingContext2D, reel: ReelId, r: { x: number; y: number; w: number; h: number }): boolean {
  const plate = reelPlate(reel, 0);
  if (!plate) return false;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(plate, r.x, r.y, r.w, r.h);
  ctx.restore();
  return true;
}
