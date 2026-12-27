import { BUILDINGS, UNITS } from '../../data/rts/match-kinds';
import { angleOf, turnToward } from './facing';
import { isUnit, targetOf, type Match, type Target, type Unit } from './match';
import { footprintClear, steerTo, TURRET_SPEED } from './match-move';
import { edgeDist } from './match-sites';
import type { Buckets } from './spatial';

// Fighting in a match (doc 124): looking for targets, chasing, firing, damage. Shots hit at once; the dead are
// buried at the end of the tick (match-step.ts).

const SCAN_EVERY = 0.25;
const LEASH = 2; // a found target further than sight + this is let go
const WARN_EVERY = 10;

/** Enemies that fight come first, then workers, then buildings; nearest within each. */
function tier(t: Target): number {
  if (!isUnit(t)) return 2;
  return UNITS[t.kind].worker ? 1 : 0;
}

function lookFor(m: Match, u: Unit, reach: number, buckets: Buckets): Target | null {
  let best: Target | null = null;
  let bestKey = Infinity;
  const consider = (t: Target): void => {
    if (t.side === u.side || t.hp <= 0) return;
    const d = edgeDist(u, t);
    const key = tier(t) * 1000 + d;
    if (d <= reach && key < bestKey) [best, bestKey] = [t, key];
  };
  buckets.near(u.x, u.y, reach + 1, consider);
  for (const b of m.buildings) if (b.side !== u.side) consider(b);
  return best;
}

/** Whether a unit looks for fights on its own now, and how far (0 = it does not). */
function lookReach(u: Unit): number {
  const s = UNITS[u.kind];
  const o = u.order;
  if (o.type === 'stop') return s.weapon.range;
  if (s.worker) return 0;
  if (o.type === 'idle' || o.type === 'attack' || (o.type === 'move' && o.attack)) return s.sight;
  return 0;
}

function pickTarget(m: Match, u: Unit, buckets: Buckets, dt: number): void {
  const o = u.order;
  if (o.type === 'attack') {
    const t = targetOf(m, o.target);
    if (t) return void ([u.target, u.chosen] = [t.id, true]);
    u.order = { type: 'idle' };
  }
  const hitter = u.hitBy ? targetOf(m, u.hitBy) : null;
  u.hitBy = 0;
  if (hitter && hitter.side !== u.side && u.order.type === 'idle') return void ([u.target, u.chosen] = [hitter.id, false]);
  u.scan -= dt;
  if (u.scan > 0) return;
  u.scan = SCAN_EVERY;
  const reach = lookReach(u);
  const t = reach > 0 ? lookFor(m, u, reach, buckets) : null;
  if (t) [u.target, u.chosen] = [t.id, false];
}

function warn(m: Match, t: Target): void {
  if (m.time - m.warned[t.side] < WARN_EVERY) return;
  m.warned[t.side] = m.time;
  m.events.push({ type: 'attacked', side: t.side, x: t.x, y: t.y });
}

/** What one hit does to a target: damage (with the bonus against vehicles) minus armour, never below 0.5. */
export function hitFor(u: Unit, t: Target, share = 1): number {
  const w = UNITS[u.kind].weapon;
  const vehicle = isUnit(t) && UNITS[t.kind].vehicle;
  const armour = isUnit(t) ? UNITS[t.kind].armour : BUILDINGS[t.kind].armour;
  return Math.max(0.5, (w.damage + (vehicle ? (w.vsVehicle ?? 0) : 0)) * share - armour);
}

/** Half damage to the target's enemies standing close round it. */
function splash(u: Unit, t: Target, r: number, buckets: Buckets): void {
  buckets.near(t.x, t.y, r + 1, (o) => {
    if (o === t || o.side === u.side || o.hp <= 0) return;
    if (Math.hypot(o.x - t.x, o.y - t.y) - UNITS[o.kind].radius <= r) o.hp -= hitFor(u, o, 0.5);
  });
}

function fire(m: Match, u: Unit, t: Target, buckets: Buckets): void {
  const w = UNITS[u.kind].weapon;
  t.hp -= hitFor(u, t);
  if (w.splash) splash(u, t, w.splash, buckets);
  u.cooldown = w.cooldown;
  u.exp += 1;
  if (isUnit(t)) t.hitBy = u.id;
  m.events.push({ type: 'shot', side: u.side, look: w.look, x0: u.x, y0: u.y, x1: t.x, y1: t.y });
  warn(m, t);
}

function letGo(u: Unit): void {
  u.target = 0;
  u.chosen = false;
  u.best = Infinity;
  u.stuck = 0;
  u.home = false;
}

/** The unit's fight this tick; true when it is busy fighting (in range or chasing), so it does not follow its order. */
export function stepCombat(m: Match, u: Unit, dt: number, buckets: Buckets): boolean {
  u.cooldown -= dt;
  const s = UNITS[u.kind];
  let t = u.target ? targetOf(m, u.target) : null;
  if (u.target && (!t || t.side === u.side)) letGo(u);
  if (!u.target) pickTarget(m, u, buckets, dt);
  t = u.target ? targetOf(m, u.target) : null;
  if (!t) return false;
  const d = edgeDist(u, t);
  const aim = angleOf(t.x - u.x, t.y - u.y);
  if (d <= s.weapon.range) {
    if (s.vehicle) u.turret = turnToward(u.turret, aim, TURRET_SPEED * dt);
    else u.hull = turnToward(u.hull, aim, 12 * dt);
    if (u.cooldown <= 0) fire(m, u, t, buckets);
    return true;
  }
  if (u.order.type === 'stop' || (!u.chosen && d > s.sight + LEASH)) {
    letGo(u);
    return false;
  }
  if (s.vehicle) u.turret = turnToward(u.turret, aim, TURRET_SPEED * dt);
  steerTo(m, u, t.x, t.y, dt, isUnit(t) ? 0 : footprintClear(t.size));
  return true;
}
