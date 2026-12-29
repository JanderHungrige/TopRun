import { BUILDINGS } from '../../data/rts/match-kinds';
import { FAMILY } from '../../data/rts/families';
import type { Building, Match } from './match';
import { KIND } from './terrain';

// The Stewards' glowing ground (doc 162): their finished beacons and shield spires spread it cell by cell, it withers
// where no source reaches, burnt cells stay dark for a while (glow-burn.ts), and each lit cell pays light. Stepped once a
// second; the glowing side is the enemy family's (side 1).

/** A cell glows enough to build on, to pay light and to speed shields at this much. */
export const LIT = 128;
const GROW = 64;
const WITHER = 16;
const FRONT = 200; // a cell grows when a neighbour glows this much
const SEED = 1.5; // cells from a source's footprint that grow by themselves
export const LIGHT_PER_CELL = 0.004;
const SIDE = 1;

/** Whether the ground at a point is lit. */
export function litAt(m: Match, x: number, y: number): boolean {
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  if (cx < 0 || cy < 0 || cx >= m.cells || cy >= m.cells) return false;
  return (m.glow[cy * m.cells + cx] ?? 0) >= LIT;
}

/** Whether every cell of a footprint is lit. */
export function footprintLit(m: Match, cx: number, cy: number, size: number): boolean {
  for (let y = cy; y < cy + size; y++) for (let x = cx; x < cx + size; x++) if (!litAt(m, x, y)) return false;
  return true;
}

/** From a point to a footprint (0 inside); match-sites' rectDist, kept here so the match can seed the glow. */
function toFoot(x: number, y: number, b: Building): number {
  return Math.hypot(Math.max(b.cx - x, 0, x - (b.cx + b.size)), Math.max(b.cy - y, 0, y - (b.cy + b.size)));
}

const sources = (m: Match): Building[] =>
  m.buildings.filter((b) => b.side === SIDE && b.done && b.hp > 0 && (BUILDINGS[b.kind].glow ?? 0) > 0);

/** Marks the cells each source reaches (1) and the cells by its footprint that grow by themselves (2). */
function reachOf(m: Match, list: readonly Building[]): Uint8Array {
  const n = m.cells;
  const reach = new Uint8Array(n * n);
  for (const b of list) {
    const r = BUILDINGS[b.kind].glow ?? 0;
    for (let y = Math.max(0, Math.floor(b.y - r)); y <= Math.min(n - 1, Math.ceil(b.y + r)); y++) {
      for (let x = Math.max(0, Math.floor(b.x - r)); x <= Math.min(n - 1, Math.ceil(b.x + r)); x++) {
        if (Math.hypot(x + 0.5 - b.x, y + 0.5 - b.y) > r) continue;
        const i = y * n + x;
        reach[i] = Math.max(reach[i] ?? 0, toFoot(x + 0.5, y + 0.5, b) <= SEED ? 2 : 1);
      }
    }
  }
  return reach;
}

/** Cells that cannot glow: blocked and under no building (rocks, patches, vents, canyons, rivers). A cliff glows: the
 * light runs over a plateau's rim and down its face (doc 187). */
function bare(m: Match): Uint8Array {
  const n = m.cells;
  const out = Uint8Array.from(m.grid.blocked);
  for (let i = 0; i < out.length; i++) if (m.ground.kind[i] === KIND.cliff) out[i] = 0;
  for (const b of m.buildings) for (let y = b.cy; y < b.cy + b.size; y++) for (let x = b.cx; x < b.cx + b.size; x++) out[y * n + x] = 0;
  return out;
}

function front(prev: Uint8Array, n: number, x: number, y: number): boolean {
  const at = (cx: number, cy: number): number => (cx < 0 || cy < 0 || cx >= n || cy >= n ? 0 : (prev[cy * n + cx] ?? 0));
  return at(x - 1, y) >= FRONT || at(x + 1, y) >= FRONT || at(x, y - 1) >= FRONT || at(x, y + 1) >= FRONT;
}

/** One second of the glow: growth, withering, scorch, the lit count and the light it pays. */
export function stepGlow(m: Match): void {
  const n = m.cells;
  const reach = reachOf(m, sources(m));
  const blocked = bare(m);
  const prev = Uint8Array.from(m.glow);
  let lit = 0;
  for (let i = 0; i < n * n; i++) {
    const g = prev[i] ?? 0;
    const s = m.scorch[i] ?? 0;
    if (s > 0) m.scorch[i] = s - 1;
    const r = reach[i] ?? 0;
    if (r === 0) m.glow[i] = Math.max(0, g - WITHER);
    else if (s === 0 && blocked[i] === 0 && (r === 2 || front(prev, n, i % n, Math.floor(i / n)))) m.glow[i] = Math.min(255, g + GROW);
    if ((m.glow[i] ?? 0) >= LIT) lit++;
  }
  m.lit = lit;
  m.fuel[SIDE] += lit * LIGHT_PER_CELL * m.income[SIDE];
}

/** At the start of a match the glowing family's beacon has lit its whole round (they have lived there). */
export function seedGlow(m: Match): void {
  if (!FAMILY[m.family].glows) return;
  const reach = reachOf(m, sources(m));
  const blocked = bare(m);
  for (let i = 0; i < reach.length; i++) if ((reach[i] ?? 0) > 0 && blocked[i] === 0) m.glow[i] = 255;
}
