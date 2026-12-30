import { BETWEEN, CLUTTER, LEFT_ABOUT, type ClutterKind } from '../../data/rts/camp-clutter';
import { UNITS } from '../../data/rts/match-kinds';
import { cellHash } from './cell-hash';
import type { GroundWear } from './ground-wear';
import type { Building, Match } from './match';
import { KIND } from './terrain';

// The camp that grows (doc 239), pure: round the commander's finished buildings pieces of clutter turn up one after the
// other, more of them where several buildings stand together. They keep to ground nobody uses and give way: to a new
// building, to a unit that comes through, to the building they belong to when it falls. Looks only — it reads the match
// and never changes it, draws no random numbers from it, and blocks nobody.

export interface Piece {
  kind: ClutterKind;
  x: number;
  y: number;
  /** The building it belongs to. */
  home: number;
  born: number;
  /** When it was cleared away (Infinity while it stands). */
  gone: number;
}

export interface CampLife {
  pieces: Piece[];
  /** Spots a unit has walked through, by quarter cell, and until when nothing is put there again. */
  closed: Map<number, number>;
  /** How many pieces each building has asked for so far. */
  asked: Map<number, number>;
  grown: number;
  looked: number;
}

/** Seconds between two pieces of one building; between two looks at who comes through. */
export const GROW = 16;
const LOOK = 0.4;
/** Buildings this near (cells between their walls) make a camp together. */
export const NEAR = 4;
/** The most pieces one building gathers, and a whole camp. */
export const MOST = 7;
export const CAMP_MOST = 160;
/** What a new match's buildings have lying about at once. */
const START = 2;
export const FADE_IN = 1.6;
export const FADE_OUT = 0.7;
const CLOSED_FOR = 120;
/** Ground worn this much (`GroundWear.at`) is a way: nothing is put there. */
const WAY = 0.06;
const TRIES = 14;
/** The door's side stays free: this far to each side of the middle of the south wall. */
const DOOR = 0.5;

export const newCamp = (): CampLife => ({ pieces: [], closed: new Map(), asked: new Map(), grown: -Infinity, looked: -Infinity });

const homes = (m: Match): Building[] => m.buildings.filter((b) => b.side === 0 && b.done && LEFT_ABOUT[b.kind] !== undefined);

/** Cells between two buildings' walls. */
export function wallGap(a: Building, b: Building): number {
  const dx = Math.max(a.cx - b.cx - b.size, b.cx - a.cx - a.size, 0);
  const dy = Math.max(a.cy - b.cy - b.size, b.cy - a.cy - a.size, 0);
  return Math.hypot(dx, dy);
}

/** How many pieces a building gathers: two alone, one more for every neighbour. */
export const wanted = (company: number): number => Math.min(MOST, 2 + company);

/** A fixed fraction of 0 … 1 for a building's n-th question. */
const roll = (b: Building, n: number, salt: number): number => cellHash(b.cx * 61 + n * 7 + salt, b.cy * 53 + n * 13 + salt * 3, 4096) / 4096;

const spotKey = (m: Match, x: number, y: number): number => Math.floor(y * 4) * m.cells * 4 + Math.floor(x * 4);

/** Whether a piece of half width `r` can stand on (x, y): open ground, nobody's way, clear of everything. */
export function roomFor(m: Match, c: CampLife, wear: GroundWear, x: number, y: number, r: number): boolean {
  for (const [dx, dy] of [[0, 0], [-r, -r], [r, -r], [-r, r], [r, r]] as const) {
    const [cx, cy] = [Math.floor(x + dx), Math.floor(y + dy)];
    if (cx < 0 || cy < 0 || cx >= m.cells || cy >= m.cells) return false;
    const i = cy * m.cells + cx;
    if (m.grid.blocked[i] || (m.ground.kind[i] ?? 0) !== KIND.open || m.ground.brush[i]) return false;
    if (wear.at(x + dx, y + dy) > WAY) return false;
  }
  if ((c.closed.get(spotKey(m, x, y)) ?? 0) > m.time) return false;
  if (m.patches.some((p) => p.amount > 0 && Math.hypot(p.x - x, p.y - y) < 1.3 + r)) return false;
  if (m.vents.some((v) => Math.hypot(v.x - x, v.y - y) < 1.6 + r)) return false;
  if (c.pieces.some((p) => p.gone === Infinity && Math.hypot(p.x - x, p.y - y) < CLUTTER[p.kind] + r + 0.06)) return false;
  return !m.units.some((u) => u.inside === 0 && !UNITS[u.kind].air && Math.hypot(u.x - x, u.y - y) < UNITS[u.kind].radius + r + 0.2);
}

/** A spot by the building's wall: anywhere round it but before the door, `out` cells off the wall. */
export function wallSpot(b: Building, at: number, out: number): { x: number; y: number } | null {
  const s = b.size;
  const [side, k] = [Math.floor(at * 4) % 4, (at * 4) % 1];
  const along = -0.1 + k * (s + 0.2);
  if (side === 0) return { x: b.cx + along, y: b.cy - out };
  if (side === 1) return { x: b.cx + s + out, y: b.cy + along };
  if (side === 3) return { x: b.cx - out, y: b.cy + along };
  return Math.abs(along - s / 2) < DOOR + out ? null : { x: b.cx + along, y: b.cy + s + out };
}

/** The next piece of a building: what it leaves about by its wall, every third one out in the open of a camp. */
function nextPiece(m: Match, c: CampLife, wear: GroundWear, b: Building, company: number): Piece | null {
  const n = c.asked.get(b.id) ?? 0;
  c.asked.set(b.id, n + 1);
  const open = company >= 2 && n % 3 === 2;
  const list = open ? BETWEEN : (LEFT_ABOUT[b.kind] ?? []);
  // by the wall in the list's order, starting somewhere in its first four; in the open whatever the cell says
  const kind = list[open ? cellHash(b.cx + n, b.cy - n, list.length) : (cellHash(b.cx, b.cy, 4) + n) % list.length];
  if (!kind) return null;
  const r = CLUTTER[kind];
  for (let t = 0; t < TRIES; t++) {
    const p = wallSpot(b, roll(b, n * TRIES + t, 1), r + 0.07 + (open ? 0.5 + roll(b, n * TRIES + t, 2) * 1.1 : roll(b, n * TRIES + t, 2) * 0.12));
    if (p && roomFor(m, c, wear, p.x, p.y, r)) return { kind, x: p.x, y: p.y, home: b.id, born: m.time, gone: Infinity };
  }
  return null;
}

/** One round of growing: every building short of what it gathers gets at most one more piece. */
function grow(m: Match, c: CampLife, wear: GroundWear): void {
  const all = homes(m);
  for (const b of all) {
    const standing = c.pieces.filter((p) => p.gone === Infinity);
    if (standing.length >= CAMP_MOST) return;
    const company = all.filter((o) => o !== b && wallGap(b, o) <= NEAR).length;
    if (standing.filter((p) => p.home === b.id).length >= wanted(company)) continue;
    const p = nextPiece(m, c, wear, b, company);
    if (p) c.pieces.push(p);
  }
}

/** Clears away what is built over, walked through or left without its building. */
function giveWay(m: Match, c: CampLife): void {
  const feet = m.units.filter((u) => u.inside === 0 && !UNITS[u.kind].air);
  for (const p of c.pieces) {
    if (p.gone !== Infinity) continue;
    const r = CLUTTER[p.kind];
    const built = m.grid.blocked[Math.floor(p.y) * m.cells + Math.floor(p.x)] === 1;
    const walked = feet.some((u) => Math.hypot(u.x - p.x, u.y - p.y) < UNITS[u.kind].radius * 0.7 + r * 0.8);
    if (!built && !walked && m.byId.has(p.home)) continue;
    p.gone = m.time;
    if (walked) c.closed.set(spotKey(m, p.x, p.y), m.time + CLOSED_FOR);
  }
  c.pieces = c.pieces.filter((p) => m.time - p.gone < FADE_OUT);
  for (const [k, until] of c.closed) if (until <= m.time) c.closed.delete(k);
}

/** The camp's life for this tick. The first call furnishes what stands already: a new match a little, a mission taken up
 * again as much as would have gathered by then. */
export function stepCamp(m: Match, c: CampLife, wear: GroundWear): void {
  if (c.grown === -Infinity) {
    const rounds = Math.min(MOST, Math.max(START, Math.floor(m.time / GROW)));
    for (let i = 0; i < rounds; i++) grow(m, c, wear);
    for (const p of c.pieces) p.born = -FADE_IN;
    c.grown = c.looked = m.time;
    return;
  }
  if (m.time - c.looked >= LOOK) {
    c.looked = m.time;
    giveWay(m, c);
  }
  if (m.time - c.grown >= GROW) {
    c.grown = m.time;
    grow(m, c, wear);
  }
}

/** How strongly a piece shows, 0 to 1: it fades in when put down and out when cleared away. */
export const pieceAlpha = (p: Piece, time: number): number =>
  Math.max(0, Math.min(1, (time - p.born) / FADE_IN, p.gone === Infinity ? 1 : 1 - (time - p.gone) / FADE_OUT));
