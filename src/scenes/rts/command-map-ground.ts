import type { WorldNo } from '../../data/rts/mission-types';

// The COMMAND map's ground a world (docs 177, 226), drawn in code once each: the desert's sand with dunes as contour
// lines and the salt flats in the east; the jungle's canopy, one notch darker, with blobs of crowns, brown rivers with
// their fords, contour lines; a grid over both. And the ink of the mission names on it.

export const MAP = { x: 20, y: 112, w: 800, h: 588 } as const;

const drawn = new Map<WorldNo, HTMLCanvasElement>();

/** A name's ink on a world's ground (light on the dark canopy). */
export const INK: Readonly<Record<WorldNo, string>> = { 1: '#1c2230', 2: '#eef2e2' };

function canvas(): { c: HTMLCanvasElement; g: CanvasRenderingContext2D } {
  const c = document.createElement('canvas');
  [c.width, c.height] = [MAP.w, MAP.h];
  const g = c.getContext('2d');
  if (!g) throw new Error('no 2d context');
  return { c, g };
}

function contours(g: CanvasRenderingContext2D, color: string): void {
  g.strokeStyle = color;
  g.lineWidth = 1.5;
  for (let k = 0; k < 14; k++) {
    g.beginPath();
    for (let x = 0; x <= MAP.w; x += 8) {
      const y = 20 + k * 44 + Math.sin(x * 0.012 + k * 1.7) * 18 + Math.sin(x * 0.031 + k) * 6;
      if (x === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  }
}

function grid(g: CanvasRenderingContext2D, color: string): void {
  g.strokeStyle = color;
  g.lineWidth = 1;
  for (let x = 0; x <= MAP.w; x += 80) g.strokeRect(x, 0, 0, MAP.h);
  for (let y = 0; y <= MAP.h; y += 84) g.strokeRect(0, y, MAP.w, 0);
}

function desert(g: CanvasRenderingContext2D): void {
  g.fillStyle = '#b8996a';
  g.fillRect(0, 0, MAP.w, MAP.h);
  g.fillStyle = 'rgba(232,226,210,0.55)';
  for (const [x, y, rx, ry] of [[590, 300, 200, 130], [700, 120, 150, 90]] as const) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, -0.3, 0, Math.PI * 2);
    g.fill();
  }
  contours(g, 'rgba(96,70,40,0.35)');
  grid(g, 'rgba(40,30,20,0.16)');
}

/** A river as a wavy brown band from (x0, y0) to (x1, y1), with a ford as a pale bar part way. */
function river(g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, ford: number): void {
  const path = (): void => {
    g.beginPath();
    for (let i = 0; i <= 40; i++) {
      const f = i / 40;
      const [x, y] = [x0 + (x1 - x0) * f, y0 + (y1 - y0) * f];
      const w = Math.sin(f * 9 + x0) * 14;
      if (i === 0) g.moveTo(x + w, y - w * 0.4);
      else g.lineTo(x + w, y - w * 0.4);
    }
  };
  g.strokeStyle = 'rgba(102,86,48,0.95)';
  g.lineWidth = 12;
  path();
  g.stroke();
  g.strokeStyle = 'rgba(140,124,72,0.7)';
  g.lineWidth = 4;
  path();
  g.stroke();
  const [fx, fy] = [x0 + (x1 - x0) * ford, y0 + (y1 - y0) * ford];
  g.fillStyle = 'rgba(196,180,120,0.8)';
  g.fillRect(fx - 12, fy - 3, 24, 6);
}

function jungle(g: CanvasRenderingContext2D): void {
  g.fillStyle = '#56633a';
  g.fillRect(0, 0, MAP.w, MAP.h);
  let seed = 7;
  const rnd = (): number => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 420; i++) {
    const [x, y, r] = [rnd() * MAP.w, rnd() * MAP.h, 8 + rnd() * 20];
    g.fillStyle = rnd() < 0.5 ? 'rgba(38,58,30,0.42)' : 'rgba(112,128,70,0.3)';
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  river(g, 780, 40, 560, 580, 0.6);
  river(g, 420, 0, 260, 588, 0.45);
  river(g, 0, 250, 300, 300, 0.5);
  contours(g, 'rgba(24,34,18,0.28)');
  grid(g, 'rgba(10,16,8,0.2)');
}

/** A world's map ground, drawn on first use. */
export function mapGround(world: WorldNo): HTMLCanvasElement {
  const have = drawn.get(world);
  if (have) return have;
  const { c, g } = canvas();
  if (world === 1) desert(g);
  else jungle(g);
  drawn.set(world, c);
  return c;
}
