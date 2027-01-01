import { blowing } from '../../game/rts/blizzard';
import type { Match } from '../../game/rts/match';
import { CELL_PX, DEPTH, type Camera } from '../../game/rts/view';

// Falling snow over a winter match (docs 267, 273): three layers of flakes, the nearer ones larger and faster, and they pass by when the
// camera moves. In a blizzard they come thick and nearly level, and a white haze lies over everything.

type Ctx = CanvasRenderingContext2D;
const [W, H] = [1320, 760];
const wrap = (v: number, n: number): number => ((v % n) + n) % n;
const own = (i: number, k: number): number => {
  const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

interface Layer { calm: number; storm: number; size: number; fall: number; drift: number; near: number; alpha: number }
const LAYERS: readonly Layer[] = [
  { calm: 70, storm: 210, size: 1.6, fall: 34, drift: 9, near: 0.9, alpha: 0.5 },
  { calm: 46, storm: 150, size: 2.4, fall: 52, drift: 15, near: 1.08, alpha: 0.66 },
  { calm: 20, storm: 80, size: 3.6, fall: 78, drift: 24, near: 1.3, alpha: 0.78 },
];
/** The blizzard's wind across the screen, pixels a second for the farthest layer. */
const GALE = 620;

/** How far the blizzard has risen, 0 … 1: it comes up and dies down within a few seconds. */
interface Gale { k: number; x: number; time: number }
const gales = new WeakMap<Match, Gale>();

export function galeOf(m: Match): Gale {
  const g = gales.get(m) ?? { k: blowing(m) ? 1 : 0, x: 0, time: m.time };
  gales.set(m, g);
  const dt = Math.min(0.2, Math.max(0, m.time - g.time));
  g.time = m.time;
  g.k = Math.max(0, Math.min(1, g.k + (blowing(m) ? dt / 3 : -dt / 5)));
  g.x += dt * g.k * GALE;
  return g;
}

export function drawSnowfall(ctx: Ctx, m: Match, cam: Camera): void {
  if (!m.cold) return;
  const g = galeOf(m);
  const [ox, oy, t] = [cam.x * CELL_PX * cam.zoom, cam.y * CELL_PX * DEPTH * cam.zoom, m.time];
  ctx.save();
  if (g.k > 0) {
    ctx.fillStyle = `rgba(214,224,236,${(0.26 * g.k).toFixed(3)})`;
    ctx.fillRect(0, 0, 1280, 720);
  }
  ctx.fillStyle = '#ffffff';
  LAYERS.forEach((l, k) => {
    const n = Math.round(l.calm + (l.storm - l.calm) * g.k);
    const long = l.size * (1 + 5 * g.k); // driven flakes are streaks
    for (let i = 0; i < n; i++) {
      const id = i + k * 1000;
      const pace = 0.75 + 0.5 * own(id, 1);
      const x = own(id, 2) * W + t * l.drift * pace + g.x * pace * l.near + Math.sin(t * 0.8 + own(id, 3) * 6.3) * 9 - ox * l.near;
      const y = own(id, 4) * H + t * l.fall * pace + g.x * 0.22 * pace - oy * l.near;
      ctx.globalAlpha = l.alpha * (0.6 + 0.4 * own(id, 5));
      ctx.fillRect(wrap(x, W) - 20, wrap(y, H) - 20, long, l.size);
    }
  });
  ctx.restore();
}
