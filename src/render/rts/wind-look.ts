import { plumesOf, type Plume } from '../../game/rts/horizon';
import type { Match } from '../../game/rts/match';
import { SMOKE_LIFE, type Smoke } from '../../game/rts/smoke';
import { SMOKE_RADIUS } from '../../game/rts/veil';
import { CELL_PX, DEPTH, worldToScreen, type Camera } from '../../game/rts/view';
import { WIND_DIRS, type Blow } from '../../game/rts/wind';
import { puff } from './puffs';

// What the steppe's wind carries, on the screen (doc 260): the clouds of smoke shells, the dust of columns behind the
// fog, and the windsock in the top bar.

const SMOKE = '214,214,208';
const SMOKE_DARK = '138,140,142';
/** The puffs of a cloud: their place (in its radius), size and phase. */
const CLOUD: readonly (readonly [number, number, number, number])[] = [
  [-0.55, -0.3, 0.95, 0], [0.5, -0.38, 0.9, 1.7], [0, -0.5, 1.05, 3.1], [-0.72, 0.18, 0.85, 4.4], [0.72, 0.14, 0.88, 5.2],
  [-0.2, 0.1, 1.15, 2.2], [0.28, 0.3, 1.05, 0.8], [-0.34, 0.52, 0.8, 3.7], [0.36, 0.62, 0.72, 5.9],
];

/** How thick a cloud is: it billows out in the first second and thins in its last five. */
const thick = (s: Smoke): number => Math.min(1, (SMOKE_LIFE - s.left) / 1.1 + 0.15, s.left / 5);

export function drawSmokes(ctx: CanvasRenderingContext2D, m: Match, cam: Camera): void {
  const cell = CELL_PX * cam.zoom;
  for (const s of m.smokes) {
    const k = thick(s);
    const r = SMOKE_RADIUS * cell * (0.55 + 0.45 * Math.min(1, (SMOKE_LIFE - s.left) / 1.4));
    const p = worldToScreen(cam, s.x, s.y);
    puff(ctx, SMOKE_DARK, p.x, p.y + cell * 0.1, r * 2.5, r * 2.5 * DEPTH, 0.5 * k);
    for (const [x, y, size, at] of CLOUD) {
      const roll = Math.sin(m.time * 0.5 + at);
      const w = r * size * (1.12 + 0.06 * roll);
      puff(ctx, SMOKE, p.x + (x + 0.05 * roll) * r, p.y + y * r * DEPTH - cell * (0.45 + 0.12 * Math.cos(m.time * 0.4 + at)), w, w * 0.78, 0.85 * k);
    }
  }
}

const DUST = '216,198,156';
/** The plumes on the screen follow the columns softly; worked out twice a second. */
interface Shown extends Plume { alpha: number }
interface Watch { looked: number; time: number; plumes: Plume[]; shown: Shown[] }
const watches = new WeakMap<Match, Watch>();
const LOOK = 0.5;
const SAME = 8;

/** The dust to draw now, faded in and out and moved along with its column. */
export function dustNow(m: Match): readonly Shown[] {
  if (!m.wind) return [];
  const w = watches.get(m) ?? { looked: -LOOK, time: m.time, plumes: [], shown: [] };
  watches.set(m, w);
  if (m.time - w.looked >= LOOK || m.time < w.looked) [w.looked, w.plumes] = [m.time, plumesOf(m)];
  const dt = Math.min(0.2, Math.max(0, m.time - w.time));
  w.time = m.time;
  const left = [...w.plumes];
  for (const s of w.shown) {
    const i = left.findIndex((p) => Math.hypot(p.x - s.x, p.y - s.y) < SAME);
    const p = i < 0 ? null : left.splice(i, 1)[0];
    s.alpha = Math.max(0, Math.min(1, s.alpha + (p ? dt * 0.7 : -dt * 0.5)));
    if (p) [s.x, s.y, s.n] = [s.x + (p.x - s.x) * dt * 2, s.y + (p.y - s.y) * dt * 2, s.n + (p.n - s.n) * dt];
  }
  w.shown = [...w.shown.filter((s) => s.alpha > 0 || w.plumes.some((p) => Math.hypot(p.x - s.x, p.y - s.y) < SAME)), ...left.map((p) => ({ ...p, alpha: 0 }))];
  return w.shown;
}

const PUFFS = 34;
/** A puff's own number in 0..1. */
const own = (i: number, salt: number): number => {
  const v = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

/** A pale leaning cloud over each marching group in the fog: it rises along the whole column and frays out downwind. */
export function drawDust(ctx: CanvasRenderingContext2D, m: Match, cam: Camera): void {
  const cell = CELL_PX * cam.zoom;
  const lean = (WIND_DIRS[m.wind?.dir ?? 0]?.[0] ?? 0) * (0.5 + 0.9 * (m.wind?.force ?? 0));
  for (const d of dustNow(m)) {
    const p = worldToScreen(cam, d.x, d.y);
    const big = Math.min(1.7, 0.8 + d.n / 16);
    if (p.x < -400 || p.x > 1680 || p.y < -100 || p.y > 1100) continue;
    for (let i = 0; i < PUFFS; i++) {
      const life = own(i, 1) + m.time * (0.035 + 0.02 * own(i, 2));
      const [k, round] = [life % 1, i + 40 * Math.floor(life)];
      const w = cell * big * (1.1 + 1.6 * own(round, 3) + 2.4 * k);
      const foot = (own(round, 4) - 0.5) * cell * big * 3.4 * (1 - 0.35 * k);
      const sway = Math.sin(i * 2.4 + m.time * 0.3) * cell * 0.35 * k;
      const x = p.x + foot + sway + lean * cell * (2.2 + 1.4 * own(round, 5)) * k * k;
      const y = p.y + (own(round, 6) - 0.5) * cell * big * 1.1 - cell * big * (2.6 + 2 * own(round, 7)) * k;
      puff(ctx, DUST, x, y, w, w * (0.55 + 0.2 * own(round, 8)), 0.19 * d.alpha * (1 - k) ** 1.1 * Math.min(1, k * 7));
    }
  }
}

/** The windsock's middle in the top bar, and how much room it takes from the purses. */
const VANE = { x: 34, y: 28, r: 19 } as const;
export const VANE_ROOM = 56;

/** One striped sock from the mast, toward where the wind blows to; limp without a wind. */
function sock(ctx: CanvasRenderingContext2D, b: Blow, time: number, colors: readonly [string, string], alpha: number): void {
  const [dx, dy] = WIND_DIRS[b.dir] ?? [0, 0];
  const calm = b.force === 0;
  const a = calm ? Math.PI / 2 + 0.25 * Math.sin(time) : Math.atan2(dy * DEPTH, dx) + 0.05 * b.force * Math.sin(time * 5);
  const long = calm ? 11 : b.force === 1 ? 16 : 20;
  ctx.save();
  ctx.translate(VANE.x - Math.cos(a) * long * 0.4, VANE.y - Math.sin(a) * long * 0.4);
  ctx.rotate(a);
  ctx.globalAlpha = alpha;
  for (let i = 0; i < 4; i++) {
    const [x0, x1] = [(i / 4) * long, ((i + 1) / 4) * long];
    const half = (x: number): number => 5.6 - 3 * (x / long);
    ctx.fillStyle = colors[i % 2 === 0 ? 0 : 1];
    ctx.beginPath();
    ctx.moveTo(x0, -half(x0));
    ctx.lineTo(x1, -half(x1));
    ctx.lineTo(x1, half(x1));
    ctx.lineTo(x0, half(x0));
    ctx.fill();
  }
  ctx.restore();
}

/** The windsock: where the wind blows to, two bars for its force, and in the last seconds the next one, paler. */
export function drawVane(ctx: CanvasRenderingContext2D, m: Match, time: number): void {
  const w = m.wind;
  if (!w) return;
  ctx.fillStyle = 'rgba(120,140,160,0.16)';
  ctx.strokeStyle = 'rgba(160,190,220,0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(VANE.x, VANE.y, VANE.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (w.next) sock(ctx, w.next, time, ['#ffd98a', '#fff4d8'], 0.3 + 0.2 * Math.sin(time * 4));
  sock(ctx, w, time, ['#ff8a3c', '#f4efe2'], 1);
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = w.force > i ? '#ff8a3c' : 'rgba(160,190,220,0.3)';
    ctx.fillRect(VANE.x + VANE.r + 4, VANE.y + 6 - i * 9, 4, 7);
  }
}
