import { DENSITY, LAND, SMALL, TREES_OF, type LandKind, type PlantKind } from '../../data/rts/plants';
import type { MatchMap, World } from '../../data/rts/match-map';
import { cellHash } from './cell-hash';
import { KIND } from './terrain';
import type { Ground } from './terrain-types';
import { noise, sitesOf } from './wild-ground';

// Where the land grows (docs 242, 243), pure: trees in deep green, small growth in the open and thicker beside cliffs,
// water and green, dunes and other flat pieces on open ground. From fixed cell hashes, once a match: the same on every
// device, no random numbers, nothing the rules read.

/** Something that grows, by the cell it stands in. */
export interface Plant {
  frame: string;
  x: number;
  y: number;
  /** Its size, 1 as rendered. */
  size: number;
  tall: boolean;
}

/** A flat piece of ground, by its middle. */
export interface LandPiece {
  frame: string;
  x: number;
  y: number;
}

const worldOf = (map: MatchMap): World => map.world ?? 'desert';
const roll = (x: number, y: number, salt: number): number => cellHash(x * 31 + salt * 7, y * 37 - salt * 11, 4096) / 4096;
/** The land's slow noise, about −0.8 … 0.8: where dunes gather, where it is stony, where grass likes it. */
export const lay = (x: number, y: number, salt: number): number => 0.7 * noise(x / 11, y / 11, salt) + 0.3 * noise(x / 4.5, y / 4.5, salt + 9);

const plantAt = (frame: string, cx: number, cy: number, tall: boolean): Plant => ({
  frame, tall, x: cx + 0.5 + (roll(cx, cy, 21) - 0.5) * 0.7, y: cy + 0.55 + (roll(cx, cy, 22) - 0.5) * 0.6, size: 0.85 + roll(cx, cy, 23) * 0.3,
});

/** One of a list by its shares. */
function byShare(list: readonly PlantKind[], at: number): PlantKind | undefined {
  let left = at * list.reduce((sum, k) => sum + k.share, 0);
  return list.find((k) => (left -= k.share) < 0);
}

/** Whether every cell of the eight round (x, y) passes. */
function round(n: number, x: number, y: number, ok: (i: number) => boolean): boolean {
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const [cx, cy] = [x + dx, y + dy];
      if (cx < 0 || cy < 0 || cx >= n || cy >= n || !ok(cy * n + cx)) return false;
    }
  }
  return true;
}

/** Cells within `r` that hold something already put there. */
const near = (n: number, have: ReadonlyMap<number, unknown>, x: number, y: number, r: number): boolean => {
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (have.has((y + dy) * n + x + dx)) return true;
  return false;
};

/** The trees in the green: only where green stands all round, never within three cells of another. */
export function greenTrees(map: MatchMap, g: Ground): Map<number, Plant> {
  const n = map.cells;
  const { frames, often } = TREES_OF[worldOf(map)];
  const out = new Map<number, Plant>();
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (roll(x, y, 1) > often || !round(n, x, y, (i) => g.brush[i] === 1) || near(n, out, x, y, 2)) continue;
      const frame = frames[(out.size + cellHash(x, y, 3)) % frames.length];
      if (frame) out.set(y * n + x, plantAt(frame, x, y, true));
    }
  }
  return out;
}

const blockedCells = (map: MatchMap): Uint8Array => {
  const out = new Uint8Array(map.cells * map.cells);
  for (const [x0, y0, x1, y1] of map.rocks) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out[y * map.cells + x] = 1;
  return out;
};

/** What grows in the open: one a cell, none on a site. */
export function smallGrowth(map: MatchMap, g: Ground): Map<number, Plant> {
  const n = map.cells;
  const world = worldOf(map);
  const [site, rock, d] = [sitesOf(map), blockedCells(map), DENSITY[world]];
  const out = new Map<number, Plant>();
  const talls = new Map<number, true>();
  const plain = (i: number): boolean => g.kind[i] === KIND.open && g.brush[i] === 0 && rock[i] === 0;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      if (!plain(i) || site[i]) continue;
      const chance = !round(n, x, y, plain) ? d.edge : lay(x, y, 5) > 0.22 ? d.patch : d.bare;
      const kind = roll(x, y, 2) < chance ? byShare(SMALL[world], roll(x, y, 3)) : undefined;
      if (!kind || (kind.tall && near(n, talls, x, y, 3))) continue;
      if (kind.tall) talls.set(i, true);
      out.set(i, plantAt(kind.frame, x, y, kind.tall === true));
    }
  }
  return out;
}

/** Whether a flat piece fits with its north-west corner on a cell: open ground on one level, no site, no rock. */
function fits(map: MatchMap, g: Ground, taken: Uint8Array, k: LandKind, x0: number, y0: number): boolean {
  const n = map.cells;
  if (x0 < 0 || y0 < 0 || x0 + k.w > n || y0 + k.h > n) return false;
  const level = g.level[y0 * n + x0];
  for (let y = y0; y < y0 + k.h; y++) {
    for (let x = x0; x < x0 + k.w; x++) {
      const i = y * n + x;
      if (taken[i] || g.kind[i] !== KIND.open || g.level[i] !== level || (!k.green && g.brush[i] !== 0)) return false;
    }
  }
  return true;
}

/** Whether a piece with the same picture already lies closer than it may. */
const stamped = (out: readonly LandPiece[], k: LandKind, x: number, y: number): boolean =>
  k.apart !== undefined && out.some((p) => p.frame === k.frame && Math.hypot(p.x - x - k.w / 2, p.y - y - k.h / 2) < (k.apart ?? 0));

/** Every how many cells a flat piece is tried. */
const STEP = 3;
const TRY = 0.62;

/** The flat pieces of the land: what the slow noise says of the place, the first that fits. */
export function landPieces(map: MatchMap, g: Ground): LandPiece[] {
  const n = map.cells;
  const list = LAND[worldOf(map)];
  const taken = blockedCells(map);
  sitesOf(map).forEach((s, i) => s && (taken[i] = 1));
  const out: LandPiece[] = [];
  for (let gy = 0; gy < n; gy += STEP) {
    for (let gx = 0; gx < n; gx += STEP) {
      if (roll(gx, gy, 6) > TRY) continue;
      const v = lay(gx, gy, 41);
      const fit = list.filter((k) => v >= k.from && v <= k.to);
      for (let t = 0; t < 3; t++) {
        const k = fit[cellHash(gx + t * 5, gy + t * 3, fit.length)];
        const [x, y] = [gx + cellHash(gx, gy + t, 3), gy + cellHash(gy, gx + t, 3)];
        if (!k || stamped(out, k, x, y) || !fits(map, g, taken, k, x, y)) continue;
        for (let cy = y; cy < y + k.h; cy++) taken.fill(1, cy * n + x, cy * n + x + k.w);
        out.push({ frame: k.frame, x: x + k.w / 2, y: y + k.h / 2 });
        break;
      }
    }
  }
  return out;
}
