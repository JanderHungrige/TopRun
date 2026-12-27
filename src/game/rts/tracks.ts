// Tread tracks (doc 122): a driving tank presses a print of each track into the ground every `step` cells. Pure: this
// only says where prints go; render/rts/ground-marks.ts draws them.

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
}

export interface Rolling {
  id: number;
  x: number;
  y: number;
  hull: number;
}

/** Where a hull's two tracks touch the ground: its middle, `gauge` to the left and to the right. */
export function trackPoints(x: number, y: number, hull: number, gauge: number = TRACK.gauge): [Print, Print] {
  const rx = Math.cos(hull); // the hull's right: forward is (sin, −cos), right is (cos, sin) with y pointing south
  const ry = Math.sin(hull);
  return [
    { x: x - rx * gauge, y: y - ry * gauge, angle: hull },
    { x: x + rx * gauge, y: y + ry * gauge, angle: hull },
  ];
}

/**
 * The prints due this step: a unit that has moved `step` from where it last printed leaves a pair. `last` remembers
 * each unit's last print and is updated; units no longer in the list are forgotten. A new unit prints nothing yet.
 */
export function duePrints(units: readonly Rolling[], last: Map<number, { x: number; y: number }>,
  step: number = TRACK.step): Print[] {
  const out: Print[] = [];
  const seen = new Set<number>();
  for (const u of units) {
    seen.add(u.id);
    const l = last.get(u.id);
    if (!l) {
      last.set(u.id, { x: u.x, y: u.y });
      continue;
    }
    if (Math.hypot(u.x - l.x, u.y - l.y) < step) continue;
    out.push(...trackPoints(u.x, u.y, u.hull));
    l.x = u.x;
    l.y = u.y;
  }
  if (last.size > seen.size) for (const id of [...last.keys()]) if (!seen.has(id)) last.delete(id);
  return out;
}
