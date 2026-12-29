import { FAMILY } from '../../data/rts/families';
import { BUILDINGS, UNITS, type BuildingKind, type Side } from '../../data/rts/match-kinds';
import { footprintLit } from './glow';
import { isOpen } from './flow';
import { isUnit, type Building, type Match, type Target, type Unit, type Vent } from './match';
import { buildable, kindAt } from './terrain';

// Where things may stand (doc 123): building sites, the spots brains pick for buildings, where a trained unit appears,
// and distances from edge to edge.

/** From a point to a building's footprint (0 inside). */
export function rectDist(x: number, y: number, b: Pick<Building, 'cx' | 'cy' | 'size'>): number {
  const dx = Math.max(b.cx - x, 0, x - (b.cx + b.size));
  const dy = Math.max(b.cy - y, 0, y - (b.cy + b.size));
  return Math.hypot(dx, dy);
}

/** Something that shoots: a round body (a unit) or a footprint (a building, or a unit in a bunker). */
export interface Body {
  x: number;
  y: number;
  r: number;
  rect?: Pick<Building, 'cx' | 'cy' | 'size'>;
}

type Rect = Pick<Building, 'cx' | 'cy' | 'size'>;

function rectGap(a: Rect, b: Rect): number {
  const dx = Math.max(a.cx - (b.cx + b.size), b.cx - (a.cx + a.size), 0);
  const dy = Math.max(a.cy - (b.cy + b.size), b.cy - (a.cy + a.size), 0);
  return Math.hypot(dx, dy);
}

/** From a body's edge to a target's edge. */
export function gap(from: Body, t: Target): number {
  if (isUnit(t)) {
    const d = from.rect ? rectDist(t.x, t.y, from.rect) : Math.hypot(t.x - from.x, t.y - from.y) - from.r;
    return d - UNITS[t.kind].radius;
  }
  return from.rect ? rectGap(from.rect, t) : rectDist(from.x, from.y, t) - from.r;
}

/** From a unit's edge to a target's edge. */
export function edgeDist(u: Unit, t: Target): number {
  return gap({ x: u.x, y: u.y, r: UNITS[u.kind].radius }, t);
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

/** A building that does not block its cells (a trench) lies on this footprint. */
function underfoot(m: Match, cx: number, cy: number, size: number): boolean {
  return m.buildings.some((b) => !BUILDINGS[b.kind].solid && b.hp > 0 &&
    b.cx < cx + size && cx < b.cx + b.size && b.cy < cy + size && cy < b.cy + b.size);
}

/** The extractor (pump or tap) standing on a vent, finished or not (doc 133). */
export function extractorOn(m: Match, v: Vent): Building | null {
  for (const b of m.buildings) if (b.hp > 0 && BUILDINGS[b.kind].onVent && b.cx === v.cx && b.cy === v.cy) return b;
  return null;
}

/** The vent whose top-left cell this is. */
export const ventAt = (m: Match, cx: number, cy: number): Vent | null => m.vents.find((v) => v.cx === cx && v.cy === cy) ?? null;

/** Whether a building must stand on lit glow (doc 162): every Steward building but the beacon and the rift. */
export const needsGlow = (m: Match, side: Side, kind: BuildingKind): boolean =>
  side === 1 && FAMILY[m.family].glows && kind !== FAMILY[m.family].main && kind !== 'rift';

/** Not on glow it needs. */
const offGlow = (m: Match, side: Side, kind: BuildingKind, cx: number, cy: number): boolean =>
  needsGlow(m, side, kind) && !footprintLit(m, cx, cy, BUILDINGS[kind].size);

/** A building of this kind may start here: inside the map, on open cells of one level that are no ramp, ford or bridge
 * (doc 184), no trench under it, no enemy on it, on lit glow for the Stewards; an extractor exactly on a vent with none
 * on it yet. */
export function canPlace(m: Match, side: Side, kind: BuildingKind, cx: number, cy: number): boolean {
  if (BUILDINGS[kind].onVent) {
    const v = ventAt(m, cx, cy);
    return v !== null && v.amount > 0 && extractorOn(m, v) === null;
  }
  const size = BUILDINGS[kind].size;
  if (!cellsOpen(m, cx, cy, size, 0) || !buildable(m.ground, m.cells, cx, cy, size)) return false;
  return !underfoot(m, cx, cy, size) && !enemyOn(m, side, cx, cy, size) && !offGlow(m, side, kind, cx, cy);
}

export const LINE_MAX = 24;

/** The cells of a line from one cell to another, one step at a time (diagonal steps too; no unit gets between two
 * diagonal cells), at most LINE_MAX. */
export function lineCells(x0: number, y0: number, x1: number, y1: number): [number, number][] {
  const out: [number, number][] = [];
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= n && out.length < LINE_MAX; i++) {
    const t = n === 0 ? 0 : i / n;
    out.push([Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t)]);
  }
  return out;
}

function nearPatch(m: Match, cx: number, cy: number, size: number): boolean {
  const around = { cx: cx - 1.5, cy: cy - 1.5, size: size + 3 };
  return m.patches.some((p) => rectDist(p.x, p.y, around) === 0) || m.vents.some((v) => rectGap(v, around) === 0);
}

/** The cells of the square ring at distance r around (x, y), in a fixed order. */
function ring(x: number, y: number, r: number): [number, number][] {
  if (r === 0) return [[x, y]];
  const out: [number, number][] = [];
  for (let i = -r; i <= r; i++) out.push([x + i, y - r], [x + i, y + r]);
  for (let i = -r + 1; i <= r - 1; i++) out.push([x - r, y + i], [x + r, y + i]);
  return out;
}

/** Whether a footprint, or the ring of cells round it, touches a ramp (the brains keep every ramp's mouth clear). */
function byRamp(m: Match, cx: number, cy: number, size: number): boolean {
  for (let y = cy - 1; y <= cy + size; y++) for (let x = cx - 1; x <= cx + size; x++) if (kindAt(m.ground, m.cells, x, y) === 'ramp') return true;
  return false;
}

/** How many rings further a site on the asked-for point's level may lie than the nearest site on another level and
 * still win: "near" a base on a plateau means up there, not at the cliff's foot (doc 187). */
const SAME_LEVEL_REACH = 6;

/** For brains: the nearest top-left cell to (x, y) where the building fits with a free cell all round and two
 * cells from any patch; on the point's own level unless that is much further; null when there is none within 16
 * cells. */
export function findSite(m: Match, side: Side, kind: BuildingKind, x: number, y: number): { cx: number; cy: number } | null {
  const size = BUILDINGS[kind].size;
  const ox = Math.floor(x - size / 2);
  const oy = Math.floor(y - size / 2);
  // a defence is wanted near the point whatever the level: at a ramp's top or foot it guards the same way
  const level = BUILDINGS[kind].weapon ? -1 : (m.ground.level[Math.floor(y) * m.cells + Math.floor(x)] ?? 0);
  let other: { cx: number; cy: number; r: number } | null = null;
  for (let r = 0; r <= 16; r++) {
    if (other && r > other.r + SAME_LEVEL_REACH) break;
    for (const [cx, cy] of ring(ox, oy, r)) {
      const free = cellsOpen(m, cx, cy, size, 1) && !nearPatch(m, cx, cy, size) && !underfoot(m, cx, cy, size);
      const ground = buildable(m.ground, m.cells, cx, cy, size) && !byRamp(m, cx, cy, size);
      if (!free || !ground || enemyOn(m, side, cx, cy, size) || offGlow(m, side, kind, cx, cy)) continue;
      if (level < 0 || m.ground.level[cy * m.cells + cx] === level) return { cx, cy };
      other ??= { cx, cy, r };
    }
  }
  return other ? { cx: other.cx, cy: other.cy } : null;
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
