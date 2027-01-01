import { BUILDINGS, SIDES, UNITS, type Side } from '../../data/rts/match-kinds';
import { other, type Building, type Match, type Target, type Unit } from './match';
import { FLARE_RADIUS, markHidden } from './recon';
import { AIR_VIEW, REVEAL, sightAt } from './terrain';
import { greenHides, greenHidesPoint, inGreen } from './thickets';
import { veiled } from './veil';

// Fog of war (docs 139, 169, 184): what each side sees now and has explored, and the enemy buildings it remembers as it
// last saw them. Worked out every VISION_EVERY ticks from every live unit's and building's sight; no line of sight, but
// the high ground: a cell is seen only from its own sight level or above (fliers and flares see every level), and the
// jungle's green only from within two cells (doc 223).

export const VISION_EVERY = 4;
const SITE_SIGHT = 3;

/** Cell offsets (dx, dy pairs) within radius r of a cell's middle, by r in half cells. */
const discs = new Map<number, Int16Array>();

function disc(r: number): Int16Array {
  const key = Math.round(r * 2);
  const have = discs.get(key);
  if (have) return have;
  const rr = key / 2;
  const out: number[] = [];
  for (let dy = -Math.ceil(rr); dy <= Math.ceil(rr); dy++) {
    for (let dx = -Math.ceil(rr); dx <= Math.ceil(rr); dx++) if (dx * dx + dy * dy <= rr * rr) out.push(dx, dy);
  }
  const d = Int16Array.from(out);
  discs.set(key, d);
  return d;
}

/** Marks the cells within r of a point seen for a side, those whose sight level is not above `from` and that the green
 * does not hide. */
function stamp(m: Match, side: Side, x: number, y: number, r: number, from = AIR_VIEW): void {
  const [seen, sight] = [m.seen[side], m.ground.sight];
  const [cx, cy] = [Math.floor(x), Math.floor(y)];
  const d = disc(r);
  const air = from === AIR_VIEW;
  for (let i = 0; i < d.length; i += 2) {
    const [dx, dy] = [d[i] ?? 0, d[i + 1] ?? 0];
    const [gx, gy] = [cx + dx, cy + dy];
    const at = gy * m.cells + gx;
    if (gx < 0 || gy < 0 || gx >= m.cells || gy >= m.cells || (sight[at] ?? 0) > from) continue;
    if (!greenHides(m.ground, at, dx, dy, air)) seen[at] = 1;
  }
}

/** The level a unit sees from: a flier every level, else its cell's (doc 184). */
export const viewOf = (m: Match, u: Unit): number => (UNITS[u.kind].air ? AIR_VIEW : sightAt(m.ground, m.cells, u.x, u.y));
const viewOfBuilding = (m: Match, b: Building): number => sightAt(m.ground, m.cells, b.cx, b.cy);
const below = (m: Match, from: number, x: number, y: number): boolean => sightAt(m.ground, m.cells, x, y) <= from;
/** Seen from (vx, vy) at level `from`: not above it, not hidden in the green. */
const open = (m: Match, from: number, vx: number, vy: number, x: number, y: number): boolean =>
  below(m, from, x, y) && !greenHidesPoint(m, vx, vy, x, y, from === AIR_VIEW);

/** Whether a side sees the cell under a world point now (always, without fog). */
export function sees(m: Match, side: Side, x: number, y: number): boolean {
  if (!m.fog) return true;
  const [cx, cy] = [Math.floor(x), Math.floor(y)];
  return cx >= 0 && cy >= 0 && cx < m.cells && cy < m.cells && m.seen[side][cy * m.cells + cx] === 1;
}

/** Whether a side has ever seen the cell under a world point. */
export function explored(m: Match, side: Side, x: number, y: number): boolean {
  if (!m.fog) return true;
  const [cx, cy] = [Math.floor(x), Math.floor(y)];
  return cx >= 0 && cy >= 0 && cx < m.cells && cy < m.cells && m.explored[side][cy * m.cells + cx] === 1;
}

/** Whether any cell of a building's footprint is seen. */
function seesRect(m: Match, side: Side, b: { cx: number; cy: number; size: number }): boolean {
  for (let y = b.cy; y < b.cy + b.size; y++) for (let x = b.cx; x < b.cx + b.size; x++) if (sees(m, side, x, y)) return true;
  return false;
}

/** Whether a side sees a unit (its cell; never an enemy's hidden sniper, doc 169) or a building (any of its cells). */
export const seesThing = (m: Match, side: Side, t: Target): boolean =>
  t.cat === 'unit' ? !(t.hidden && t.side !== side) && sees(m, side, t.x, t.y) : seesRect(m, side, t);

/** Whether one of a side's units or buildings has a point in sight right now (for orders, which come between vision
 * updates). */
export function spotted(m: Match, side: Side, x: number, y: number): boolean {
  if (!m.fog) return true;
  for (const u of m.units) {
    if (u.side !== side || u.hp <= 0 || u.inside !== 0 || Math.hypot(u.x - x, u.y - y) > UNITS[u.kind].sight) continue;
    if (open(m, viewOf(m, u), u.x, u.y, x, y)) return true;
  }
  return m.buildings.some(
    (b) => b.side === side && b.hp > 0 && Math.hypot(b.x - x, b.y - y) <= buildingSight(b) && open(m, viewOfBuilding(m, b), b.x, b.y, x, y),
  );
}

/** A unit or building firing down from the high ground, or a unit firing from the green, is shown to the side it fires
 * at for REVEAL seconds (docs 184, 223). */
export function giveAway(m: Match, by: Unit | Building, t: Target): void {
  const from = by.cat === 'unit' ? viewOf(m, by) : viewOfBuilding(m, by);
  const high = from !== AIR_VIEW && from > sightAt(m.ground, m.cells, t.x, t.y);
  if (!high && !(by.cat === 'unit' && (inGreen(m, by) || veiled(m, by)))) return;
  const have = m.ground.reveals.find((r) => r.id === by.id && r.side === t.side);
  if (have) have.t = REVEAL;
  else m.ground.reveals.push({ id: by.id, side: t.side, t: REVEAL });
}

/** Keeps each side's copies of the enemy buildings it sees, and forgets those it sees are gone. */
function remember(m: Match): void {
  for (const side of SIDES) {
    const memory = m.memory[side];
    for (const b of m.buildings) {
      if (b.side !== other(side) || b.hp <= 0 || !seesRect(m, side, b)) continue;
      memory.set(b.id, { ...b, queue: [], rally: null });
    }
    for (const [id, copy] of memory) if (!m.byId.has(id) && seesRect(m, side, copy)) memory.delete(id);
  }
}

/** How far a building sees: its sight beyond its edge (a site only a little). */
const buildingSight = (b: Building): number => (b.done ? BUILDINGS[b.kind].sight + b.size / 2 : SITE_SIGHT);

/** Works out what both sides see now (flares light the fog too, doc 169) and adds it to what they have explored; and
 * which camouflaged units are hidden, with or without fog. */
export function updateVision(m: Match): void {
  markHidden(m);
  if (!m.fog) return;
  for (const side of SIDES) m.seen[side].fill(0);
  for (const u of m.units) if (u.hp > 0 && u.inside === 0) stamp(m, u.side, u.x, u.y, UNITS[u.kind].sight, viewOf(m, u));
  for (const b of m.buildings) if (b.hp > 0 && b.kind !== 'cocoon') stamp(m, b.side, b.x, b.y, buildingSight(b), viewOfBuilding(m, b));
  for (const f of m.flares) stamp(m, f.side, f.x, f.y, FLARE_RADIUS);
  for (const r of m.ground.reveals) {
    const t = m.byId.get(r.id);
    if (t && (t.cat === 'unit' || t.cat === 'building')) stamp(m, r.side, t.x, t.y, 1);
  }
  for (const side of SIDES) {
    const [seen, known] = [m.seen[side], m.explored[side]];
    for (let i = 0; i < seen.length; i++) known[i] = (known[i] ?? 0) | (seen[i] ?? 0);
  }
  remember(m);
}

/** The enemy buildings a side knows of: those it sees now and the copies it remembers. */
export function knownBuildings(m: Match, side: Side): Building[] {
  if (!m.fog) return m.buildings.filter((b) => b.side !== side && b.hp > 0);
  return [...m.memory[side].values()];
}
