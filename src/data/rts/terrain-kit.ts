import type { CellRect, Terrain } from './match-map';

// Building a map's height terrain (docs 184, 187): a terrain from the parts it has, and a mirrored map's whole terrain
// from one half turned about the middle.

const NONE: Terrain = { plateaus: [], ramps: [], canyons: [], rivers: [], fords: [], bridges: [] };

/** A terrain with the parts given, the rest empty. */
export const terrain = (t: Partial<Terrain>): Terrain => ({ ...NONE, ...t });

/** A rectangle turned about the middle of an n × n map. */
export const turnRectIn = (n: number) => ([x0, y0, x1, y1]: CellRect): CellRect => [n - 1 - x1, n - 1 - y1, n - 1 - x0, n - 1 - y0];

/** A half's terrain and its copy turned about the middle (a part lying on the middle turns onto itself). */
export function turnedTerrain(n: number, half: Partial<Terrain>): Terrain {
  const t = terrain(half);
  const turn = turnRectIn(n);
  const both = (rs: readonly CellRect[]): CellRect[] => rs.flatMap((r) => [r, turn(r)]);
  return {
    plateaus: t.plateaus.flatMap((p) => [p, { rect: turn(p.rect), level: p.level }]),
    ramps: both(t.ramps), canyons: both(t.canyons), rivers: both(t.rivers), fords: both(t.fords),
    bridges: t.bridges.flatMap((b) => [b, { rect: turn(b.rect), along: b.along }]),
  };
}
