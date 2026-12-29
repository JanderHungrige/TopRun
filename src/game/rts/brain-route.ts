import { flowField, isOpen, type FlowField } from './flow';
import type { Building, Match } from './match';
import { KIND } from './terrain';

// The way on foot between two main buildings (doc 187). The brains' staging points lie along it, so on a map with
// plateaus and canyons they gather by their own ramp, on the near side of a canyon, never at a cliff's foot that the
// straight line between the bases crosses. Worked out again when a bridge falls or rises, and every half minute.

type Point = { x: number; y: number };

interface Route {
  key: string;
  /** Cell centres from the home building's door to the foe's. */
  cells: Point[];
}

const routes = new WeakMap<Match, Map<number, Route>>();
const REFRESH = 30;

const levelAt = (m: Match, x: number, y: number): number => m.ground.level[y * m.cells + x] ?? 0;

/** The open cells round a building's footprint on its own level. */
function door(m: Match, b: Building): [number, number][] {
  const out: [number, number][] = [];
  const lv = levelAt(m, b.cx, b.cy);
  for (let y = b.cy - 1; y <= b.cy + b.size; y++) {
    for (let x = b.cx - 1; x <= b.cx + b.size; x++) {
      const edge = x < b.cx || y < b.cy || x >= b.cx + b.size || y >= b.cy + b.size;
      if (edge && isOpen(m.grid, x, y) && levelAt(m, x, y) === lv) out.push([x, y]);
    }
  }
  return out;
}

function walk(m: Match, f: FlowField, from: readonly [number, number][]): Point[] {
  const n = m.cells;
  let best: [number, number] | null = null;
  for (const c of from) {
    const d = f.dist[c[1] * n + c[0]] ?? -1;
    if (d >= 0 && (!best || d < (f.dist[best[1] * n + best[0]] ?? 0))) best = c;
  }
  if (!best) return [];
  const out: Point[] = [];
  let [x, y] = best;
  for (let i = 0; i < n * 4; i++) {
    out.push({ x: x + 0.5, y: y + 0.5 });
    const sx = f.dx[y * n + x] ?? 0;
    const sy = f.dy[y * n + x] ?? 0;
    if (sx === 0 && sy === 0) break;
    [x, y] = [x + sx, y + sy];
  }
  return out;
}

/** The way from `home` to `foe` on foot, as cell centres (empty when there is none). */
export function routeBetween(m: Match, home: Building, foe: Building): Point[] {
  const key = `${foe.id}:${Math.floor(m.time / REFRESH)}:${m.ground.bridges.map((b) => (b.up ? 1 : 0)).join('')}`;
  let mine = routes.get(m);
  if (!mine) routes.set(m, (mine = new Map()));
  const have = mine.get(home.id);
  if (have && have.key === key) return have.cells;
  const goal = door(m, foe).sort((a, b) => Math.hypot(a[0] - foe.x, a[1] - foe.y) - Math.hypot(b[0] - foe.x, b[1] - foe.y))[0];
  const cells = goal ? walk(m, flowField(m.grid, goal[0] + 0.5, goal[1] + 0.5), door(m, home)) : [];
  mine.set(home.id, { key, cells });
  return cells;
}

/** The point `ahead` cells along a route (its last point when the route is shorter), or null for an empty route. */
export function alongRoute(cells: readonly Point[], ahead: number): Point | null {
  const first = cells[0];
  if (!first) return null;
  let left = ahead;
  for (let i = 1; i < cells.length; i++) {
    const a = cells[i - 1] ?? first;
    const b = cells[i] ?? first;
    const step = Math.hypot(b.x - a.x, b.y - a.y);
    if (left <= step) return { x: a.x + ((b.x - a.x) * left) / step, y: a.y + ((b.y - a.y) * left) / step };
    left -= step;
  }
  return cells[cells.length - 1] ?? first;
}

/** How far along a route its start's level reaches: the distance to two cells short of where it first leaves that
 * level or steps onto a ramp (a plateau's ramp top), or Infinity when it never does. */
export function levelReach(m: Match, cells: readonly Point[]): number {
  const first = cells[0];
  if (!first) return Infinity;
  const n = m.cells;
  const at = (p: Point): number => Math.floor(p.y) * n + Math.floor(p.x);
  const lv = m.ground.level[at(first)] ?? 0;
  let dist = 0;
  const steps: number[] = [0];
  for (let i = 1; i < cells.length; i++) {
    const [a, b] = [cells[i - 1] ?? first, cells[i] ?? first];
    dist += Math.hypot(b.x - a.x, b.y - a.y);
    steps.push(dist);
    if ((m.ground.level[at(b)] ?? 0) !== lv || m.ground.kind[at(b)] === KIND.ramp) return Math.max(0, steps[Math.max(0, i - 2)] ?? 0);
  }
  return Infinity;
}
