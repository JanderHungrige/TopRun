import { BUILDINGS, SITE_HP, UNITS, type Side } from '../../data/rts/match-kinds';
import { mainKind } from '../../data/rts/families';
import { addBuilding, isUnit, type Building, type Match, type Refusal, type Unit } from './match';
import { findSite, spawnSpot } from './match-sites';

// Rifts (doc 163): a caller opens one where it stands; for 45 seconds new fighters step out of it and idle ones are
// pulled through from home, one every 2 seconds. It closes when its time is up, its caller dies or it is destroyed.

export const RIFT_COOLDOWN = 60;
export const RIFT_LIFE = 45;
const PULL_EVERY = 40; // ticks
export const PULL_MAX = 8;
const HOME = 12; // cells from a main building: at home
const FAR = 15; // cells from the rift: worth pulling

const alive = (m: Match, id: number): boolean => {
  const t = m.byId.get(id);
  return isUnit(t) && t.hp > 0;
};

/** A caller opens a rift by itself; refused while it recharges, without the light, or with no room. */
export function openRift(m: Match, side: Side, caller: Unit): Refusal | null {
  if (caller.kind !== 'caller' || caller.side !== side) return 'kind';
  if (caller.charge > 0) return 'locked';
  const price = BUILDINGS.rift.fuel;
  if (m.fuel[side] < price) return 'fuel';
  const at = findSite(m, side, 'rift', caller.x, caller.y);
  if (!at) return 'place';
  m.fuel[side] -= price;
  const rift = addBuilding(m, side, 'rift', at.cx, at.cy, false);
  Object.assign(rift, { link: caller.id, life: RIFT_LIFE });
  caller.charge = RIFT_COOLDOWN;
  m.events.push({ type: 'rift', side, x: rift.x, y: rift.y });
  return null;
}

/** The side's newest open rift (fighters step out of it), if any. */
export function openRiftOf(m: Match, side: Side): Building | null {
  let best: Building | null = null;
  for (const b of m.buildings) if (b.kind === 'rift' && b.side === side && b.done && b.hp > 0) best = b;
  return best;
}

function setDown(m: Match, rift: Building, u: Unit): void {
  const at = spawnSpot(m, rift, { x: rift.x, y: rift.y + rift.size });
  Object.assign(u, { x: at.x, y: at.y, px: at.x, py: at.y, sx: at.x, sy: at.y, order: { type: 'idle' }, target: 0 });
  m.events.push({ type: 'stepped', side: rift.side, x: at.x, y: at.y });
}

/** One idle fighter from home through the rift. */
function pull(m: Match, rift: Building): void {
  const homes = m.buildings.filter((b) => b.side === rift.side && b.kind === mainKind(m, rift.side));
  const u = m.units.find((c) =>
    c.side === rift.side && c.hp > 0 && !UNITS[c.kind].worker && c.order.type === 'idle' && c.target === 0 &&
    Math.hypot(c.x - rift.x, c.y - rift.y) > FAR && homes.some((h) => Math.hypot(c.x - h.x, c.y - h.y) < HOME));
  if (!u) return;
  setDown(m, rift, u);
  rift.pulled += 1;
}

function close(m: Match, rift: Building): void {
  rift.hp = 0;
  m.byId.delete(rift.id);
  m.events.push({ type: 'riftClosed', side: rift.side, x: rift.x, y: rift.y });
}

/** A rift's tick: opening, its time, its caller, the pull. */
function stepRift(m: Match, rift: Building, dt: number): void {
  if (!rift.done) {
    rift.progress = Math.min(1, rift.progress + dt / BUILDINGS.rift.time);
    rift.hp = Math.min(BUILDINGS.rift.hp, rift.hp + (BUILDINGS.rift.hp * (1 - SITE_HP) * dt) / BUILDINGS.rift.time);
    rift.done = rift.progress >= 1;
  } else rift.life -= dt;
  if (rift.life <= 0 || !alive(m, rift.link)) return close(m, rift);
  if (rift.done && rift.pulled < PULL_MAX && m.tick % PULL_EVERY === 0) pull(m, rift);
}

/** Every rift's tick and the callers' recharge. */
export function stepRifts(m: Match, dt: number): void {
  for (const u of m.units) if (u.charge > 0) u.charge = Math.max(0, u.charge - dt);
  if (!m.buildings.some((b) => b.kind === 'rift')) return;
  for (const b of m.buildings) if (b.kind === 'rift' && b.hp > 0) stepRift(m, b, dt);
  m.buildings = m.buildings.filter((b) => b.kind !== 'rift' || b.hp > 0 || m.byId.has(b.id));
}

/** Where a fighter a building of `side` has just trained steps out: an open rift's edge, or null for the building's. */
export function arrivalFor(m: Match, side: Side, worker: boolean): { x: number; y: number } | null {
  const rift = worker ? null : openRiftOf(m, side);
  if (!rift) return null;
  const at = spawnSpot(m, rift, { x: rift.x, y: rift.y + rift.size });
  m.events.push({ type: 'stepped', side, x: at.x, y: at.y });
  return at;
}
