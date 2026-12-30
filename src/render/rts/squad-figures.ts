import type { Unit } from '../../game/rts/match';
import { figures, squadSize } from '../../game/rts/squads';

// Where a squad's figures stand (doc 152), pure: slot 0 is the leader at the front, the others a loose wedge behind,
// all turned with the squad's facing; figures are lost from the last slot first. Each slot sways a little on its own.
// FallenFigures keeps the figures the view saw fall: they lie in the sand, then fade.

export interface FigureSpot {
  x: number;
  y: number;
  slot: number;
}

/** Slot places across (right) and behind (back) the middle, in units of the squad's spread. */
const WEDGES: Readonly<Record<number, readonly (readonly [number, number])[]>> = {
  3: [[0, -0.85], [-0.85, 0.55], [0.85, 0.55]],
  5: [[0, -1], [-0.95, -0.1], [0.95, -0.1], [-0.5, 0.95], [0.5, 0.95]],
};
/** The spread in cells: tighter for three. */
export const spreadOf = (n: number): number => (n <= 3 ? 0.35 : 0.45);
const SWAY = 0.06;
export const FALL_TIME = 1.5;
export const FADE_TIME = 2;

/** A number from 0 to 1 fixed by a unit and a slot. */
const seeded = (id: number, slot: number): number => ((Math.sin(id * 12.9898 + slot * 78.233) * 43758.5453) % 1 + 1) % 1;

/** Slot `i` of a squad of `n` at (x, y) facing `facing`, swaying at `time`. */
export function slotSpot(n: number, i: number, x: number, y: number, facing: number, id: number, time: number): FigureSpot {
  const [right, back] = WEDGES[n]?.[i] ?? [0, 0];
  const s = spreadOf(n);
  const [fx, fy] = [Math.sin(facing), -Math.cos(facing)];
  const [rx, ry] = [-fy, fx];
  const ph = seeded(id, i) * Math.PI * 2;
  const sx = SWAY * Math.sin(time * 0.9 + ph);
  const sy = SWAY * Math.cos(time * 0.7 + ph * 1.3);
  return { x: x + (rx * right - fx * back) * s + sx, y: y + (ry * right - fy * back) * s + sy, slot: i };
}

/** The squad's figures alive, leader first. */
export function figureSpots(u: Pick<Unit, 'id' | 'kind' | 'hp' | 'hull'>, x: number, y: number, time: number): FigureSpot[] {
  const n = squadSize(u.kind);
  return Array.from({ length: figures(u) }, (_, i) => slotSpot(n, i, x, y, u.hull, u.id, time));
}

/** Where each living figure walks, seen from its squad's middle (its boots' tracks, doc 236). */
export const squadOffsets = (u: Pick<Unit, 'id' | 'kind' | 'hp' | 'hull'>): readonly FigureSpot[] => figureSpots(u, 0, 0, 0);

export interface Fallen {
  kind: Unit['kind'];
  x: number;
  y: number;
  facing: number;
  slot: number;
  at: number;
}

/** How a fallen figure shows `since` seconds after it fell: 1 lying, falling to 0 as it fades, null when gone. */
export function fallenAlpha(since: number): number | null {
  if (since < FALL_TIME) return 1;
  const k = (since - FALL_TIME) / FADE_TIME;
  return k >= 1 ? null : 1 - k;
}

interface Seen {
  n: number;
  spots: readonly FigureSpot[];
  kind: Unit['kind'];
  facing: number;
}

/** The figures the view saw fall: a squad that lost figures, or one that died, leaves them lying where they stood. */
export class FallenFigures {
  private seen = new Map<number, Seen>();
  list: Fallen[] = [];

  /** Call once a frame with the squads drawn (and their spots), and whether an unseen one died (not walked into a bunker). */
  update(squads: readonly { u: Unit; spots: readonly FigureSpot[] }[], died: (id: number) => boolean, time: number): void {
    const now = new Map<number, Seen>();
    for (const { u, spots } of squads) {
      const was = this.seen.get(u.id);
      if (was && spots.length < was.n) this.fall(was, spots.length, time);
      now.set(u.id, { n: spots.length, spots, kind: u.kind, facing: u.hull });
    }
    for (const [id, was] of this.seen) if (!now.has(id) && died(id)) this.fall(was, 0, time);
    this.seen = now;
    this.list = this.list.filter((f) => fallenAlpha(time - f.at) !== null);
  }

  private fall(was: Seen, left: number, time: number): void {
    for (const s of was.spots.slice(left)) this.list.push({ kind: was.kind, x: s.x, y: s.y, facing: was.facing, slot: s.slot, at: time });
  }
}
