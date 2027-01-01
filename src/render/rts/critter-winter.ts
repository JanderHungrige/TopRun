import { birdShape, facing, hareIn, oval, shade, type Look } from './critter-shapes';

// The winter's small life (doc 273): a white hare with black ear tips is the steppe's in another coat; a fox trotting with its brush
// out; ravens walking about what fell; buntings bursting out of the spruces.

export const snowhare: Look = (g, c, x, y, s) => hareIn(g, c, x, y, s, c.own > 0.5 ? '#f4f6f8' : '#dfe5ec', '#ffffff');

export const fox: Look = (g, c, x, y, s) => {
  const k = s * 0.09;
  const d = c.vx < 0 ? -1 : 1;
  const trot = c.moving ? Math.sin(c.age * 13) : 0;
  shade(g, x, y, k * 1.5);
  g.strokeStyle = '#4b2f22';
  g.lineWidth = Math.max(0.8, k * 0.22);
  g.beginPath();
  for (const [lx, way] of [[-0.9, 1], [-0.6, -1], [0.55, 1], [0.85, -1]] as const) {
    g.moveTo(x + d * lx * k, y - k * 0.6);
    g.lineTo(x + d * (lx + trot * way * 0.35) * k, y);
  }
  g.stroke();
  g.fillStyle = '#b8612e';
  oval(g, x, y - k * 0.95, k * 1.2, k * 0.45);
  oval(g, x - d * k * 1.9, y - k * 0.95 + trot * k * 0.1, k * 0.85, k * 0.28, -0.15 * d);
  oval(g, x + d * k * 1.4, y - k * 1.3, k * 0.45, k * 0.34);
  g.fillStyle = '#efe6da';
  oval(g, x - d * k * 2.6, y - k * 0.98 + trot * k * 0.1, k * 0.24, k * 0.18);
  oval(g, x + d * k * 1.8, y - k * 1.18, k * 0.24, k * 0.13);
  g.fillStyle = '#3a221a';
  for (const e of [0.05, 0.32]) oval(g, x + d * k * (1.2 + e), y - k * 1.68, k * 0.1, k * 0.2);
};

export const raven: Look = (g, c, x, y, s) => {
  for (const i of [0, 1, 2]) {
    const k = s * 0.05;
    const a = c.own * 9 + i * 2.2;
    const d = Math.sin(c.age * 0.4 + a) < 0 ? -1 : 1;
    const [px, py] = [x + Math.cos(a) * s * 0.34, y + Math.sin(a) * s * 0.2];
    const peck = Math.max(0, Math.sin(c.age * 3 + i * 1.7)) ** 6;
    shade(g, px, py, k);
    g.fillStyle = '#15171d';
    oval(g, px, py - k * 0.75, k * 0.95, k * 0.5, 0.25 * d);
    oval(g, px + d * k * 0.85, py - k * (1.2 - peck * 0.9), k * 0.36, k * 0.3);
    oval(g, px - d * k * 1.05, py - k * 0.5, k * 0.5, k * 0.18, 0.35 * d);
  }
};

export const bunting: Look = (g, c, x, y, s) => {
  const up = s * (0.3 + c.age * (1 + c.own * 0.5));
  shade(g, x, y, s * 0.035);
  g.fillStyle = c.own > 0.5 ? '#f6f4ef' : '#3b3d46';
  birdShape(g, x, y - up, s * 0.085, facing(c), 0.25 + 0.75 * Math.abs(Math.sin(c.age * 16 + c.own * 6)));
};
