import type { World } from '../../data/rts/match-map';
import { frontAt, tailAt, thickness } from '../../game/rts/ground-storm';
import { CELL_PX, DEPTH, type Camera } from '../../game/rts/view';
import { drawRainOnGround, drawSandGrains } from './storm-bits';

// The weather that wipes the ground (doc 248): over the desert a sandstorm, over the jungle a cloudburst, over the snow a whiteout. It comes in from
// the west and leaves to the east. Its body — the light, the clouds, the driven sand or the rain — is put together at half
// size on a canvas of its own, cut to where the storm stands, and laid over the battlefield under the fog and the HUD.

type Ctx = CanvasRenderingContext2D;
type Rgb = readonly [number, number, number];
const [W, H] = [640, 360];
/** How soft its edges are, and how far its middle line starts outside the screen (half-size pixels). */
const EDGE = 150;
const BILLOWS = 64;

interface Weather {
  light: string;
  cloud: { tone: Rgb; alpha: number; speed: number };
  wall: { deep: Rgb; lit: Rgb; alpha: number };
  streaks: { tone: Rgb; alpha: number; speed: number; fall: number };
}
const WEATHER: Readonly<Record<World, Weather>> = {
  desert: {
    light: 'rgba(188,132,72,0.36)',
    cloud: { tone: [222, 178, 118], alpha: 0.44, speed: 430 },
    wall: { deep: [128, 80, 42], lit: [236, 194, 134], alpha: 0.78 },
    streaks: { tone: [255, 230, 186], alpha: 0.42, speed: 1050, fall: 60 },
  },
  jungle: {
    light: 'rgba(30,46,56,0.44)',
    cloud: { tone: [126, 146, 150], alpha: 0.19, speed: 150 },
    wall: { deep: [52, 68, 76], lit: [128, 148, 152], alpha: 0.42 },
    streaks: { tone: [206, 226, 234], alpha: 0.55, speed: 210, fall: 1350 },
  },
  steppe: {
    light: 'rgba(92,86,70,0.4)',
    cloud: { tone: [170, 158, 128], alpha: 0.4, speed: 520 },
    wall: { deep: [62, 54, 44], lit: [184, 170, 134], alpha: 0.72 },
    streaks: { tone: [226, 210, 158], alpha: 0.5, speed: 1200, fall: 110 },
  },
  winter: {
    light: 'rgba(168,182,204,0.42)',
    cloud: { tone: [226, 234, 244], alpha: 0.42, speed: 460 },
    wall: { deep: [132, 148, 172], lit: [240, 245, 250], alpha: 0.74 },
    streaks: { tone: [250, 252, 255], alpha: 0.6, speed: 980, fall: 240 },
  },
};

const rgba = (c: Rgb, a: number): string => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
/** A number from 0 to 1 fixed by n. */
export const fixed = (n: number): number => (((Math.sin(n * 12.9898 + 4.1) * 43758.5453) % 1) + 1) % 1;
const wrap = (x: number, n: number): number => ((x % n) + n) % n;

function canvas(w: number, h: number): Ctx | null {
  const c = document.createElement('canvas');
  [c.width, c.height] = [w, h];
  return c.getContext('2d');
}

function puff(tone: Rgb): HTMLCanvasElement | null {
  const g = canvas(128, 128);
  if (!g) return null;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [at, a] of [[0, 0.95], [0.45, 0.62], [0.75, 0.2], [1, 0]] as const) r.addColorStop(at, rgba(tone, a));
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return g.canvas;
}

/** A tile of torn cloud that repeats both ways. */
function cloudTile(tone: Rgb): HTMLCanvasElement | null {
  const [g, p] = [canvas(W, H), puff(tone)];
  if (!g || !p) return null;
  for (let i = 0; i < 46; i++) {
    const [w, h] = [150 + fixed(i) * 260, 34 + fixed(i + 50) * 74];
    const [x, y] = [fixed(i + 100) * W, fixed(i + 150) * H];
    g.globalAlpha = 0.18 + fixed(i + 200) * 0.3;
    for (const ox of [0, -W]) for (const oy of [0, -H]) g.drawImage(p, x + ox, y + oy, w, h);
  }
  return g.canvas;
}

/** A tile of driven sand (level) or rain (falling), along the way it moves. */
function streakTile(w: Weather['streaks']): HTMLCanvasElement | null {
  const g = canvas(W, H);
  if (!g) return null;
  const rain = w.fall > w.speed;
  const len = Math.hypot(w.speed, w.fall);
  const [dx, dy] = [w.speed / len, w.fall / len];
  g.lineCap = 'round';
  for (let i = 0; i < (rain ? 210 : 150); i++) {
    const l = rain ? 16 + fixed(i) * 26 : 40 + fixed(i) * 190;
    const [x, y] = [fixed(i + 300) * W, fixed(i + 600) * H];
    g.lineWidth = rain ? 0.7 + fixed(i + 900) * 0.7 : 0.6 + fixed(i + 900) * 1.9;
    for (const ox of [0, -W]) for (const oy of [0, -H]) {
      const [x0, y0] = [x + ox, y + oy];
      const f = g.createLinearGradient(x0, y0, x0 + dx * l, y0 + dy * l);
      const a = 0.25 + fixed(i + 1200) * 0.6;
      for (const [at, k] of [[0, 0], [0.7, a], [1, 0]] as const) f.addColorStop(at, rgba(w.tone, k));
      g.strokeStyle = f;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x0 + dx * l, y0 + dy * l);
      g.stroke();
    }
  }
  return g.canvas;
}

class StormLayer {
  private readonly body: Ctx | null;
  private readonly look: Weather;
  private readonly clouds: HTMLCanvasElement | null;
  private readonly streaks: HTMLCanvasElement | null;
  private readonly deep: HTMLCanvasElement | null;
  private readonly lit: HTMLCanvasElement | null;

  constructor(private readonly world: World) {
    this.look = WEATHER[world];
    this.body = canvas(W, H);
    this.clouds = cloudTile(this.look.cloud.tone);
    this.streaks = streakTile(this.look.streaks);
    [this.deep, this.lit] = [puff(this.look.wall.deep), puff(this.look.wall.lit)];
  }

  /** Lays a tile over the whole body, moved by (x, y) and `k` times its size. */
  private lay(g: Ctx, tile: HTMLCanvasElement | null, x: number, y: number, k: number, alpha: number): void {
    if (!tile) return;
    const [w, h] = [W * k, H * k];
    g.globalAlpha = alpha;
    for (let py = wrap(y, h) - h; py < H; py += h) for (let px = wrap(x, w) - w; px < W; px += w) g.drawImage(tile, px, py, w, h);
    g.globalAlpha = 1;
  }

  /** Cuts the body to where the storm stands: between its tail and its front. */
  private cut(g: Ctx, tail: number, front: number): void {
    const m = g.createLinearGradient(-EDGE, 0, W + EDGE, 0);
    const at = (x: number): number => Math.max(0, Math.min(1, (x + EDGE) / (W + 2 * EDGE)));
    m.addColorStop(at(tail - EDGE / 2), tail <= -EDGE ? '#000' : 'rgba(0,0,0,0)');
    m.addColorStop(at(tail + EDGE / 2), '#000');
    m.addColorStop(at(front - EDGE / 2), '#000');
    m.addColorStop(at(front + EDGE / 2), front >= W + EDGE ? '#000' : 'rgba(0,0,0,0)');
    g.globalCompositeOperation = 'destination-in';
    g.fillStyle = m;
    g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'source-over';
  }

  /** The wall it pushes ahead: billows boiling up along its front, dark below, lit on top. */
  private wall(g: Ctx, x: number, time: number): void {
    if (!this.deep || !this.lit || x > W + EDGE) return;
    for (let i = 0; i < BILLOWS; i++) {
      const y = ((i * 0.618 + 0.1) % 1) * (H + 60) - 30;
      const swell = Math.sin(time * 3.4 + i * 1.9);
      const back = 1 - i / BILLOWS; // the last ones drawn are the small ones out in front
      const r = 20 + back * 62 + fixed(i + 7) * 22 + swell * 5;
      const cx = x + 26 - back * 130 - fixed(i + 40) * 26 + Math.sin(y * 0.03 + time * 1.6) * 20;
      g.globalAlpha = this.look.wall.alpha;
      g.drawImage(this.deep, cx - r * 0.9, y - r * 0.6, r * 2.1, r * 1.6);
      g.globalAlpha = this.look.wall.alpha;
      g.drawImage(this.lit, cx - r * 0.8, y - r * 0.9 + swell * 3, r * 1.3, r * 1.1);
    }
    g.globalAlpha = 1;
  }

  draw(ctx: Ctx, cam: Camera, age: number): void {
    const g = this.body;
    if (!g) return;
    const { cloud, streaks, light } = this.look;
    const [front, tail] = [frontAt(age), tailAt(age)].map((k) => -EDGE + k * (W + 2 * EDGE)) as [number, number];
    const [ox, oy] = [cam.x * CELL_PX * cam.zoom * 0.5, cam.y * CELL_PX * DEPTH * cam.zoom * 0.5]; // it stays put when the camera moves
    g.clearRect(0, 0, W, H);
    g.fillStyle = light;
    g.fillRect(0, 0, W, H);
    this.lay(g, this.clouds, age * cloud.speed - ox, Math.sin(age * 0.9) * 14 - oy, 1, cloud.alpha);
    this.lay(g, this.clouds, age * cloud.speed * 1.7 - ox, 130 - oy, 1.7, cloud.alpha * 0.7);
    this.lay(g, this.streaks, age * streaks.speed - ox, age * streaks.fall - oy, 1, streaks.alpha);
    this.lay(g, this.streaks, age * streaks.speed * 1.5 - ox, age * streaks.fall * 1.5 + 90 - oy, 1.5, streaks.alpha * 0.8);
    this.cut(g, tail, front);
    if (age < 2) this.wall(g, front, age);
    ctx.drawImage(g.canvas, 0, 0, 1280, 720);
    if (this.world === 'jungle') drawRainOnGround(ctx, age, thickness(age));
    else drawSandGrains(ctx, age, tail * 2, front * 2, this.world === 'steppe');
  }
}

/** The pictures of the storm that blows, made when it starts and let go when it is over. */
let blowing: { world: World; layer: StormLayer } | null = null;

/** Draws the storm of a world `age` seconds after it began; nothing in calm weather (null). */
export function drawStorm(ctx: Ctx, world: World, cam: Camera, age: number | null): void {
  if (age === null) {
    blowing = null;
    return;
  }
  if (blowing?.world !== world) blowing = { world, layer: new StormLayer(world) };
  blowing.layer.draw(ctx, cam, age);
}
