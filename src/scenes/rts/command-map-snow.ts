// The winter's ground of the COMMAND map (doc 271), drawn in code once: blue-white snow in long drifts, woods of little
// spruces, a frozen lake with its cracks, and in the north one green valley — white like the rest once its mission is won.

type Rnd = () => number;
interface Size { w: number; h: number }
/** Where the missions' names stand under their nodes: no tree grows into them. */
export type Names = readonly { readonly x: number; readonly y: number }[];
const NAME = { half: 84, above: 30, below: 78 };

const LAKE: readonly (readonly [number, number])[] = [[330, 300], [420, 268], [520, 292], [566, 350], [520, 404], [420, 420], [340, 392], [300, 344]];
const WOODS: readonly (readonly [number, number, number, number])[] = [
  [60, 420, 90, 46], [180, 250, 70, 50], [700, 430, 90, 60], [250, 540, 80, 36], [640, 290, 60, 30], [90, 120, 90, 60], [360, 110, 70, 50], [760, 130, 50, 90], [560, 540, 70, 30],
];
const VALLEY = { x: 570, y: 130, rx: 118, ry: 66 };

const seeded = (seed: number): Rnd => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/** A closed line through points, rounded at every one. */
function blob(g: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[]): void {
  const mid = (i: number): [number, number] => {
    const [a, b] = [pts[i % pts.length] ?? [0, 0], pts[(i + 1) % pts.length] ?? [0, 0]];
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  };
  g.beginPath();
  g.moveTo(...mid(0));
  for (let i = 1; i <= pts.length; i++) {
    const p = pts[i % pts.length] ?? [0, 0];
    g.quadraticCurveTo(p[0], p[1], ...mid(i));
  }
  g.closePath();
}

/** The wind's long drifts: a light crest and its blue shade. */
function drifts(g: CanvasRenderingContext2D, rnd: Rnd, { w, h }: Size): void {
  for (let i = 0; i < 110; i++) {
    const [x, y, l] = [rnd() * w, rnd() * h, 40 + rnd() * 110];
    for (const [dy, color] of [[0, 'rgba(250,253,255,0.55)'], [4, 'rgba(120,142,172,0.24)']] as const) {
      g.strokeStyle = color;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(x, y + dy);
      g.quadraticCurveTo(x + l * 0.6, y + dy - 10, x + l, y + dy + 3);
      g.stroke();
    }
  }
}

function lake(g: CanvasRenderingContext2D, rnd: Rnd): void {
  blob(g, LAKE);
  g.fillStyle = '#8fb0bd';
  g.fill();
  g.strokeStyle = 'rgba(244,250,253,0.9)';
  g.lineWidth = 6;
  g.stroke();
  g.save();
  blob(g, LAKE);
  g.clip();
  g.strokeStyle = 'rgba(232,244,250,0.75)';
  for (let i = 0; i < 9; i++) { // cracks that run and fork
    let [x, y, a] = [340 + rnd() * 200, 290 + rnd() * 110, rnd() * 6.3];
    g.lineWidth = 1 + rnd() * 1.4;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 7; k++) {
      a += (rnd() - 0.5) * 1.1;
      [x, y] = [x + Math.cos(a) * 20, y + Math.sin(a) * 13];
      g.lineTo(x, y);
    }
    g.stroke();
  }
  g.restore();
}

function spruce(g: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  g.fillStyle = 'rgba(70,92,124,0.35)';
  g.fillRect(x + 1, y - 2, s * 0.9, 3);
  for (const [k, color] of [[0, '#2c3f3b'], [-1, 'rgba(240,247,250,0.85)']] as const) {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x + k, y - s * 1.7);
    g.lineTo(x + s * (k ? 0.1 : 0.5), y - (k ? s * 0.7 : 0));
    g.lineTo(x - s * 0.5, y);
    g.closePath();
    g.fill();
  }
}

function woods(g: CanvasRenderingContext2D, rnd: Rnd, names: Names): void {
  const at: [number, number, number][] = [];
  for (const [x, y, rx, ry] of WOODS) {
    for (let i = 0; i < (rx * ry) / 95; i++) {
      const [a, d] = [rnd() * 6.3, Math.sqrt(rnd())];
      at.push([x + Math.cos(a) * d * rx, y + Math.sin(a) * d * ry, 8 + rnd() * 7]);
    }
  }
  at.sort((a, b) => a[1] - b[1]);
  const hides = (x: number, y: number): boolean => names.some((n) => Math.abs(x - n.x) < NAME.half && y > n.y + NAME.above && y < n.y + NAME.below + 24);
  for (const [x, y, s] of at) if (!hides(x, y)) spruce(g, x, y, s);
}

/** The Stewards' valley: meadow, flowers and five small lights. */
function valley(g: CanvasRenderingContext2D, rnd: Rnd): void {
  const { x, y, rx, ry } = VALLEY;
  for (const [share, color] of [[1.16, 'rgba(112,100,72,0.55)'], [1, '#7f9a5e'], [0.72, '#8fab68']] as const) {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(x, y, rx * share, ry * share, -0.14, 0, Math.PI * 2);
    g.fill();
  }
  for (let i = 0; i < 130; i++) {
    const [a, d] = [rnd() * 6.3, Math.sqrt(rnd()) * 0.94];
    g.fillStyle = ['#f4f6ee', '#b9a2d8', '#63804a', '#a8c07c'][i % 4] ?? '#f4f6ee';
    g.fillRect(x + Math.cos(a) * d * rx, y + Math.sin(a) * d * ry, 3, 2);
  }
  for (const [dx, dy] of [[-70, -14], [-26, 30], [34, 32], [76, -8], [6, -40]] as const) {
    const glow = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, 22);
    glow.addColorStop(0, 'rgba(255,214,246,0.95)');
    glow.addColorStop(1, 'rgba(226,110,210,0)');
    g.fillStyle = glow;
    g.fillRect(x + dx - 22, y + dy - 22, 44, 44);
  }
}

/** The whole ground; `dark` once the valley's lights are out. */
export function snow(g: CanvasRenderingContext2D, size: Size, dark: boolean, names: Names): void {
  const rnd = seeded(23);
  g.fillStyle = '#c6d1dc';
  g.fillRect(0, 0, size.w, size.h);
  for (let i = 0; i < 150; i++) {
    g.fillStyle = rnd() < 0.5 ? 'rgba(146,166,194,0.16)' : 'rgba(246,250,253,0.24)';
    g.beginPath();
    g.ellipse(rnd() * size.w, rnd() * size.h, 20 + rnd() * 60, 8 + rnd() * 20, -0.1, 0, Math.PI * 2);
    g.fill();
  }
  drifts(g, rnd, size);
  lake(g, rnd);
  if (!dark) valley(g, rnd);
  woods(g, rnd, names);
}
