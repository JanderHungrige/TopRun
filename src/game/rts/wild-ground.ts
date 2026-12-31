import type { CellRect, MatchMap } from '../../data/rts/match-map';
import { cellHash } from './cell-hash';

// Wandering ground (doc 240), pure: a map's plateaus, canyons, rivers and green are rectangles in its data; every cell
// takes its ground from a point a little way off, pushed there by one smooth field for the whole map, so their edges
// wander together: nothing tears, a canyon keeps its width. The field is nothing round whatever has a place (ramps,
// bridges, fords, mains, patches, vents, heaps, rocks), and odd about the map's middle, so a turned map stays turned.
// Whole-number hashes, + − × ÷ and sqrt only: the same on every device and in every replay.

/** The field's octaves: how long its waves are and how far each pushes, in cells. */
const OCTAVES = [{ wave: 15, push: 4.4 }, { wave: 6.5, push: 1.5 }, { wave: 3.4, push: 0.55 }] as const;
/** The field grows from nothing to full over this many cells from a fixed thing. */
const GROW = 5.5;
/** A plateau's corner: this round by a fixed thing, this much more where the field is full. */
const ROUND = 2;
const ROUNDER = 6;

/** A railway's bank is built, not grown: it runs straight this far to each side of the line (doc 263). */
const RAIL_KEEP = 4.6;

/** Where a cell's middle takes its ground from, and how wild it is there (0 by a fixed thing … 1). */
export interface Source {
  x: number;
  y: number;
  wild: number;
}

const lattice = (x: number, y: number, seed: number): number => cellHash(x * 7 + seed, y * 13 - seed * 3, 2001) / 1000 - 1;
const smooth = (t: number): number => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Smooth value noise, −1 … 1. */
export function noise(x: number, y: number, seed: number): number {
  const [x0, y0] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [smooth(x - x0), smooth(y - y0)];
  return mix(mix(lattice(x0, y0, seed), lattice(x0 + 1, y0, seed), u), mix(lattice(x0, y0 + 1, seed), lattice(x0 + 1, y0 + 1, seed), u), v);
}

/** The fixed things of a map with the cells round each that stay as they are drawn. */
export function fixedThings(map: MatchMap): { rect: CellRect; keep: number }[] {
  const t = map.terrain;
  const all = (rects: readonly CellRect[], keep: number): { rect: CellRect; keep: number }[] => rects.map((rect) => ({ rect, keep }));
  return [
    ...all(t?.ramps ?? [], 2.2), ...all((t?.bridges ?? []).map((b) => b.rect), 2.6), ...all(t?.fords ?? [], 1.6),
    ...all(([0, 1] as const).map((s): CellRect => [map.starts[s].cx, map.starts[s].cy, map.starts[s].cx + 2, map.starts[s].cy + 2]), 3),
    ...all((map.ally ? [map.ally] : []).map((s): CellRect => [s.cx, s.cy, s.cx + 2, s.cy + 2]), 3), ...all(t?.rail ?? [], RAIL_KEEP),
    ...all(map.patches.map((p): CellRect => [p.cx, p.cy, p.cx, p.cy]), 1.6),
    ...all(map.vents.map((v): CellRect => [v.cx, v.cy, v.cx + 1, v.cy + 1]), 1.6),
    ...all((map.heaps ?? []).map((h): CellRect => [Math.floor(h.x), Math.floor(h.y), Math.floor(h.x), Math.floor(h.y)]), 1.6),
    ...all(map.rocks, 1),
  ];
}

/** The cells on or beside a main, a patch, a vent, a heap, a ramp, a ford or a bridge: no green grows there. */
export function sitesOf(map: MatchMap): Uint8Array {
  const n = map.cells;
  const out = new Uint8Array(n * n);
  for (const { rect: [x0, y0, x1, y1], keep } of fixedThings(map)) {
    if (keep <= 1) continue; // rocks
    for (let y = Math.max(0, y0 - 1); y <= Math.min(n - 1, y1 + 1); y++) {
      for (let x = Math.max(0, x0 - 1); x <= Math.min(n - 1, x1 + 1); x++) out[y * n + x] = 1;
    }
  }
  return out;
}

/** Cells from a point to a rectangle of cells (0 inside). */
function gap([x0, y0, x1, y1]: CellRect, x: number, y: number): number {
  const dx = Math.max(x0 - x, x - (x1 + 1), 0);
  const dy = Math.max(y0 - y, y - (y1 + 1), 0);
  return Math.sqrt(dx * dx + dy * dy);
}

/** The push along one axis: odd about the middle of an n × n map. */
function push(x: number, y: number, n: number, seed: number): number {
  let d = 0;
  for (const [k, o] of OCTAVES.entries()) {
    const s = seed + k * 17;
    d += ((noise(x / o.wave, y / o.wave, s) - noise((n - x) / o.wave, (n - y) / o.wave, s)) / 1.2) * o.push;
  }
  return d;
}

/** Whether a map is the same for both sides, turned about its middle (its mains are). */
const turned = ({ starts, cells }: MatchMap): boolean =>
  starts[1].cx === cells - 3 - starts[0].cx && starts[1].cy === cells - 3 - starts[0].cy;

/** The fixed things of a turned map are fixed on both sides (its heaps may lie on one only). */
function fixedBothWays(map: MatchMap): { rect: CellRect; keep: number }[] {
  const all = fixedThings(map);
  const n = map.cells - 1;
  return turned(map) ? all.flatMap((f) => [f, { rect: [n - f.rect[2], n - f.rect[3], n - f.rect[0], n - f.rect[1]] as const, keep: f.keep }]) : all;
}

/** Every cell's source, row by row. */
export function sources(map: MatchMap, seed: number): Source[] {
  const n = map.cells;
  const fixed = fixedBothWays(map);
  const out: Source[] = [];
  for (let cy = 0; cy < n; cy++) {
    for (let cx = 0; cx < n; cx++) {
      const [x, y] = [cx + 0.5, cy + 0.5];
      let wild = 1;
      for (const f of fixed) wild = Math.min(wild, Math.max(0, (gap(f.rect, x, y) - f.keep) / GROW));
      wild = smooth(wild);
      const at = (v: number): number => Math.min(n - 0.001, Math.max(0.001, v));
      out.push({ x: at(x + wild * push(x, y, n, seed)), y: at(y + wild * push(x, y, n, seed + 101)), wild });
    }
  }
  return out;
}

/** Whether a source lies in a rectangle of cells; `round` rounds its corners (those at the map's border stay). */
export function within([x0, y0, x1, y1]: CellRect, s: Source, n: number, round = false): boolean {
  if (s.x < x0 || s.y < y0 || s.x >= x1 + 1 || s.y >= y1 + 1) return false;
  if (!round) return true;
  const [ax, ay, bx, by] = [x0 === 0 ? -9 : x0, y0 === 0 ? -9 : y0, x1 === n - 1 ? n + 9 : x1 + 1, y1 === n - 1 ? n + 9 : y1 + 1];
  const r = Math.min(ROUND + ROUNDER * s.wild, (bx - ax) / 2, (by - ay) / 2);
  const dx = Math.max(ax + r - s.x, s.x - (bx - r), 0);
  const dy = Math.max(ay + r - s.y, s.y - (by - r), 0);
  return dx * dx + dy * dy <= r * r;
}
