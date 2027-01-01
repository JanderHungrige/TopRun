import type { ReelAir } from '../../data/rts/reels';
import { WINDOW } from '../../game/intro';

// What moves over the Frontier Reel's key frames (doc 221), on their own coarse grid: dust and blown sand, scraps of
// paper over a parade, rain, straw on the wind, snow, and the light of fires and engines, which flickers and throws sparks.

type Ctx = CanvasRenderingContext2D;
type Cam = { x: number; y: number };

const PX = WINDOW.scale;
const W = 1280;

const hash = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const snap = (v: number): number => Math.round(v / PX) * PX;
const wrap = (v: number, n: number): number => ((v % n) + n) % n;

/** Specks of dust hanging in the light and drifting along. */
function drawDust(ctx: Ctx, cam: Cam, t: number): void {
  for (let i = 0; i < 70; i++) {
    const near = 0.4 + hash(i * 5) * 0.6;
    const x = wrap(hash(i) * W + t * 46 * near - cam.x * PX * near, W + 40) - 20;
    const y = 180 + hash(i * 3) * 520 + Math.sin(t * 0.7 + i) * 14;
    ctx.fillStyle = `rgba(255,226,178,${(0.12 + 0.3 * near * hash(i * 7)).toFixed(2)})`;
    ctx.fillRect(snap(x), snap(y), near > 0.85 ? PX * 2 : PX, PX);
  }
}

/** Sand blown low over the ground: long thin streaks that come in gusts. */
function drawSand(ctx: Ctx, t: number): void {
  const gust = 0.55 + 0.45 * Math.sin(t * 0.9) * Math.sin(t * 0.37 + 1);
  for (let i = 0; i < 64; i++) {
    const speed = 180 + hash(i * 5) * 260;
    const x = wrap(hash(i) * W + t * speed, W + 160) - 80;
    const y = 330 + hash(i * 3) ** 0.7 * 380 + Math.sin(t * 1.3 + i * 2) * 10;
    ctx.fillStyle = `rgba(236,206,170,${(0.26 * gust * (0.4 + 0.6 * hash(i * 7))).toFixed(3)})`;
    ctx.fillRect(snap(x), snap(y), PX * (2 + Math.floor(hash(i * 11) * 7)), PX);
  }
}

/** Straw and chaff on the wind, coming in gusts: short pale stalks that turn over as they fly. */
function drawChaff(ctx: Ctx, t: number): void {
  const gust = 0.6 + 0.4 * Math.sin(t * 0.7) * Math.sin(t * 0.31 + 2);
  for (let i = 0; i < 58; i++) {
    const near = 0.4 + hash(i * 5) * 0.6;
    const x = wrap(hash(i) * W + t * (170 + 210 * hash(i * 9)) * near, W + 80) - 40;
    const y = 150 + hash(i * 3) * 550 + Math.sin(t * 2.1 * near + i * 1.9) * 22;
    const lying = Math.sin(t * 7 * near + i) > -0.2;
    ctx.fillStyle = `rgba(232,214,150,${(0.5 * gust * near * (0.35 + 0.65 * hash(i * 7))).toFixed(2)})`;
    ctx.fillRect(snap(x), snap(y), lying ? PX * 3 : PX, lying ? PX : PX * 2);
  }
}

/** Snow: big slow flakes in front, small quick ones far off, all swaying down aslant. */
function drawSnow(ctx: Ctx, t: number): void {
  for (let i = 0; i < 130; i++) {
    const near = 0.35 + hash(i * 5) * 0.65;
    const y = wrap(hash(i * 3) * 800 + t * (60 + 90 * near), 780) - 30;
    const x = wrap(hash(i) * (W + 120) + t * 46 * near + Math.sin(t * 0.9 * near + i * 1.3) * 26, W + 120) - 60;
    ctx.fillStyle = `rgba(246,250,255,${(0.22 + 0.6 * near * hash(i * 7)).toFixed(2)})`;
    ctx.fillRect(snap(x), snap(y), near > 0.84 ? PX * 2 : PX, near > 0.84 ? PX * 2 : PX);
  }
}

/** Rain falling aslant in three depths, its drops springing up again where they hit the water and the mud. */
function drawRain(ctx: Ctx, t: number): void {
  for (let i = 0; i < 120; i++) {
    const near = 0.45 + hash(i * 5) * 0.55;
    const y = wrap(hash(i * 3) * 800 + t * 980 * near, 800) - 40;
    const x = wrap(hash(i) * (W + 200) - y * 0.16, W + 200) - 100;
    ctx.fillStyle = `rgba(196,214,222,${(0.1 + 0.2 * near * hash(i * 7)).toFixed(2)})`;
    for (let k = 0; k < Math.round(3 + near * 4); k++) ctx.fillRect(snap(x - k), snap(y + k * PX), PX, PX);
  }
  const beat = Math.floor(t * 10);
  for (let i = 0; i < 26; i++) {
    const [x, y] = [hash(i * 13 + beat) * W, 470 + hash(i * 17 + beat) * 240];
    ctx.fillStyle = 'rgba(210,222,226,0.3)';
    ctx.fillRect(snap(x), snap(y), PX * 2, PX);
  }
}

/** Scraps of paper tumbling down over the crowd. */
function drawPaper(ctx: Ctx, t: number): void {
  for (let i = 0; i < 54; i++) {
    const near = 0.5 + hash(i * 5) * 0.5;
    const y = wrap(hash(i * 3) * 800 + t * 70 * near, 780) - 30;
    const x = wrap(hash(i) * W + Math.sin(t * 1.1 + i * 1.7) * 36 + t * 14, W);
    const turned = Math.sin(t * 5 * near + i) > 0;
    const size = near > 0.8 ? PX * 2 : PX;
    ctx.fillStyle = turned ? 'rgba(246,236,214,0.9)' : 'rgba(196,164,132,0.85)';
    ctx.fillRect(snap(x), snap(y), size + PX * (turned ? 1 : 0), size);
  }
}

/** A disc of light in whole art px. */
function disc(ctx: Ctx, cx: number, cy: number, r: number): void {
  for (let dy = -r; dy <= r; dy++) {
    const half = Math.round(Math.sqrt(r * r - dy * dy));
    ctx.fillRect(cx - half * PX, cy + dy * PX, half * 2 * PX, PX);
  }
}

/** A fire's or an engine's light: it flickers, and sparks rise from it. */
function drawFire(ctx: Ctx, fire: ReelAir['fires'][number], cam: Cam, t: number, seed: number): void {
  const [cx, cy] = [Math.round(fire[0] - cam.x) * PX, Math.round(fire[1] - cam.y) * PX];
  const beat = Math.floor(t * 11);
  const blaze = 0.4 + 0.6 * hash(beat * 3 + seed);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const [share, light] of [[1, 0.05], [0.62, 0.08], [0.3, 0.14]] as const) {
    ctx.fillStyle = `rgba(255,150,60,${(light * blaze).toFixed(3)})`;
    disc(ctx, cx, cy, Math.max(1, Math.round(fire[2] * share)));
  }
  ctx.restore();
  for (let i = 0; i < 9; i++) {
    const life = wrap(hash(i + seed) + t * (0.35 + hash(i * 3) * 0.4), 1);
    const x = cx + (hash(i * 7 + seed) - 0.5) * fire[2] * PX + Math.sin(t * 3 + i) * PX * 2 * life;
    ctx.fillStyle = `rgba(255,${Math.round(210 - 110 * life)},90,${(0.9 * (1 - life)).toFixed(2)})`;
    ctx.fillRect(snap(x), snap(cy - life * fire[2] * PX * 1.7), PX, PX);
  }
}

/** Everything that moves over a shot whose window stands at `cam`. */
export function drawReelAir(ctx: Ctx, a: ReelAir, cam: Cam, t: number): void {
  a.fires.forEach((f, i) => drawFire(ctx, f, cam, t, i * 31));
  switch (a.drift) {
    case 'dust': return drawDust(ctx, cam, t);
    case 'sand': return drawSand(ctx, t);
    case 'paper': return drawPaper(ctx, t);
    case 'rain': return drawRain(ctx, t);
    case 'chaff': return drawChaff(ctx, t);
    case 'snow': return drawSnow(ctx, t);
    case 'none': return;
    default: throw new Error(`unhandled: ${a.drift satisfies never}`);
  }
}
