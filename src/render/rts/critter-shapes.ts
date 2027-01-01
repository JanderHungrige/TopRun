import type { Critter } from '../../game/rts/critters';
import { DEPTH } from '../../game/rts/view';

// The shapes the land's small life is drawn from (doc 244): ovals, shadows, a bird from above, a hare.

export type G = CanvasRenderingContext2D;
/** What a drawer gets: the ground point on the screen and the size of a cell there. */
export type Look = (g: G, c: Critter, x: number, y: number, s: number) => void;

export const TAU = Math.PI * 2;

export function oval(g: G, x: number, y: number, rx: number, ry: number, turn = 0): void {
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, TAU);
  g.fill();
}

export const shade = (g: G, x: number, y: number, r: number): void => {
  g.fillStyle = 'rgba(20,14,10,0.28)';
  oval(g, x, y, r, r * 0.5);
};

/** Where it looks, on the screen. */
export const facing = (c: Critter): number => Math.atan2(c.vy * DEPTH, c.vx || 0.001);

/** Half a bird's wing outline, forward and sideways of its middle, a wing's length each way: the front edge out to the
 * tip, the spread feathers, the back edge home. */
const WING: readonly (readonly [number, number])[] = [
  [0.15, 0.04], [0.24, 0.3], [0.2, 0.58], [0.06, 1], [0.0, 0.88], [-0.08, 0.93], [-0.08, 0.78], [-0.17, 0.8], [-0.13, 0.62], [-0.2, 0.34], [-0.15, 0.05],
];

/** A bird from above: wings with spread feathers, a head, a fanned tail; `flap` as for `wings`. */
export function birdShape(g: G, x: number, y: number, span: number, turn: number, flap: number): void {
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

/** A hare in any coat: sits up with its ears raised, or runs in long bounds. */
export function hareIn(g: G, c: Critter, x: number, y: number, s: number, coat: string, tail: string): void {
  const k = s * (0.075 + c.own * 0.015);
  const d = c.vx < 0 ? -1 : 1;
  const leap = c.moving ? Math.abs(Math.sin(c.age * 11)) : 0;
  const [px, py] = [x, y - k * 0.7 - leap * k * 1.1];
  shade(g, x, y, k * 1.2);
  g.fillStyle = coat;
  oval(g, px, py, k * (c.moving ? 1.3 : 0.85), k * (c.moving ? 0.55 : 0.8), c.moving ? -0.15 * d : 0.3 * d);
  oval(g, px + d * k * (c.moving ? 1.35 : 0.65), py - k * (c.moving ? 0.35 : 0.85), k * 0.46, k * 0.38);
  for (const e of [0, 0.26]) oval(g, px + d * k * (c.moving ? 0.85 - e : 0.55 - e), py - k * (c.moving ? 0.75 : 1.6), k * 0.13, k * 0.55, c.moving ? -1.1 * d : 0.1 * d);
  g.fillStyle = tail;
  oval(g, px - d * k * (c.moving ? 1.25 : 0.8), py + k * 0.05, k * 0.26, k * 0.26);
}
