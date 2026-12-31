import type { CritterKind } from '../../data/rts/critters';
import { critterAlpha, type Critter } from '../../game/rts/critters';
import { CELL_PX, DEPTH, worldToScreen, type Camera } from '../../game/rts/view';
import type { LandItem } from './land-look';

// The land's small life (doc 244), drawn in code: a few pixels each, so they are found on a second look. Those on the
// ground are sorted in with everything that stands, those in the air come over it.

type G = CanvasRenderingContext2D;
/** What a drawer gets: the ground point on the screen and the size of a cell there. */
type Look = (g: G, c: Critter, x: number, y: number, s: number) => void;

const TAU = Math.PI * 2;
const WINGS = ['#f2c14e', '#6fc3df', '#f4f1de', '#e07a5f', '#9b7ede'] as const;
const FEATHERS = ['#e4572e', '#f2c14e', '#3fa7d6', '#59cd90'] as const;
const one = (list: readonly string[], own: number): string => list[Math.floor(own * list.length) % list.length] ?? '#ffffff';

function oval(g: G, x: number, y: number, rx: number, ry: number, turn = 0): void {
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, TAU);
  g.fill();
}

const shade = (g: G, x: number, y: number, r: number): void => {
  g.fillStyle = 'rgba(20,14,10,0.28)';
  oval(g, x, y, r, r * 0.5);
};

/** Where it looks, on the screen. */
const facing = (c: Critter): number => Math.atan2(c.vy * DEPTH, c.vx || 0.001);

const lizard: Look = (g, c, x, y, s) => {
  const [a, k] = [facing(c), s * (0.075 + c.own * 0.03)];
  const wag = c.moving ? Math.sin(c.age * 38) * 0.5 : 0.15;
  shade(g, x, y + k * 0.25, k * 1.1);
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.strokeStyle = g.fillStyle = c.own > 0.5 ? '#7d6a45' : '#94754a';
  g.lineCap = 'round';
  g.lineWidth = k * 0.28;
  g.beginPath();
  g.moveTo(-k * 0.6, 0);
  g.quadraticCurveTo(-k * 1.3, k * wag, -k * 2.1, -k * wag * 0.7);
  g.stroke();
  g.lineWidth = k * 0.2;
  for (const [lx, ly] of [[0.45, 0.62], [0.45, -0.62], [-0.45, 0.62], [-0.45, -0.62]] as const) {
    g.beginPath();
    g.moveTo(lx * k, 0);
    g.lineTo((lx + wag * 0.5 * Math.sign(ly)) * k, ly * k);
    g.stroke();
  }
  oval(g, 0, 0, k * 0.85, k * 0.36);
  oval(g, k * 0.95, 0, k * 0.36, k * 0.27);
  g.restore();
};

const beetle: Look = (g, c, x, y, s) => {
  const k = s * 0.034;
  shade(g, x, y + k * 0.3, k * 1.3);
  g.fillStyle = '#1e1713';
  oval(g, x, y - k * 0.2, k * 1.15, k * 0.85, facing(c));
  g.fillStyle = 'rgba(200,190,220,0.5)';
  oval(g, x - k * 0.25, y - k * 0.55, k * 0.35, k * 0.18);
};

const tumbleweed: Look = (g, c, x, y, s) => {
  const r = s * (0.15 + c.own * 0.07);
  const up = Math.abs(Math.sin(c.age * 4.2 + c.own * 9)) * s * 0.13;
  g.fillStyle = `rgba(20,14,10,${0.16 * (1 - up / s)})`;
  oval(g, x + r * 0.4, y, r * 0.85, r * 0.36);
  g.save();
  g.translate(x, y - r * 0.9 - up);
  g.rotate(c.age * 5);
  for (let i = 0; i < 16; i++) { // bent twigs from the middle out, a few of them standing off
    const [turn, far] = [i * 2.4 + c.own * 5, r * (0.72 + ((i * 7) % 5) * 0.1)];
    g.strokeStyle = i % 3 ? '#7a5c34' : '#a98a55';
    g.lineWidth = Math.max(0.6, s * (i % 3 ? 0.012 : 0.008));
    g.beginPath();
    g.moveTo(Math.cos(turn + 2) * r * 0.3, Math.sin(turn + 2) * r * 0.3);
    g.quadraticCurveTo(Math.cos(turn - 0.9) * far, Math.sin(turn - 0.9) * far, Math.cos(turn) * far, Math.sin(turn) * far);
    g.quadraticCurveTo(Math.cos(turn + 0.5) * far, Math.sin(turn + 0.5) * far, Math.cos(turn + 1.1) * far * 0.6, Math.sin(turn + 1.1) * far * 0.6);
    g.stroke();
  }
  g.restore();
};

const dustdevil: Look = (g, c, x, y, s) => {
  for (let i = 0; i < 12; i++) {
    const h = i / 11;
    const sway = Math.sin(c.age * 2.1 + h * 3) * s * 0.16 * h;
    g.fillStyle = `rgba(214,178,128,${0.2 * (1 - h * 0.75)})`;
    oval(g, x + sway + Math.cos(c.age * 7 + i) * s * 0.03, y - h * s * 1.5, s * (0.09 + h * 0.24), s * (0.05 + h * 0.08));
  }
  g.fillStyle = 'rgba(120,88,54,0.7)';
  for (let i = 0; i < 7; i++) {
    const h = (c.age * 0.5 + i / 7) % 1;
    const a = c.age * 8 + i * 2.1;
    g.fillRect(x + Math.cos(a) * s * (0.08 + h * 0.22), y - h * s * 1.3 + Math.sin(a) * s * 0.05, s * 0.022, s * 0.022);
  }
};

/** A butterfly from above: two pairs of rounded wings on a dark body, `flap` 0 (shut) … 1 (spread). */
function wings(g: G, x: number, y: number, span: number, turn: number, flap: number): void {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  for (const side of [1, -1]) {
    oval(g, span * 0.2, side * span * 0.52 * flap, span * 0.36, span * 0.5 * flap, side * 0.35);
    oval(g, -span * 0.34, side * span * 0.36 * flap, span * 0.28, span * 0.36 * flap, side * -0.3);
  }
  g.fillStyle = '#2a211b';
  oval(g, 0, 0, span * 0.46, span * 0.1);
  g.restore();
}

/** Half a bird's wing outline, forward and sideways of its middle, a wing's length each way: the front edge out to the
 * tip, the spread feathers, the back edge home. */
const WING: readonly (readonly [number, number])[] = [
  [0.15, 0.04], [0.24, 0.3], [0.2, 0.58], [0.06, 1], [0.0, 0.88], [-0.08, 0.93], [-0.08, 0.78], [-0.17, 0.8], [-0.13, 0.62], [-0.2, 0.34], [-0.15, 0.05],
];

/** A bird from above: wings with spread feathers, a head, a fanned tail; `flap` as for `wings`. */
function birdShape(g: G, x: number, y: number, span: number, turn: number, flap: number): void {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.beginPath();
  for (const side of [1, -1]) {
    WING.forEach(([f, o], i) => (i ? g.lineTo(f * span, o * span * flap * side) : g.moveTo(f * span, o * span * flap * side)));
    g.closePath();
  }
  g.moveTo(-span * 0.15, 0);
  g.lineTo(-span * 0.5, span * 0.14);
  g.lineTo(-span * 0.54, 0);
  g.lineTo(-span * 0.5, -span * 0.14);
  g.closePath();
  g.fill();
  oval(g, 0, 0, span * 0.3, span * 0.085);
  oval(g, span * 0.31, 0, span * 0.08, span * 0.06);
  g.restore();
}

/** Its place on its circle high above the ground point. */
const circling = (c: Critter): { dx: number; dy: number; turn: number } => {
  const a = c.age * 0.32 + c.own * TAU;
  return { dx: Math.cos(a) * 3.4, dy: Math.sin(a) * 2.6, turn: Math.atan2(Math.cos(a) * 2.6 * DEPTH, -Math.sin(a) * 3.4) };
};

const raptor: Look = (g, c, x, y, s) => {
  const o = circling(c);
  g.fillStyle = '#3d2c20';
  birdShape(g, x + o.dx * s, y + o.dy * s * DEPTH - s * 2.6, s * 0.27, o.turn, 0.94 + Math.sin(c.age * 1.7) * 0.06);
};

const flies: Look = (g, c, x, y, s) => {
  g.fillStyle = 'rgba(16,12,10,0.85)';
  for (let i = 0; i < 7; i++) {
    const a = c.age * (3 + (i % 3)) + i * 1.9 + c.own * 9;
    g.fillRect(x + Math.cos(a) * s * 0.2 + Math.sin(a * 2.3) * s * 0.07, y - s * (0.3 + 0.1 * Math.sin(a * 1.7)), Math.max(1, s * 0.02), Math.max(1, s * 0.02));
  }
};

const midges: Look = (g, c, x, y, s) => {
  g.fillStyle = 'rgba(232,236,204,0.55)';
  for (let i = 0; i < 16; i++) {
    const a = c.age * (1.1 + (i % 5) * 0.4) + i * 2.4;
    const d = s * (0.1 + (i % 4) * 0.055);
    g.fillRect(x + Math.cos(a) * d, y - s * 0.62 + Math.sin(a * 1.3) * d * 0.8, Math.max(1, s * 0.014), Math.max(1, s * 0.014));
  }
};

const firefly: Look = (g, c, x, y, s) => {
  const glow = Math.max(0, Math.sin(c.age * 1.6 + c.own * 7)) ** 2;
  const px = x + Math.sin(c.age * 0.7 + c.own * 5) * s * 0.3;
  const py = y - s * (0.45 + 0.2 * Math.sin(c.age * 0.9 + c.own * 3));
  g.fillStyle = `rgba(190,255,110,${0.18 * glow})`;
  oval(g, px, py, s * 0.09, s * 0.09);
  g.fillStyle = `rgba(236,255,170,${0.25 + 0.75 * glow})`;
  oval(g, px, py, Math.max(0.7, s * 0.018), Math.max(0.7, s * 0.018));
};

const butterfly: Look = (g, c, x, y, s) => {
  const py = y - s * (0.42 + 0.14 * Math.sin(c.age * 2.6 + c.own * 6));
  shade(g, x, y, s * 0.035);
  g.fillStyle = one(WINGS, c.own);
  wings(g, x, py, s * 0.085, facing(c), 0.25 + 0.75 * Math.abs(Math.sin(c.age * 11 + c.own * 5)));
};

const frog: Look = (g, c, x, y, s) => {
  const k = s * 0.055;
  const up = c.moving ? Math.sin(Math.min(1, c.turn / 0.28) * Math.PI) * s * 0.17 : 0;
  shade(g, x, y, k * 1.2);
  g.fillStyle = c.own > 0.6 ? '#b7772f' : '#5f8f35';
  oval(g, x - k * 0.7, y - up, k * 0.5, k * 0.45);
  oval(g, x + k * 0.7, y - up, k * 0.5, k * 0.45);
  oval(g, x, y - up - k * 0.35, k, k * 0.75);
  g.fillStyle = '#161a10';
  g.fillRect(x - k * 0.55, y - up - k * 1.05, k * 0.3, k * 0.3);
  g.fillRect(x + k * 0.3, y - up - k * 1.05, k * 0.3, k * 0.3);
};

/** A grasshopper: a green-brown dash that jumps in an arc. */
const hopper: Look = (g, c, x, y, s) => {
  const k = s * 0.03;
  const up = c.moving ? Math.sin(Math.min(1, c.turn / 0.26) * Math.PI) * s * 0.26 : 0;
  const d = c.vx < 0 ? -1 : 1;
  shade(g, x, y, k);
  g.fillStyle = c.own > 0.5 ? '#8b8a3e' : '#6f7a34';
  oval(g, x, y - up - k * 0.5, k * 1.3, k * 0.5, -0.2 * d);
  g.strokeStyle = '#4c4a26';
  g.lineWidth = Math.max(0.6, k * 0.3);
  g.beginPath();
  g.moveTo(x - d * k * 0.3, y - up - k * 0.4);
  g.lineTo(x - d * k * 0.95, y - up - k * 1.35);
  g.lineTo(x - d * k * 1.35, y - up + k * 0.15);
  g.stroke();
};

/** A hare: sits up with its ears raised, or runs in long bounds. */
const hare: Look = (g, c, x, y, s) => {
  const k = s * (0.075 + c.own * 0.015);
  const d = c.vx < 0 ? -1 : 1;
  const leap = c.moving ? Math.abs(Math.sin(c.age * 11)) : 0;
  const [px, py] = [x, y - k * 0.7 - leap * k * 1.1];
  shade(g, x, y, k * 1.2);
  g.fillStyle = c.own > 0.5 ? '#8a7350' : '#776446';
  oval(g, px, py, k * (c.moving ? 1.3 : 0.85), k * (c.moving ? 0.55 : 0.8), c.moving ? -0.15 * d : 0.3 * d);
  oval(g, px + d * k * (c.moving ? 1.35 : 0.65), py - k * (c.moving ? 0.35 : 0.85), k * 0.46, k * 0.38);
  for (const e of [0, 0.26]) oval(g, px + d * k * (c.moving ? 0.85 - e : 0.55 - e), py - k * (c.moving ? 0.75 : 1.6), k * 0.13, k * 0.55, c.moving ? -1.1 * d : 0.1 * d);
  g.fillStyle = '#e6dcc4';
  oval(g, px - d * k * (c.moving ? 1.25 : 0.8), py + k * 0.05, k * 0.26, k * 0.26);
};

const ring: Look = (g, c, x, y, s) => {
  const t = c.age / (c.age + c.left);
  g.lineWidth = Math.max(0.7, s * 0.014);
  for (const d of [0, 0.25]) {
    const r = Math.max(0, t - d) * s * 0.42;
    if (r <= 0) continue;
    g.strokeStyle = `rgba(214,232,222,${0.5 * (1 - t)})`;
    g.beginPath();
    g.ellipse(x, y, r, r * DEPTH, 0, 0, TAU);
    g.stroke();
  }
};

const bird: Look = (g, c, x, y, s) => {
  const up = s * (0.5 + c.age * (0.9 + c.own * 0.4));
  shade(g, x, y, s * 0.05);
  g.fillStyle = one(FEATHERS, c.own);
  birdShape(g, x, y - up, s * 0.13, facing(c), 0.3 + 0.7 * Math.abs(Math.sin(c.age * 13 + c.own * 6)));
};

/** Small and brown, straight up out of the grass. */
const lark: Look = (g, c, x, y, s) => {
  const up = s * (0.3 + c.age * (1.2 + c.own * 0.5));
  shade(g, x, y, s * 0.035);
  g.fillStyle = c.own > 0.5 ? '#6e5a3c' : '#84704c';
  birdShape(g, x, y - up, s * 0.085, facing(c), 0.25 + 0.75 * Math.abs(Math.sin(c.age * 17 + c.own * 6)));
};

const LOOKS: Readonly<Record<CritterKind, Look>> = {
  lizard, beetle, tumbleweed, dustdevil, raptor, flies, butterfly, midges, firefly, frog, ring, bird, hopper, hare, lark,
};
/** Those that fly over whatever stands there. */
const HIGH: ReadonlySet<CritterKind> = new Set<CritterKind>(['raptor', 'bird', 'lark', 'dustdevil']);

/** Every one on the screen as an item of the ground order. */
export function critterItems(ctx: G, cam: Camera, list: readonly Critter[], out: LandItem[]): void {
  const s = CELL_PX * cam.zoom;
  for (const c of list) {
    const draw = (): void => {
      const p = worldToScreen(cam, c.x, c.y);
      ctx.globalAlpha = critterAlpha(c);
      LOOKS[c.kind](ctx, c, p.x, p.y, s);
      ctx.globalAlpha = 1;
    };
    // the bird of prey's shadow goes round under it, into the match's shadow layer
    const shadow = c.kind !== 'raptor' ? undefined : (g: G): void => {
      const [p, o] = [worldToScreen(cam, c.x, c.y), circling(c)];
      g.fillStyle = `rgba(0,0,0,${0.55 * critterAlpha(c)})`;
      birdShape(g, p.x + (o.dx + 1.3) * s, p.y + (o.dy + 0.6) * s * DEPTH, s * 0.24, o.turn, 0.95);
    };
    out.push({ y: HIGH.has(c.kind) ? c.y + 2000 : c.y, draw, shadow });
  }
}
