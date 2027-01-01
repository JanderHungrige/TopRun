import type { GaitKind } from '../../data/rts/gaits';

// The marks pressed into the ground (docs 122, 132, 236), painted once each: a tread's cleats, a tyre's rut, a boot's
// sole, a claw's scratches, a giant's foot, a shell crater, a building's scorch, and a dab of trodden earth in the
// world's tone. All face north and are drawn at PX layer pixels a cell.

export const CRATER = 0.42; // cells: a shell crater's radius
/** A stamp's width and length in cells. */
export const STAMP_SIZE: Readonly<Record<GaitKind, readonly [number, number]>> = {
  tread: [0.17, 0.17], wheel: [0.07, 0.18], boot: [0.055, 0.1], claw: [0.12, 0.13], stomp: [0.3, 0.34],
};

type Rgb = readonly [number, number, number];

function canvas(w: number, h: number, paint: (g: CanvasRenderingContext2D, w: number, h: number) => void): HTMLCanvasElement {
  const c = document.createElement('canvas');
  [c.width, c.height] = [Math.max(2, Math.ceil(w)), Math.max(2, Math.ceil(h))];
  const g = c.getContext('2d');
  if (g) paint(g, c.width, c.height);
  return c;
}

/** A dark, slightly sunken patch with the track's cleats across it and a faint bright rim. */
function tread(g: CanvasRenderingContext2D, w: number, h: number): void {
  g.fillStyle = 'rgba(62,40,22,0.17)';
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(48,30,16,0.24)';
  const n = 3;
  for (let i = 0; i < n; i++) g.fillRect(w * 0.08, (h * (i + 0.25)) / n, w * 0.84, (h / n) * 0.5);
  g.fillStyle = 'rgba(255,236,200,0.09)';
  g.fillRect(0, 0, Math.max(1, w * 0.08), h);
}

/** A tyre's narrow rut with its lugs. */
function wheel(g: CanvasRenderingContext2D, w: number, h: number): void {
  g.fillStyle = 'rgba(56,36,20,0.22)';
  g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(40,25,14,0.24)';
  for (let i = 0; i < 4; i++) g.fillRect(i % 2 ? w * 0.5 : 0, (h * i) / 4, w * 0.5, h / 8);
  g.fillStyle = 'rgba(255,236,200,0.1)';
  g.fillRect(w * 0.88, 0, w * 0.12, h);
}

/** A boot: the sole and the heel. */
function boot(g: CanvasRenderingContext2D, w: number, h: number): void {
  g.fillStyle = 'rgba(46,28,15,0.4)';
  g.beginPath();
  g.ellipse(w / 2, h * 0.32, w * 0.44, h * 0.3, 0, 0, Math.PI * 2);
  g.ellipse(w / 2, h * 0.82, w * 0.34, h * 0.16, 0, 0, Math.PI * 2);
  g.fill();
}

/** Three scratches spread like toes. */
function claw(g: CanvasRenderingContext2D, w: number, h: number): void {
  g.strokeStyle = 'rgba(44,26,16,0.4)';
  g.lineWidth = Math.max(1, w * 0.14);
  g.lineCap = 'round';
  g.beginPath();
  for (const k of [-1, 0, 1]) {
    g.moveTo(w * (0.5 + k * 0.1), h * 0.85);
    g.lineTo(w * (0.5 + k * 0.34), h * (0.14 + Math.abs(k) * 0.1));
  }
  g.stroke();
}

/** A heavy foot: a dent with a raised rim and three toes. */
function stomp(g: CanvasRenderingContext2D, w: number, h: number): void {
  g.fillStyle = 'rgba(255,232,190,0.12)';
  g.beginPath();
  g.ellipse(w / 2, h * 0.58, w * 0.5, h * 0.42, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(44,27,15,0.38)';
  g.beginPath();
  g.ellipse(w / 2, h * 0.6, w * 0.38, h * 0.32, 0, 0, Math.PI * 2);
  for (const k of [-1, 0, 1]) {
    g.moveTo(w * (0.5 + k * 0.3), h * 0.2);
    g.ellipse(w * (0.5 + k * 0.28), h * (0.2 + Math.abs(k) * 0.06), w * 0.1, h * 0.14, k * 0.35, 0, Math.PI * 2);
  }
  g.fill();
}

const PAINT: Readonly<Record<GaitKind, (g: CanvasRenderingContext2D, w: number, h: number) => void>> = { tread, wheel, boot, claw, stomp };

/** The same press in snow: what is dark in earth is a blue shadow there, the bright rim is white, and both stand out more. */
const HOLLOW: Rgb = [74, 92, 124];
function chill(g: CanvasRenderingContext2D, w: number, h: number): void {
  const d = g.getImageData(0, 0, w, h);
  for (let i = 0; i < d.data.length; i += 4) {
    const [r, gr, b] = d.data[i]! < 128 ? HOLLOW : ([246, 250, 255] as const);
    [d.data[i], d.data[i + 1], d.data[i + 2], d.data[i + 3]] = [r, gr, b, Math.min(255, d.data[i + 3]! * 1.25)];
  }
  g.putImageData(d, 0, 0);
}

export function gaitStamps(px: number, snow = false): Readonly<Record<GaitKind, HTMLCanvasElement>> {
  const make = (k: GaitKind): HTMLCanvasElement => canvas(STAMP_SIZE[k][0] * px, STAMP_SIZE[k][1] * px, (g, w, h) => {
    PAINT[k](g, w, h);
    if (snow) chill(g, w, h);
  });
  return { tread: make('tread'), wheel: make('wheel'), boot: make('boot'), claw: make('claw'), stomp: make('stomp') };
}

function radial(g: CanvasRenderingContext2D, s: number, stops: readonly (readonly [number, string])[]): void {
  const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  for (const [at, col] of stops) grad.addColorStop(at, col);
  g.fillStyle = grad;
  g.fillRect(0, 0, s, s);
}

/** A shell crater: a dark bowl with a lighter thrown-up rim. */
export const craterStamp = (px: number): HTMLCanvasElement => canvas(CRATER * 2 * px, CRATER * 2 * px, (g, s) => radial(g, s, [
  [0, 'rgba(30,18,10,0.7)'], [0.55, 'rgba(52,34,20,0.5)'], [0.78, 'rgba(210,180,130,0.22)'], [1, 'rgba(210,180,130,0)'],
]));

/** Scorched ground: soot, darkest in the middle, ragged at the edge. */
export const scorchStamp = (px: number): HTMLCanvasElement => canvas(2 * px, 2 * px, (g, s) => {
  radial(g, s, [[0, 'rgba(12,8,6,0.75)'], [0.6, 'rgba(25,16,10,0.45)'], [1, 'rgba(25,16,10,0)']]);
  g.fillStyle = 'rgba(10,6,4,0.35)';
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    g.beginPath();
    g.arc(s / 2 + Math.cos(a) * s * 0.3, s / 2 + Math.sin(a) * s * 0.3, s * (0.06 + (i % 3) * 0.03), 0, Math.PI * 2);
    g.fill();
  }
});

/** Trodden earth: an uneven dab in the world's own tone. It ends fairly sharply: very faint paint loses its colour as the
 * layer fades. */
export const earthStamp = (px: number, foot: Rgb): HTMLCanvasElement => canvas(1.5 * px, 1.5 * px, (g, s) => {
  const c = (a: number): string => `rgba(${foot.join()},${a})`;
  for (const [x, y, r, a] of [[0.5, 0.5, 0.4, 0.1], [0.36, 0.42, 0.26, 0.07], [0.64, 0.58, 0.28, 0.07], [0.56, 0.3, 0.2, 0.05]] as const) {
    const grad = g.createRadialGradient(s * x, s * y, 0, s * x, s * y, s * r);
    for (const [at, k] of [[0, 1], [0.7, 0.8], [1, 0]] as const) grad.addColorStop(at, c(a * k));
    g.fillStyle = grad;
    g.fillRect(0, 0, s, s);
  }
});
