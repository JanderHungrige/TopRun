import { UNITS } from '../../data/rts/match-kinds';
import { angleDiff, angleOf, turnToward } from './facing';
import { flowDir, flowField, isOpen, nearestOpen, type FlowField } from './flow';
import { assignSlots, formationSlots } from './formation';
import type { Match, Unit } from './match';
import { groupWay, laneOf, pathGrid, wayOf } from './paths';
import type { Buckets } from './spatial';
import { stormPace } from './cry-state';
import { snarePace } from './snares';
import { FORD_PACE, kindAt } from './terrain';
import { thicketPace } from './thickets';
import { coldPace } from './cold';
import { onLake, shuns } from './ice';
import { sinCos } from './det-trig';

// How units get about in a match (docs 123, 130, 140): group moves to formation slots as in the look test (doc 122),
// single trips along cached flow fields, pushing apart, sliding along blocked cells, and leaving cells a building took.
// Each side moves on its own path grid (its gates open), striders on one with low cover open too (doc 170).

const FIELDS_MAX = 64;
const STRAIGHT = 3; // cells: closer than this a unit heads straight for its goal
const ARRIVE = 0.12;
const NEAR = 2;
const STUCK_AFTER = 1.5;
const GIVE_UP = 4;
const MOVING_PUSH = 0.8;
const DRIFT = 0.4;
const HULL_TURN = 3;
const BODY_TURN = 12;
const TURRET_TURN = 4;

/** A lane's flow field to a goal cell (a lane is a side, or side + 2 for striders, doc 170), from the cache. */
export function fieldTo(m: Match, lane: number, cx: number, cy: number): FlowField {
  const key = (lane * m.cells + cy) * m.cells + cx;
  const have = m.fields.get(key);
  if (have) {
    m.fields.delete(key);
    m.fields.set(key, have);
    return have;
  }
  const f = flowField(pathGrid(m, lane), cx + 0.5, cy + 0.5);
  m.fields.set(key, f);
  if (m.fields.size > FIELDS_MAX) {
    const first = m.fields.keys().next();
    if (!first.done) m.fields.delete(first.value);
  }
  return f;
}

/** Moves a unit, sliding along blocked cells instead of entering them; fliers just stay on the map (doc 130). */
function slide(m: Match, u: Unit, dx: number, dy: number): void {
  if (UNITS[u.kind].air) {
    u.x = Math.min(m.cells - 0.01, Math.max(0, u.x + dx));
    u.y = Math.min(m.cells - 0.01, Math.max(0, u.y + dy));
    return;
  }
  const g = pathGrid(m, laneOf(u));
  if (isOpen(g, Math.floor(u.x + dx), Math.floor(u.y))) u.x += dx;
  if (isOpen(g, Math.floor(u.x), Math.floor(u.y + dy))) u.y += dy;
}

/** One step in direction (dx, dy) (a unit vector): vehicles turn their hull first, others face it at once. */
export function advance(m: Match, u: Unit, dx: number, dy: number, dt: number, scale = 1): void {
  const s = UNITS[u.kind];
  const want = angleOf(dx, dy);
  const ford = !s.air && kindAt(m.ground, m.cells, u.x, u.y) === 'ford' ? FORD_PACE : 1;
  const speed = s.speed * stormPace(m, u) * snarePace(u) * ford * thicketPace(m, u) * coldPace(m, u);
  u.moving = true;
  if (!s.vehicle) {
    u.hull = turnToward(u.hull, want, BODY_TURN * dt);
    slide(m, u, dx * speed * scale * dt, dy * speed * scale * dt);
    return;
  }
  u.hull = turnToward(u.hull, want, HULL_TURN * dt);
  const slow = Math.max(0.15, 1 - Math.abs(angleDiff(u.hull, want)) / (Math.PI / 2));
  const step = speed * slow * scale * dt;
  const [sin, cos] = sinCos(u.hull); // not Math's: the same bits on every machine (doc 187)
  slide(m, u, sin * step, -cos * step);
}

/** No blocked cell on the way from (x0, y0) to (x1, y1), apart from those within `endClear` of the end (the goal's own
 * patch or building). */
function lineClear(m: Match, lane: number, x0: number, y0: number, x1: number, y1: number, endClear: number): boolean {
  const g = pathGrid(m, lane);
  const d = Math.hypot(x1 - x0, y1 - y0);
  for (let s = 0.25; s < d - endClear; s += 0.25) {
    const t = s / d;
    if (!isOpen(g, Math.floor(x0 + (x1 - x0) * t), Math.floor(y0 + (y1 - y0) * t))) return false;
  }
  return true;
}

/** Heads for a point: straight when it is close and nothing is in the way, else along the flow field to its cell.
 * `endClear`: how far round the point blocked cells belong to the goal itself (a patch, a building). */
export function steerTo(m: Match, u: Unit, x: number, y: number, dt: number, endClear = 0): void {
  const d = Math.hypot(x - u.x, y - u.y);
  if (d < 1e-3) return;
  let dir = { x: (x - u.x) / d, y: (y - u.y) / d };
  const way = wayOf(m, u);
  if (!UNITS[u.kind].air && (d >= STRAIGHT || !lineClear(m, way, u.x, u.y, x, y, endClear))) {
    const f = fieldTo(m, way, Math.max(0, Math.min(m.cells - 1, Math.floor(x))), Math.max(0, Math.min(m.cells - 1, Math.floor(y))));
    const along = flowDir(f, u.x, u.y);
    if (along.x !== 0 || along.y !== 0) dir = along;
    else if (shuns(m, u) && onLake(m, x, y)) return; // the heavy wait ashore for who is out on the ice (doc 268)
  }
  advance(m, u, dir.x, dir.y, dt);
}

/** How far round a building's middle its own cells reach. */
export const footprintClear = (size: number): number => size * 0.71 + 0.1;

/** Sends units to a point as one group, each to its own slot around it (doc 122). */
export function orderGroup(m: Match, units: readonly Unit[], x: number, y: number, attack: boolean): void {
  if (units.length === 0) return;
  const cx = Math.max(0, Math.min(m.cells - 1, Math.floor(x)));
  const cy = Math.max(0, Math.min(m.cells - 1, Math.floor(y)));
  const lane = groupWay(m, units, cx, cy);
  const g = pathGrid(m, lane);
  const [ox, oy] = isOpen(g, cx, cy) ? [cx, cy] : nearestOpen(g, cx, cy);
  const goal = ox === cx && oy === cy ? { x, y } : { x: ox + 0.5, y: oy + 0.5 };
  const field = fieldTo(m, lane, ox, oy);
  const spacing = Math.max(...units.map((u) => UNITS[u.kind].radius * 2 + 0.3));
  const slots = formationSlots(g, field, goal.x, goal.y, units.length, spacing);
  const pick = assignSlots(units, slots, goal.x, goal.y);
  const group = m.nextGroup++;
  units.forEach((u, i) => {
    const slot = slots[pick[i] ?? -1] ?? goal;
    Object.assign(u, { sx: slot.x, sy: slot.y, back: false, best: Infinity, stuck: 0, home: false, post: null });
    u.order = { type: 'move', group, attack };
  });
  m.groups.set(group, { ...goal, field, speed: Math.min(...units.map((u) => UNITS[u.kind].speed)) });
}

/** Not getting closer to its slot on a straight run: someone is in the way (the look test's rule, doc 122). */
function blocked(u: Unit, d: number, dt: number): boolean {
  if (d < u.best - 0.05) {
    u.best = d;
    u.stuck = 0;
  } else u.stuck += dt;
  return (u.stuck > STUCK_AFTER && d < NEAR) || u.stuck > GIVE_UP;
}

/** Along a group's field; one that stands where its way is shut (a heavy unit out on the ice, doc 268) takes its own. */
function wayOut(m: Match, u: Unit, f: FlowField): { x: number; y: number } {
  const dir = flowDir(f, u.x, u.y);
  return (dir.x === 0 && dir.y === 0) && onLake(m, u.x, u.y) ? flowDir(fieldTo(m, laneOf(u), f.gx, f.gy), u.x, u.y) : dir;
}

/** A group move: along the group's field, straight at the slot near the end; true once it is there (or gave up). */
export function driveGroup(m: Match, u: Unit, group: number, dt: number): boolean {
  const g = m.groups.get(group);
  const d = Math.hypot(u.sx - u.x, u.sy - u.y);
  if (!g || d < ARRIVE) return true;
  const ring = Math.hypot(u.sx - g.x, u.sy - g.y) + 1.5;
  const inGoal = Math.floor(u.x) === g.field.gx && Math.floor(u.y) === g.field.gy;
  const straight = UNITS[u.kind].air || d < NEAR || inGoal || Math.hypot(u.x - g.x, u.y - g.y) < ring;
  if (straight && blocked(u, d, dt)) return true;
  const dir = straight ? { x: (u.sx - u.x) / d, y: (u.sy - u.y) / d } : wayOut(m, u, g.field);
  if (dir.x === 0 && dir.y === 0) return true;
  advance(m, u, dir.x, dir.y, dt, g.speed / UNITS[u.kind].speed);
  return false;
}

/** A standing unit that was shoved off its slot drives back to it. */
export function keepSlot(m: Match, u: Unit, dt: number): void {
  if (!u.home) return;
  const d = Math.hypot(u.sx - u.x, u.sy - u.y);
  if (d > DRIFT) u.back = true;
  if (!u.back) return;
  if (d < ARRIVE) return void (u.back = false);
  advance(m, u, (u.sx - u.x) / d, (u.sy - u.y) / d, dt, 0.6);
}

/** Pushes overlapping units apart; workers busy mining pass through each other, fliers only push fliers. */
export function separate(m: Match, buckets: Buckets): void {
  for (const a of m.units) {
    if (a.hp <= 0 || a.inside !== 0) continue;
    const ra = UNITS[a.kind].radius;
    const air = UNITS[a.kind].air;
    buckets.near(a.x, a.y, 1.2, (b) => {
      if (b.id <= a.id || b.hp <= 0 || UNITS[b.kind].air !== air) return;
      if (a.order.type === 'gather' && b.order.type === 'gather') return;
      const [dugA, dugB] = [a.order.type === 'man', b.order.type === 'man'];
      if (a.side === b.side && (dugA || dugB)) return; // a trench is narrow: its squads let each other by (doc 252)
      const min = ra + UNITS[b.kind].radius;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d >= min) return;
      const share = dugA ? 0 : dugB ? 1 : a.moving === b.moving ? 0.5 : a.moving ? MOVING_PUSH : 1 - MOVING_PUSH;
      const [ux, uy] = d > 1e-6 ? [dx / d, dy / d] : [1, 0];
      slide(m, a, -ux * (min - d) * share, -uy * (min - d) * share);
      slide(m, b, ux * (min - d) * (1 - share), uy * (min - d) * (1 - share));
    });
  }
}

/** Units standing in a blocked cell (a building went up on them) step to the nearest open cell. */
export function eject(m: Match): void {
  for (const u of m.units) {
    const cx = Math.floor(u.x);
    const cy = Math.floor(u.y);
    const g = pathGrid(m, laneOf(u));
    if (u.hp <= 0 || u.inside !== 0 || UNITS[u.kind].air || isOpen(g, cx, cy)) continue;
    const [ox, oy] = nearestOpen(g, cx, cy);
    u.x = ox + 0.5 + ((u.id % 5) - 2) * 0.08;
    u.y = oy + 0.5;
  }
}

/** Turns a vehicle's turret back to its hull when it has nothing to aim at. */
export function restTurret(u: Unit, dt: number): void {
  u.turret = UNITS[u.kind].vehicle ? turnToward(u.turret, u.hull, TURRET_TURN * dt) : u.hull;
}

export const TURRET_SPEED = TURRET_TURN;
