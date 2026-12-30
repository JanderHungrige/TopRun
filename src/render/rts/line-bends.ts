// How a line runs through a cell it crosses from edge to edge (doc 238), pure: a corner as a soft curve between the
// middles of its two edges, so a stair of cells reads as one slanting line; a straight cell with a slight bow of its
// own. The pictures are modelled along the same curves: keep the numbers equal to tools/blender/rts/kit/bends.py.
// Points are cells from the cell's middle, y south.

export type BendPoint = readonly [number, number];

/** The middle of each edge by its bit (n 1, e 2, s 4, w 8). */
const EDGE: Readonly<Record<number, BendPoint>> = { 1: [0, -0.5], 2: [0.5, 0], 4: [0, 0.5], 8: [-0.5, 0] };
/** The two edges of each way through a cell, in the order the line runs. */
const ENDS: Readonly<Record<number, readonly [number, number]>> = { 5: [4, 1], 10: [8, 2], 3: [2, 1], 6: [4, 2], 12: [4, 8], 9: [8, 1] };
/** A corner's control point, by look: 0 cuts it round, 0.25 straight across. */
const CONTROL = [0.16, 0.12, 0.19, 0.14] as const;
/** A straight cell's bow to one side and its S, by look. */
const BOW = [[0.045, 0], [-0.045, 0], [0, 0.05], [0.03, -0.04]] as const;

/** Whether a line with these joins (a bit mask) crosses its cell from edge to edge. */
export const crosses = (mask: number): boolean => mask in ENDS;

/** The way through the cell as `steps` + 1 points, or none when the line does not cross it. */
export function bendPoints(mask: number, look: number, steps = 6): BendPoint[] {
  const ends = ENDS[mask];
  const [a, b] = [ends && EDGE[ends[0]], ends && EDGE[ends[1]]];
  if (!a || !b) return [];
  const flat = mask === 5 || mask === 10;
  const [bow, wave] = BOW[look % BOW.length] ?? [0, 0];
  const c = (CONTROL[look % CONTROL.length] ?? 0) * 2;
  return Array.from({ length: steps + 1 }, (_, i): BendPoint => {
    const u = i / steps;
    if (flat) { // b − a is one cell long; its left seen from above is (y, −x) with y south
      const k = Math.sin(Math.PI * u) ** 2 * (bow + wave * Math.sin(2 * Math.PI * u));
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      return [a[0] + dx * u + dy * k, a[1] + dy * u - dx * k];
    }
    const at = (p: number, q: number): number => (1 - u) ** 2 * p + 2 * u * (1 - u) * c * (p + q) + u ** 2 * q;
    return [at(a[0], b[0]), at(a[1], b[1])];
  });
}
