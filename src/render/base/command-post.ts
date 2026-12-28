// The command post in the home base (doc 177): the way into COMMAND, a field radio on an olive crate with a stencilled
// star, a whip antenna with a blinking lamp and a flickering green display — the worn military look of the ground war.
// Drawn in whole art pixels on the base's art layer, to its spot's scale.

import type { PostSpot } from '../../data/base-docks';

type Ctx = CanvasRenderingContext2D;

const STAR = ['...#...', '..###..', '#######', '.#####.', '..###..', '.##.##.', '.#...#.'];

/** Paints the post; `t` drives the lamp and the display. */
export function drawCommandPost(g: Ctx, G: number, p: PostSpot, t: number): void {
  const k = p.scale / G;
  const [cx, fy] = [p.x / G, p.foot / G];
  const R = (x: number, y: number, w: number, h: number, c: string): void => {
    g.fillStyle = c;
    g.fillRect(Math.round(cx + x * k), Math.round(fy + y * k), Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
  };
  R(-58, -5, 116, 7, 'rgba(0,0,0,0.38)');
  crate(R);
  radio(R, t);
  antenna(R, t);
}

type Rect = (x: number, y: number, w: number, h: number, c: string) => void;

function crate(R: Rect): void {
  R(-52, -60, 104, 58, '#15170f'); // the outline, like the base's other props
  R(-50, -58, 100, 54, '#4f5631');
  R(-50, -58, 100, 4, '#6b7444');
  R(-50, -8, 100, 4, '#353a20');
  R(-50, -58, 5, 54, '#3a3f24');
  R(45, -58, 5, 54, '#3a3f24');
  R(4, -54, 3, 46, '#41472a');
  R(-46, -32, 92, 3, '#41472a');
  R(10, -46, 30, 10, '#2b2f1c'); // a rope handle's recess
  R(12, -44, 26, 4, '#7d7a5a');
  STAR.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) if (row[i] === '#') R(-38 + i * 4, -52 + j * 4, 4, 4, '#cfc9a3');
  });
  R(-50, -20, 4, 4, '#8a8466'); // chipped paint at the corners
  R(42, -56, 4, 3, '#8a8466');
}

function radio(R: Rect, t: number): void {
  R(-36, -96, 70, 38, '#15170f');
  R(-48, -92, 13, 30, '#15170f');
  R(-34, -94, 66, 36, '#2f3328');
  R(-34, -94, 66, 3, '#4a4f3e');
  R(-34, -61, 66, 3, '#1c1f18');
  const glow = 0.8 + 0.2 * Math.sin(t * 9) * Math.sin(t * 2.3);
  R(-28, -88, 28, 14, '#0e2410');
  R(-26, -86, 24, 10, `rgba(127,227,106,${glow.toFixed(2)})`);
  if (Math.floor(t * 3) % 2 === 0) R(-24, -84, 10, 2, '#e6ffd8'); // a reading on the display
  R(6, -88, 7, 7, '#c9c3a0');
  R(18, -88, 7, 7, '#c9c3a0');
  for (let i = 0; i < 4; i++) R(6, -76 + i * 4, 20, 2, '#1c1f18'); // the speaker grille
  R(-46, -90, 9, 26, '#1e211a'); // the handset on its hook
  R(-40, -66, 4, 8, '#1e211a');
}

function antenna(R: Rect, t: number): void {
  for (let i = 0; i < 104; i += 2) R(26 + Math.round(Math.sin(i * 0.02) * 3), -96 - i, 2, 2, '#9aa08a');
  const on = Math.floor(t * 1.6) % 2 === 0;
  if (on) R(21, -207, 14, 14, 'rgba(255,90,58,0.25)');
  R(25, -203, 6, 6, on ? '#ff5a3a' : '#5e2a22');
}
