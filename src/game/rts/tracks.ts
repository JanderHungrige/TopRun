import { GAITS, type Gait, type GaitKind } from '../../data/rts/gaits';
import type { UnitKind } from '../../data/rts/match-kinds';

// Tracks (docs 122, 236): a unit on the move presses a mark into the ground every step of its gait: both treads or both
// wheels at once, feet left and right by turns, each figure of a squad its own. Pure: this only says where marks go;
// render/rts/ground-marks.ts draws them.

export const TRACK = {
  /** Cells driven between two prints. */
  step: 0.14,
  /** From the hull's middle to each track's middle, in cells (the light tank: 0.335 × 0.85). */
  gauge: 0.285,
} as const;

export interface Print {
  x: number;
  y: number;
  /** The hull's angle: 0 = north, clockwise. */
  angle: number;
  kind: GaitKind;
  /** How hard it wears the ground. */
  weight: number;
  /** A share of its strength, for steps nobody is seen to take (doc 239). */
  faint?: number;
}

export interface Rolling {
  id: number;
  kind: UnitKind;
  x: number;
  y: number;
  hull: number;
}

/** What is kept of a unit between its prints: where it last pressed, and which foot is next. */
export interface LastPrint {
  x: number;
  y: number;
  left: boolean;
}

type Point = { x: number; y: number };
/** Where the figures of a squad walk, seen from the squad's middle. */
export type Offsets<U> = (u: U) => readonly Point[];

const ALONE = (): readonly Point[] => [{ x: 0, y: 0 }];

/** Where a hull's two tracks touch the ground: its middle, `gauge` to the left and to the right. */
export function trackPoints(x: number, y: number, hull: number, gauge: number = TRACK.gauge): [Point, Point] {
  const rx = Math.cos(hull); // the hull's right: forward is (sin, −cos), right is (cos, sin) with y pointing south
  const ry = Math.sin(hull);
  return [{ x: x - rx * gauge, y: y - ry * gauge }, { x: x + rx * gauge, y: y + ry * gauge }];
}

/** The marks one step of a unit leaves. */
function step<U extends Rolling>(u: U, g: Gait, left: boolean, offsets: Offsets<U>): Print[] {
  const press = (p: Point, weight: number): Print => ({ ...p, angle: u.hull, kind: g.kind, weight });
  if (g.kind === 'tread' || g.kind === 'wheel') return trackPoints(u.x, u.y, u.hull, g.gauge).map((p) => press(p, g.weight / 2));
  const spots = offsets(u);
  return spots.map((o, i) => {
    const [l, r] = trackPoints(u.x + o.x, u.y + o.y, u.hull, g.gauge);
    return press((i % 2 === 0) === left ? l : r, g.weight / spots.length);
  });
}

/**
 * The prints due this step: a unit that has moved its gait's `step` from where it last pressed leaves its marks. `last`
 * remembers each unit's last one and is updated; units no longer in the list are forgotten. A new unit prints nothing yet.
 */
export function duePrints<U extends Rolling>(units: readonly U[], last: Map<number, LastPrint>, offsets: Offsets<U> = ALONE): Print[] {
  const out: Print[] = [];
  const seen = new Set<number>();
  for (const u of units) {
    const g = GAITS[u.kind];
    if (!g) continue;
    seen.add(u.id);
    const l = last.get(u.id);
    if (!l) {
      last.set(u.id, { x: u.x, y: u.y, left: true });
      continue;
    }
    if (Math.hypot(u.x - l.x, u.y - l.y) < g.step) continue;
    out.push(...step(u, g, l.left, offsets));
    [l.x, l.y, l.left] = [u.x, u.y, !l.left];
  }
  if (last.size > seen.size) for (const id of [...last.keys()]) if (!seen.has(id)) last.delete(id);
  return out;
}
