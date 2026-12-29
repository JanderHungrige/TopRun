import type { Match } from '../../game/rts/match';
import { BURNING, BURNT, GREEN } from '../../game/rts/thickets';
import { CELL_PX, DEPTH, screenToWorld, worldToScreen, type Camera } from '../../game/rts/view';
import { drawBushFire } from './burning';
import { drawPropShadow } from './draw-building';
import type { ArtView } from './draw-unit';
import { frameIndex } from './sheet';

// The jungle's green on the map (docs 223, 224): a bush from the jungle's props on every green cell (four looks, picked
// and nudged by a hash of the cell), sorted in with the units so what stands in it is half hidden; a burning cell's bush
// darkened under code-drawn flames; burnt ground an ash patch under everything, and now and then a burnt stump. Drawn
// for the cells on screen only.

const BUSHES = ['brush_a', 'brush_b', 'brush_c', 'brush_d'] as const;
const STUMPS = ['stumps_a', 'stumps_b'] as const;
const BUSH_SCALE = 1;
/** How far a bush strays from its cell's middle (cells) and how much its size varies, so the green reads as grown,
 * not planted in rows. */
const STRAY_X = 0.22;
const STRAY_Y = 0.14;
const SIZE_SPREAD = 0.3;

/** Something drawn in ground-row order (the scenery's item). */
export interface GroundItem {
  y: number;
  draw: () => void;
  shadow?: (g: CanvasRenderingContext2D) => void;
}

/** A cell's hash, 0 … 996: an integer mix, so neighbouring cells (and cells a row apart) share no pattern. */
function hash(i: number): number {
  let h = Math.imul(i ^ (i >>> 16), 0x45d9f3b);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return ((h ^ (h >>> 16)) >>> 0) % 997;
}

/** The cells on screen, a little beyond (a bush stands up out of its cell). */
function onScreenCells(cam: Camera, n: number): [number, number, number, number] {
  const a = screenToWorld(cam, 0, 0);
  const z = screenToWorld(cam, 1280, 720);
  return [Math.max(0, Math.floor(a.x) - 1), Math.max(0, Math.floor(a.y) - 1), Math.min(n - 1, Math.ceil(z.x)), Math.min(n - 1, Math.ceil(z.y) + 2)];
}

/** Ash under the burnt cells on screen: over the ground, under its marks. */
export function drawBurnt(ctx: CanvasRenderingContext2D, cam: Camera, m: Match): void {
  const g = m.ground;
  if (!g.brush.includes(BURNT)) return;
  const [x0, y0, x1, y1] = onScreenCells(cam, m.cells);
  const s = CELL_PX * cam.zoom;
  ctx.fillStyle = 'rgba(30,24,20,0.5)';
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const i = y * m.cells + x;
      if (g.brush[i] !== BURNT) continue;
      const p = worldToScreen(cam, x + 0.5, y + 0.5);
      const h = hash(i);
      ctx.beginPath();
      ctx.ellipse(p.x + ((h % 7) - 3) * s * 0.02, p.y, s * (0.56 + (h % 5) * 0.02), s * DEPTH * 0.58, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** One green, burning or burnt cell's sprite as an item; null for bare ground or a burnt cell without a stump. */
function cellItem(ctx: CanvasRenderingContext2D, m: Match, a: ArtView, i: number, state: number): GroundItem | null {
  const props = a.store.ready(a.world.props);
  if (!props) return null;
  const h = hash(i);
  const frame = state === BURNT ? STUMPS[h % 2] : BUSHES[h % 4];
  if (!frame || (state === BURNT && h % 3 !== 0)) return null;
  const u = hash(i * 7 + 3) / 996;
  const v = hash(i * 13 + 5) / 996;
  const x = (i % m.cells) + 0.5 + (u * 2 - 1) * STRAY_X;
  const y = Math.floor(i / m.cells) + 0.62 + (v * 2 - 1) * STRAY_Y;
  const scale = BUSH_SCALE * (1 - SIZE_SPREAD / 2 + ((u + v) % 1) * SIZE_SPREAD);
  const f = frameIndex(props.manifest, frame);
  if (f < 0) return null;
  const draw = (): void => {
    const p = worldToScreen(a.cam, x, y);
    props.draw(ctx, f, p.x, p.y, a.cam.zoom * scale);
    if (state !== BURNING) return;
    const s = CELL_PX * a.cam.zoom;
    ctx.fillStyle = 'rgba(24,14,8,0.45)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - s * 0.2, s * 0.42, s * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    drawBushFire(ctx, i, p.x, p.y, s, a.time);
  };
  return { y, draw, shadow: (g) => drawPropShadow(g, a, a.world.props, frame, x, y, scale) };
}

/** The green's bushes, fires and stumps on screen, for the y-sorted scenery. */
export function thicketItems(ctx: CanvasRenderingContext2D, m: Match, a: ArtView, out: GroundItem[]): void {
  const g = m.ground;
  if (!g.brush.some((b) => b !== 0)) return;
  const [x0, y0, x1, y1] = onScreenCells(a.cam, m.cells);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const i = y * m.cells + x;
      const state = g.brush[i] ?? 0;
      if (state !== GREEN && state !== BURNING && state !== BURNT) continue;
      const it = cellItem(ctx, m, a, i, state);
      if (it) out.push(it);
    }
  }
}
