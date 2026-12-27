import type { Rng } from '../../core/rng';
import { angleDiff, angleOf, turnToward } from './facing';
import { flowDir, flowField, isOpen, nearestOpen, type FlowField, type Grid } from './flow';
import { assignSlots, formationSlots } from './formation';

// The look test's tanks (doc 122): they drive along a shared flow field to their own parking slots, turn their hulls
// the way they go, push apart and aim their turrets. stepTanks changes the world in place (300 tanks, every frame) but
// is deterministic: no clock, no randomness, no drawing.

export const TANK = {
  speed: 1.8, hullTurn: 3, turretTurn: 4,
  /** Centres stay 2 × radius apart. */
  radius: 0.5,
  /** Parked within this of the slot. */
  arrive: 0.12,
  /** Within this of its slot a tank steers straight at it. */
  near: 2,
  /** No progress for this long within `near`: someone is in the way, park. */
  stuckAfter: 1.5,
  /** No progress for this long anywhere: give up and park. */
  giveUp: 4,
  /** The share of a push a moving tank takes from a parked one. */
  movingPush: 0.8,
  /** A tank that reached its slot and was shoved further than this drives back. */
  drift: 0.4,
} as const;

export interface Tank {
  id: number;
  x: number;
  y: number;
  hull: number;
  turret: number;
  group: number;
  moving: boolean;
  /** Its parking slot. */
  sx: number;
  sy: number;
  /** Closest it has come to the slot, and for how long it has not come closer. */
  best: number;
  stuck: number;
  /** It reached its slot (so it drives back when shoved off it). */
  home: boolean;
  /** Wear level 0 (new) … 4 (run-down): only the look in this test (doc 121). */
  wear: number;
}

interface Order {
  x: number;
  y: number;
  field: FlowField;
}

export interface LookWorld {
  grid: Grid;
  tanks: Tank[];
  orders: Map<number, Order>;
  nextGroup: number;
  nextId: number;
  time: number;
}

export const makeWorld = (grid: Grid): LookWorld =>
  ({ grid, tanks: [], orders: new Map(), nextGroup: 1, nextId: 1, time: 0 });

export function addTank(w: LookWorld, x: number, y: number, hull = Math.PI, wear = 0): Tank {
  const t: Tank = {
    id: w.nextId++, x, y, hull, turret: hull, group: 0, moving: false, sx: x, sy: y, best: 0, stuck: 0, home: true, wear,
  };
  w.tanks.push(t);
  return t;
}

/** Sends the listed tanks to a world point as one group, each to its own slot around it (doc 122); a blocked point
 * becomes the nearest open cell's middle. */
export function orderMove(w: LookWorld, ids: readonly number[], x: number, y: number): void {
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  const [ox, oy] = isOpen(w.grid, cx, cy) ? [cx, cy] : nearestOpen(w.grid, cx, cy);
  const goal = ox === cx && oy === cy ? { x, y } : { x: ox + 0.5, y: oy + 0.5 };
  const field = flowField(w.grid, goal.x, goal.y);
  const chosen = new Set(ids);
  const tanks = w.tanks.filter((t) => chosen.has(t.id));
  const slots = formationSlots(w.grid, field, goal.x, goal.y, tanks.length);
  const pick = assignSlots(tanks, slots, goal.x, goal.y);
  const group = w.nextGroup++;
  tanks.forEach((t, i) => {
    const slot = slots[pick[i] ?? -1] ?? goal;
    Object.assign(t, { group, moving: true, sx: slot.x, sy: slot.y, best: Infinity, stuck: 0, home: false });
  });
  const live = new Set(w.tanks.map((t) => t.group));
  for (const g of [...w.orders.keys()]) if (!live.has(g)) w.orders.delete(g);
  w.orders.set(group, { ...goal, field });
}

/** Tanks in each cell, for neighbour checks. */
function buckets(w: LookWorld): Tank[][] {
  const out: Tank[][] = Array.from({ length: w.grid.w * w.grid.h }, () => []);
  for (const t of w.tanks) {
    const cx = Math.min(w.grid.w - 1, Math.max(0, Math.floor(t.x)));
    const cy = Math.min(w.grid.h - 1, Math.max(0, Math.floor(t.y)));
    out[cy * w.grid.w + cx]?.push(t);
  }
  return out;
}

function neighbours(w: LookWorld, cells: Tank[][], t: Tank, fn: (o: Tank) => void): void {
  const cx = Math.floor(t.x);
  const cy = Math.floor(t.y);
  for (let y = cy - 1; y <= cy + 1; y++) {
    for (let x = cx - 1; x <= cx + 1; x++) {
      if (x < 0 || y < 0 || x >= w.grid.w || y >= w.grid.h) continue;
      for (const o of cells[y * w.grid.w + x] ?? []) if (o !== t) fn(o);
    }
  }
}

/** Straight at the slot once near it, in the goal's cell or inside the formation's circle; else along the field. */
function direct(t: Tank, o: Order, d: number): boolean {
  const ring = Math.hypot(t.sx - o.x, t.sy - o.y) + 1.5;
  const inGoalCell = Math.floor(t.x) === o.field.gx && Math.floor(t.y) === o.field.gy;
  return d < TANK.near || inGoalCell || Math.hypot(t.x - o.x, t.y - o.y) < ring;
}

/** Heading straight for its slot but not getting closer: someone is in the way. (Along the field a tank may move
 * away from its slot to get round an obstacle, so only the straight run counts.) */
function blocked(t: Tank, d: number, dt: number): boolean {
  if (d < t.best - 0.05) {
    t.best = d;
    t.stuck = 0;
  } else t.stuck += dt;
  return (t.stuck > TANK.stuckAfter && d < TANK.near) || t.stuck > TANK.giveUp;
}

function drive(w: LookWorld, t: Tank, dt: number): void {
  const o = w.orders.get(t.group);
  if (!o) return void (t.moving = false);
  const d = Math.hypot(t.sx - t.x, t.sy - t.y);
  if (d < TANK.arrive) {
    t.home = true;
    return void (t.moving = false);
  }
  const straight = direct(t, o, d);
  if (straight && blocked(t, d, dt)) return void (t.moving = false);
  const dir = straight ? { x: (t.sx - t.x) / d, y: (t.sy - t.y) / d } : flowDir(o.field, t.x, t.y);
  if (dir.x === 0 && dir.y === 0) return void (t.moving = false);
  const want = angleOf(dir.x, dir.y);
  t.hull = turnToward(t.hull, want, TANK.hullTurn * dt);
  const slow = Math.max(0.15, 1 - Math.abs(angleDiff(t.hull, want)) / (Math.PI / 2));
  const step = TANK.speed * slow * dt;
  move(w, t, Math.sin(t.hull) * step, -Math.cos(t.hull) * step);
  t.turret = turnToward(t.turret, angleOf(o.x - t.x, o.y - t.y), TANK.turretTurn * dt);
}

/** Moves a tank, sliding along blocked cells instead of entering them. */
function move(w: LookWorld, t: Tank, dx: number, dy: number): void {
  if (isOpen(w.grid, Math.floor(t.x + dx), Math.floor(t.y))) t.x += dx;
  if (isOpen(w.grid, Math.floor(t.x), Math.floor(t.y + dy))) t.y += dy;
}

function separate(w: LookWorld, cells: Tank[][]): void {
  const min = TANK.radius * 2;
  for (const t of w.tanks) {
    neighbours(w, cells, t, (o) => {
      if (o.id < t.id) return;
      const dx = o.x - t.x;
      const dy = o.y - t.y;
      const d = Math.hypot(dx, dy);
      if (d >= min) return;
      const overlap = min - d;
      const share = t.moving === o.moving ? 0.5 : t.moving ? TANK.movingPush : 1 - TANK.movingPush;
      const [ux, uy] = d > 1e-6 ? [dx / d, dy / d] : [1, 0];
      move(w, t, -ux * overlap * share, -uy * overlap * share);
      move(w, o, ux * overlap * (1 - share), uy * overlap * (1 - share));
    });
  }
}

export function stepTanks(w: LookWorld, dt: number): void {
  w.time += dt;
  const cells = buckets(w);
  for (const t of w.tanks) {
    if (!t.moving && t.home && Math.hypot(t.x - t.sx, t.y - t.sy) > TANK.drift) {
      Object.assign(t, { moving: true, best: Infinity, stuck: 0 });
    }
    if (t.moving) drive(w, t, dt);
    else t.turret = turnToward(t.turret, t.hull + 0.7 * Math.sin(w.time * 0.6 + t.id), TANK.turretTurn * 0.25 * dt);
  }
  separate(w, cells);
}

/** `n` tanks at random open spots between columns x0 and x1 (the stress test); returns their ids. */
export function spawnTanks(w: LookWorld, n: number, rng: Rng, x0: number, x1: number): number[] {
  const ids: number[] = [];
  while (ids.length < n) {
    const x = rng.range(x0, x1);
    const y = rng.range(1, w.grid.h - 1);
    if (isOpen(w.grid, Math.floor(x), Math.floor(y))) ids.push(addTank(w, x, y, Math.PI / 2).id);
  }
  return ids;
}
