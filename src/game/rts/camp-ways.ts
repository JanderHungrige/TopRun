import { BUILDINGS } from '../../data/rts/match-kinds';
import { cellHash } from './cell-hash';
import { NEAR, wallGap } from './camp-life';
import type { Building, Match } from './match';
import type { Print } from './tracks';

// The camp's trodden ways (doc 239), pure: people nobody commands go from door to door, so between buildings that stand
// together boot prints gather and wear into paths (`GroundWear`, doc 236). A way bows a little, never runs through a
// wall, and goes when one of its buildings goes. Looks only.

export interface Way {
  a: { x: number; y: number };
  b: { x: number; y: number };
  /** The bow's middle point. */
  mid: { x: number; y: number };
  length: number;
}

export interface Ways {
  list: Way[];
  /** The buildings the list was made for. */
  key: string;
  count: number;
  walked: number;
}

/** Seconds between two rounds of steps; how faint a step nobody was seen to take shows. */
export const WALK = 0.5;
export const WALK_FAINT = 0.4;
const WEIGHT = 1.6;
/** Ways a building has at most. */
const WAYS = 2;
const CHECK = 0.3; // cells between two looks at whether a way is free

export const newWays = (): Ways => ({ list: [], key: '', count: 0, walked: -Infinity });

/** Where people come out: before the middle of the south wall. */
const door = (b: Building): { x: number; y: number } => ({ x: b.cx + b.size / 2, y: b.cy + b.size + 0.3 });

export function wayAt(w: Way, t: number): { x: number; y: number; angle: number } {
  const u = 1 - t;
  const at = (a: number, m: number, b: number): number => u * u * a + 2 * u * t * m + t * t * b;
  const slope = (a: number, m: number, b: number): number => 2 * u * (m - a) + 2 * t * (b - m);
  const [dx, dy] = [slope(w.a.x, w.mid.x, w.b.x), slope(w.a.y, w.mid.y, w.b.y)];
  return { x: at(w.a.x, w.mid.x, w.b.x), y: at(w.a.y, w.mid.y, w.b.y), angle: Math.atan2(dx, -dy) };
}

const free = (m: Match, w: Way): boolean => {
  const n = Math.ceil(w.length / CHECK);
  for (let i = 0; i <= n; i++) {
    const p = wayAt(w, i / n);
    if (m.grid.blocked[Math.floor(p.y) * m.cells + Math.floor(p.x)] !== 0) return false;
  }
  return true;
};

/** A free way between two doors: a slight bow to one side, else to the other, else a wide one round a corner. */
export function wayBetween(m: Match, a: Building, b: Building): Way | null {
  const [p, q] = [door(a), door(b)];
  const length = Math.hypot(q.x - p.x, q.y - p.y);
  if (length < 0.8) return null;
  const [nx, ny] = [-(q.y - p.y) / length, (q.x - p.x) / length];
  const first = cellHash(a.cx + b.cx, a.cy + b.cy, 2) ? 1 : -1;
  for (const bow of [0.16 * first, -0.16 * first, 0.55, -0.55, 0.95, -0.95]) {
    const k = bow * length;
    const w = { a: p, b: q, mid: { x: (p.x + q.x) / 2 + nx * k, y: (p.y + q.y) / 2 + ny * k }, length: length * (1 + bow * bow) };
    if (free(m, w)) return w;
  }
  return null;
}

const housed = (m: Match): Building[] => m.buildings.filter((b) => b.side === 0 && b.done && BUILDINGS[b.kind].solid && b.size > 1);

/** Each building's ways to its nearest neighbours, every way once. */
export function waysOf(m: Match): Way[] {
  const all = housed(m);
  const done = new Set<number>();
  const out: Way[] = [];
  for (const b of all) {
    const near = all.filter((o) => o !== b && wallGap(b, o) <= NEAR).sort((p, q) => wallGap(b, p) - wallGap(b, q) || p.id - q.id);
    for (const o of near.slice(0, WAYS)) {
      const key = Math.min(b.id, o.id) * 100000 + Math.max(b.id, o.id);
      if (done.has(key)) continue;
      done.add(key);
      const w = wayBetween(m, b, o);
      if (w) out.push(w);
    }
  }
  return out;
}

/** The steps due this tick: one on every way each round, here and there along it, a little beside its middle. */
export function campSteps(m: Match, w: Ways): Print[] {
  if (m.time - w.walked < WALK) return [];
  w.walked = m.time;
  const key = m.buildings.filter((b) => b.side === 0 && b.done).map((b) => b.id).join();
  if (key !== w.key) [w.key, w.list] = [key, waysOf(m)];
  w.count += 1;
  return w.list.map((way, i) => {
    const r = (salt: number): number => cellHash(w.count * 31 + salt, i * 97 + salt * 5, 1024) / 1024;
    const p = wayAt(way, r(1));
    const [side, back] = [(r(2) + r(3) - 1) * 0.22, r(4) < 0.5 ? Math.PI : 0];
    return { x: p.x + Math.cos(p.angle) * side, y: p.y + Math.sin(p.angle) * side, angle: p.angle + back, kind: 'boot', weight: WEIGHT, faint: WALK_FAINT };
  });
}
