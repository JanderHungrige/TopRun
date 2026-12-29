import { BUILDINGS, canHit, UNITS } from '../../data/rts/match-kinds';
import { angleOf, turnToward } from './facing';
import { isBuilding, isUnit, targetOf, type Building, type Match, type Order, type Unit } from './match';
import { aboardOf, carries } from './carrier';
import { seesThing } from './fog';
import { isAir, lookFor, shoot } from './match-combat';
import { footprintClear, steerTo } from './match-move';
import { rectDist, spawnSpot, type Body } from './match-sites';
import { gunOf, weaponOf } from './match-tech';
import type { Buckets } from './spatial';
import { squadSize } from './squads';

// The commander's defences at work (doc 129): armed buildings shoot, bunkers hold infantry that shoots from inside,
// sandbags and trenches give cover.

const AIM_TURN = 5; // radians a second
const REACH = 0.3;
const BUNKER_RANGE = 1; // cells of range a unit gains inside a bunker

const rectBody = (b: Building): Body => ({ x: b.x, y: b.y, r: 0, rect: b });

/** An armed building's gun: keeps its target while it can, else takes the best in range; powered guns need full
 * power. */
export function stepArmed(m: Match, b: Building, dt: number, buckets: Buckets): void {
  const s = BUILDINGS[b.kind];
  const w = gunOf(m, b.side, b.kind);
  if (!w || !b.done) return;
  b.cooldown -= dt;
  if (s.powered && m.share[b.side] < 1) return;
  let t = b.target ? targetOf(m, b.target) : null;
  const far = (x: NonNullable<typeof t>): boolean => rectDist(x.x, x.y, b) - (x.cat === 'unit' ? UNITS[x.kind].radius : 0) > w.range;
  if (t && (far(t) || !canHit(w, isAir(t)) || !seesThing(m, b.side, t))) t = null;
  t ??= lookFor(m, b.side, rectBody(b), w, w.range, buckets);
  b.target = t?.id ?? 0;
  if (!t) return;
  b.aim = turnToward(b.aim, angleOf(t.x - b.x, t.y - b.y), AIM_TURN * dt);
  if (b.cooldown > 0) return;
  shoot(m, b, w, t, buckets);
  b.cooldown = w.cooldown;
}

/** Whether a unit can go into a bunker or a carrier: on foot (either side: a Warpack hauler, doc 200) and not large (a
 * Steward ferry takes no caller, bulwark or luminary, doc 205). */
export const canEnter = (u: Unit): boolean => !UNITS[u.kind].vehicle && !UNITS[u.kind].air && !UNITS[u.kind].large;

export const inside = (m: Match, b: { id: number }): Unit[] => m.units.filter((u) => u.inside === b.id && u.hp > 0);

/** The figures a bunker holds now (doc 152). */
export const aboard = (m: Match, b: Building): number => inside(m, b).reduce((n, u) => n + squadSize(u.kind), 0);

/** Walks to a bunker and goes in if there is room for its figures (a squad's full strength). */
export function stepEnter(m: Match, u: Unit, o: Extract<Order, { type: 'enter' }>, dt: number): void {
  const b = m.byId.get(o.bunker);
  if (isUnit(b)) return boardCarrier(m, u, b, dt);
  const holds = isBuilding(b) ? (BUILDINGS[b.kind].holds ?? 0) : 0;
  if (!isBuilding(b) || !b.done || b.hp <= 0 || aboard(m, b) + squadSize(u.kind) > holds) return void (u.order = { type: 'idle' });
  if (rectDist(u.x, u.y, b) - UNITS[u.kind].radius > REACH) return steerTo(m, u, b.x, b.y, dt, footprintClear(b.size));
  Object.assign(u, { inside: b.id, x: b.x, y: b.y, px: b.x, py: b.y, target: 0, home: false });
  u.order = { type: 'idle' };
}

/** Walks to an own infantry carrier, following it, and boards when it is close and its figures fit (doc 189). */
function boardCarrier(m: Match, u: Unit, c: Unit, dt: number): void {
  const fits = c.side === u.side && c.hp > 0 && c.inside === 0 && aboardOf(m, c) + squadSize(u.kind) <= carries(c);
  if (!fits) return void (u.order = { type: 'idle' });
  const gap = Math.hypot(c.x - u.x, c.y - u.y) - UNITS[u.kind].radius - UNITS[c.kind].radius;
  if (gap > REACH + 0.2) return steerTo(m, u, c.x, c.y, dt);
  Object.assign(u, { inside: c.id, x: c.x, y: c.y, px: c.x, py: c.y, target: 0, home: false });
  u.order = { type: 'idle' };
}

/** A unit in a bunker: it cannot move or be hit, and shoots from the bunker's edge a cell further than in the open. */
export function stepInside(m: Match, u: Unit, dt: number, buckets: Buckets): void {
  const b = m.byId.get(u.inside);
  if (!isBuilding(b) || b.hp <= 0) return;
  u.cooldown -= dt;
  const w = weaponOf(m, u.side, u.kind);
  const reach = w.range + BUNKER_RANGE;
  let t = u.target ? targetOf(m, u.target) : null;
  if (t && (rectDist(t.x, t.y, b) - (t.cat === 'unit' ? UNITS[t.kind].radius : 0) > reach || !seesThing(m, u.side, t))) t = null;
  t ??= lookFor(m, u.side, rectBody(b), w, reach, buckets);
  u.target = t?.id ?? 0;
  if (!t || u.cooldown > 0) return;
  shoot(m, u, w, t, buckets);
  [u.cooldown, u.exp] = [w.cooldown, u.exp + 1];
}

/** Lets everyone out of a bunker, next to it. */
export function unload(m: Match, b: Building): void {
  for (const u of inside(m, b)) {
    const at = spawnSpot(m, b, { x: b.x, y: b.cy + b.size + 1 });
    Object.assign(u, { inside: 0, x: at.x + ((u.id % 3) - 1) * 0.2, y: at.y, px: at.x, py: at.y, target: 0 });
    u.order = { type: 'idle' };
  }
}

/** Redraws the commander's cover from its finished sandbags and trenches (call when one is finished or lost). */
export function refreshCover(m: Match): void {
  m.cover.fill(0);
  for (const b of m.buildings) {
    const c = BUILDINGS[b.kind].cover;
    if (!c || !b.done || b.hp <= 0 || b.side !== 0) continue;
    const r = Math.ceil(c.reach);
    for (let y = Math.floor(b.y) - r; y <= Math.floor(b.y) + r; y++) {
      for (let x = Math.floor(b.x) - r; x <= Math.floor(b.x) + r; x++) {
        if (x < 0 || y < 0 || x >= m.cells || y >= m.cells || Math.hypot(x + 0.5 - b.x, y + 0.5 - b.y) > c.reach) continue;
        const i = y * m.cells + x;
        m.cover[i] = Math.min(m.cover[i] || 1, c.share);
      }
    }
  }
}
