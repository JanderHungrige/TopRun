import { CELL_PX, DEPTH, PITCH_DEG } from '../../game/rts/view';

// Rotors drawn in code over a flier's sheet so they spin (docs 147, 197): the gunship's one rotor over its hub, the
// transport helicopter's two, one forward and one aft along its heading, turning against each other.

export type RotorLayout = 'single' | 'tandem';

const UP = Math.cos((PITCH_DEG * Math.PI) / 180);

interface Disc {
  /** Along the heading, in cells (+ forward). */
  along: number;
  /** The hub's height over the body's foot, in cells. */
  hub: number;
  /** Blade length in cells, the number of blades, and which way it turns. */
  blade: number;
  blades: number;
  turn: 1 | -1;
}

const DISCS: Record<RotorLayout, readonly Disc[]> = {
  single: [{ along: 0, hub: 0.56, blade: 0.95, blades: 2, turn: 1 }],
  tandem: [
    { along: 0.62, hub: 0.62, blade: 0.82, blades: 3, turn: 1 },
    { along: -0.62, hub: 0.78, blade: 0.82, blades: 3, turn: -1 },
  ],
};

function disc(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, d: Disc, spin: number, zoom: number): void {
  ctx.fillStyle = 'rgba(20,22,20,0.16)';
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * DEPTH, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(25,27,24,0.7)';
  ctx.lineWidth = Math.max(1.5, 3 * zoom);
  ctx.beginPath();
  for (let k = 0; k < d.blades; k++) {
    const a = spin * d.turn + (k * Math.PI * 2) / d.blades;
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * DEPTH);
  }
  ctx.stroke();
}

/** A flier's rotors over the body drawn at (x, y) on screen, heading `hull` (0 = north). */
export function drawRotors(ctx: CanvasRenderingContext2D, layout: RotorLayout, x: number, y: number, zoom: number,
  time: number, id: number, hull: number): void {
  const s = CELL_PX * zoom;
  const list = DISCS[layout];
  const order = layout === 'tandem' && Math.cos(hull) > 0 ? [...list].reverse() : list; // the far disc first
  for (const d of order) {
    const dx = Math.sin(hull) * d.along * s;
    const dy = -Math.cos(hull) * d.along * s * DEPTH;
    disc(ctx, x + dx, y + dy - d.hub * s * UP, d.blade * s, d, time * 31 + id, zoom);
  }
}
