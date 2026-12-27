import { BUILDINGS, UNITS, type BuildingKind, type Side } from '../../data/rts/match-kinds';
import { isOpen } from './flow';
import { isUnit, type Building, type Match, type Target, type Unit } from './match';

// Where things may stand (doc 123): building sites, the spots brains pick for buildings, where a trained unit appears,
// and distances from edge to edge.

/** From a point to a building's footprint (0 inside). */
export function rectDist(x: number, y: number, b: Pick<Building, 'cx' | 'cy' | 'size'>): number {
  const dx = Math.max(b.cx - x, 0, x - (b.cx + b.size));
  const dy = Math.max(b.cy - y, 0, y - (b.cy + b.size));
  return Math.hypot(dx, dy);
}

/** From a unit's edge to a target's edge. */
export function edgeDist(u: Unit, t: Target): number {
  const r = UNITS[u.kind].radius;
  if (isUnit(t)) return Math.hypot(t.x - u.x, t.y - u.y) - r - UNITS[t.kind].radius;
  return rectDist(u.x, u.y, t) - r;
}

function cellsOpen(m: Match, cx: number, cy: number, size: number, margin: number): boolean {
  for (let y = cy - margin; y < cy + size + margin; y++) {
    for (let x = cx - margin; x < cx + size + margin; x++) if (!isOpen(m.grid, x, y)) return false;
  }
  return true;
}

function enemyOn(m: Match, side: Side, cx: number, cy: number, size: number): boolean {
  return m.units.some((u) => u.side !== side && u.hp > 0 && rectDist(u.x, u.y, { cx, cy, size }) < UNITS[u.kind].radius);
}

/** A building of this kind may start here: inside the map, on open cells, no enemy on it. */
export function canPlace(m: Match, side: Side, kind: BuildingKind, cx: number, cy: number): boolean {
  const size = BUILDINGS[kind].size;
  return cellsOpen(m, cx, cy, size, 0) && !enemyOn(m, side, cx, cy, size);
}

function nearPatch(m: Match, cx: number, cy: number, size: number): boolean {
  return m.patches.some((p) => rectDist(p.x, p.y, { cx: cx - 1.5, cy: cy - 1.5, size: size + 3 }) === 0);
}

/** The cells of the square ring at distance r around (x, y), in a fixed order. */
function ring(x: number, y: number, r: number): [number, number][] {
  if (r === 0) return [[x, y]];
  const out: [number, number][] = [];
  for (let i = -r; i <= r; i++) out.push([x + i, y - r], [x + i, y + r]);
  for (let i = -r + 1; i <= r - 1; i++) out.push([x - r, y + i], [x + r, y + i]);
  return out;
}

/** For brains: the nearest top-left cell to (x, y) where the building fits with a free cell all round and two
 * cells from any patch; null when there is none within 16 cells. */
export function findSite(m: Match, side: Side, kind: BuildingKind, x: number, y: number): { cx: number; cy: number } | null {
  const size = BUILDINGS[kind].size;
  const ox = Math.floor(x - size / 2);
  const oy = Math.floor(y - size / 2);
  for (let r = 0; r <= 16; r++) {
    for (const [cx, cy] of ring(ox, oy, r)) {
      if (cellsOpen(m, cx, cy, size, 1) && !nearPatch(m, cx, cy, size) && !enemyOn(m, side, cx, cy, size)) return { cx, cy };
    }
  }
  return null;
}

/** Where a unit made by a building appears: the open cell next to it nearest to `toward`. */
export function spawnSpot(m: Match, b: Building, toward: { x: number; y: number }): { x: number; y: number } {
  for (let r = 1; r <= 4; r++) {
    let best: { x: number; y: number } | null = null;
    let bestD = Infinity;
    for (let y = b.cy - r; y < b.cy + b.size + r; y++) {
      for (let x = b.cx - r; x < b.cx + b.size + r; x++) {
        const edge = x < b.cx || y < b.cy || x >= b.cx + b.size || y >= b.cy + b.size;
        if (!edge || !isOpen(m.grid, x, y)) continue;
        const d = Math.hypot(x + 0.5 - toward.x, y + 0.5 - toward.y);
        if (d < bestD) [best, bestD] = [{ x: x + 0.5, y: y + 0.5 }, d];
      }
    }
    if (best) return best;
  }
  return { x: b.x, y: b.cy + b.size + 0.5 };
}
