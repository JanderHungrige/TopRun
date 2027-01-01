import { mainKind } from '../../data/rts/families';
import { BUILDINGS, builds, gathers, UNITS, type BuildingKind, type Side, type UnitKind } from '../../data/rts/match-kinds';
import { other, type Building, type Match, type Patch, type Unit } from './match';
import { seesThing } from './fog';
import { canPay, priceOf } from './match-cost';
import { issue } from './match-orders';
import { power } from './match-power';
import { findSite } from './match-sites';
import { locked } from './match-tech';
import { enemyMains, mineBuilding, mineUnit } from './allies';
import { alongRoute, levelReach, routeBetween } from './brain-route';

// Helpers for brains (docs 125, 126): what a side has, where the enemy is, and the chores every brain does (keep
// workers mining, put up a building near a point). Brains only act through issue(), like a player.

export const unitsOf = (m: Match, side: Side, kind?: UnitKind): Unit[] =>
  m.units.filter((u) => u.side === side && u.hp > 0 && !u.held && !u.wild && (kind === undefined || u.kind === kind) && mineUnit(m, side, u.kind));

export const buildingsOf = (m: Match, side: Side, kind?: BuildingKind): Building[] =>
  m.buildings.filter((b) => b.side === side && b.hp > 0 && !b.held && (kind === undefined ? b.kind !== 'cocoon' : b.kind === kind) && mineBuilding(m, side, b.kind));

export const armyOf = (m: Match, side: Side): Unit[] => unitsOf(m, side).filter((u) => !UNITS[u.kind].worker);

/** A side's first main building; an allied camp whose own has fallen takes its ally's (doc 261). */
export const mainOf = (m: Match, side: Side): Building | null =>
  buildingsOf(m, side, mainKind(m, side))[0] ?? (side === 1 && m.camps.length > 0 ? enemyMains(m)[0] : undefined) ?? null;

/** Units of a kind alive plus those queued in buildings. */
export function countWithQueued(m: Match, side: Side, kind: UnitKind): number {
  let n = unitsOf(m, side, kind).length;
  for (const b of buildingsOf(m, side)) n += b.queue.filter((k) => k === kind).length;
  return n;
}

/** Buildings of a kind standing, growing, or on a worker's way to be started. */
export function countWithPlanned(m: Match, side: Side, kind: BuildingKind): number {
  const planned = unitsOf(m, side).filter((u) => u.order.type === 'build' && u.order.kind === kind && u.order.site === 0);
  return buildingsOf(m, side, kind).length + planned.length;
}

export const growing = (m: Match, side: Side, kind: BuildingKind): boolean =>
  buildingsOf(m, side, kind).some((b) => !b.done) || countWithPlanned(m, side, kind) > buildingsOf(m, side, kind).length;

/** The patch for a worker: near a drop-off, fewest workers on it first, then nearest. */
function patchFor(m: Match, side: Side, x: number, y: number): Patch | null {
  const on = new Map<number, number>();
  for (const u of unitsOf(m, side)) if (u.order.type === 'gather') on.set(u.order.patch, (on.get(u.order.patch) ?? 0) + 1);
  const drops = buildingsOf(m, side).filter((b) => b.done && BUILDINGS[b.kind].dropOff);
  let best: Patch | null = null;
  let bestKey = Infinity;
  for (const p of m.patches) {
    if (p.amount <= 0 || !drops.some((b) => Math.hypot(b.x - p.x, b.y - p.y) < 10)) continue;
    const key = (on.get(p.id) ?? 0) * 100 + Math.hypot(p.x - x, p.y - y);
    if (key < bestKey) [best, bestKey] = [p, key];
  }
  return best;
}

/** Idle gatherers go mining, spread over the patches near a drop-off. */
export function putIdleToWork(m: Match, side: Side): void {
  for (const u of unitsOf(m, side)) {
    if (!gathers(u.kind) || (u.order.type !== 'idle' && u.order.type !== 'stop')) continue;
    const p = patchFor(m, side, u.x, u.y);
    if (p) issue(m, side, { type: 'gather', ids: [u.id], patch: p.id });
  }
}

/** A point `ahead` cells from the side's main building toward the enemy's: along the way on foot (doc 187), or, for a
 * point behind the base (`ahead` below 0), straight back from where that way leaves. `prey`: another goal than the main. */
export function staging(m: Match, side: Side, ahead: number, prey: Building | null = null): { x: number; y: number } {
  const home = mainOf(m, side);
  const foe = prey ?? mainOf(m, other(side));
  if (!home) return { x: m.cells / 2, y: m.cells / 2 };
  if (!foe) return { x: home.x, y: home.y };
  const route = routeBetween(m, home, foe);
  const on = ahead >= 0 ? alongRoute(route, ahead) : null;
  if (on) return on;
  const toward = alongRoute(route, 6) ?? foe;
  const d = Math.hypot(toward.x - home.x, toward.y - home.y) || 1;
  return { x: home.x + ((toward.x - home.x) / d) * ahead, y: home.y + ((toward.y - home.y) / d) * ahead };
}

/** The ground level under a point (doc 184). */
export const levelAt = (m: Match, p: { x: number; y: number }): number =>
  m.ground.level[Math.floor(p.y) * m.cells + Math.floor(p.x)] ?? 0;

/** Production stands this far behind the top of the main's ramp, where the defences go (doc 187). */
export const BEHIND_FRONT = 3;

/** Like staging, but never past the top of the main's own ramp, and `back` cells short of it: the army gathers and the
 * defences stand at the top, production behind them (doc 187). On a main without a ramp this is staging. */
export function homeStaging(m: Match, side: Side, ahead: number, back = 0): { x: number; y: number } {
  const home = mainOf(m, side);
  const foe = mainOf(m, other(side));
  if (!home || !foe || ahead < 0) return staging(m, side, ahead);
  const route = routeBetween(m, home, foe);
  return alongRoute(route, Math.max(0, Math.min(ahead, levelReach(m, route) - back))) ?? staging(m, side, ahead);
}

/** Whether a builder is free for a new job: a pioneer team idle or mending (doc 167), a worker that does both while it
 * mines. */
function free(u: Unit): boolean {
  if (UNITS[u.kind].job === 'build') return u.order.type === 'idle' || u.order.type === 'stop' || u.order.type === 'repair';
  return u.order.type === 'gather';
}

/** The free builder nearest a point (one not carrying first), or null. */
export function freeBuilder(m: Match, side: Side, at: { x: number; y: number }): Unit | null {
  const near = (a: Unit, b: Unit): number => Math.hypot(a.x - at.x, a.y - at.y) - Math.hypot(b.x - at.x, b.y - at.y);
  const all = unitsOf(m, side).filter((u) => builds(u.kind) && u.inside === 0 && free(u)).sort(near);
  return all.find((u) => u.carry === 0) ?? all[0] ?? null;
}

/** Starts a building near a point with a free builder. True if the order went through. */
export function buildNear(m: Match, side: Side, kind: BuildingKind, at: { x: number; y: number }): boolean {
  if (!canPay(m, side, priceOf(kind)) || locked(m, side, kind)) return false;
  const site = findSite(m, side, kind, at.x, at.y);
  const worker = site ? freeBuilder(m, side, { x: site.cx, y: site.cy }) : null;
  if (!site || !worker) return false;
  return issue(m, side, { type: 'build', id: worker.id, kind, cx: site.cx, cy: site.cy }) === null;
}

/** The enemy unit nearest to any of the side's buildings, if one is within `radius` and seen (`all`: seen or not). */
export function threat(m: Match, side: Side, radius: number, all = false): Unit | null {
  let best: Unit | null = null;
  let bestD = radius;
  for (const b of buildingsOf(m, side)) {
    for (const u of m.units) {
      if (u.side === side || u.hp <= 0 || u.hidden || (!all && !seesThing(m, side, u))) continue;
      const d = Math.hypot(u.x - b.x, u.y - b.y) - b.size / 2;
      if (d < bestD) [best, bestD] = [u, d];
    }
  }
  return best;
}

/** Sends units on an attack-move unless they are already on one to about the same place. */
export function attackMove(m: Match, side: Side, units: readonly Unit[], x: number, y: number): void {
  const fresh = units.filter((u) => {
    if (u.order.type !== 'move' || !u.order.attack) return true;
    const g = m.groups.get(u.order.group);
    return !g || Math.hypot(g.x - x, g.y - y) > 4;
  });
  if (fresh.length > 0) issue(m, side, { type: 'attackMove', ids: fresh.map((u) => u.id), x, y });
}

/** The units not in a fight: a new order would drop a fighter's target until its next look round (doc 187). */
export const unengaged = (units: readonly Unit[]): Unit[] =>
  units.filter((u) => u.target === 0 || !(u.order.type === 'idle' || (u.order.type === 'move' && u.order.attack)));

/** An army's strength: its supply, the unarmed (medics, doc 168) left out. */
export const strengthOf = (units: readonly Unit[]): number =>
  units.reduce((n, u) => n + (UNITS[u.kind].weapon.hits === 'none' ? 0 : UNITS[u.kind].supply), 0);

/** Power left for a new building: made minus drawn, minus what sites and planned buildings will draw (doc 128). */
export function spare(m: Match, side: Side): number {
  const { made, drawn } = power(m, side);
  let later = 0;
  for (const b of buildingsOf(m, side)) if (!b.done) later += Math.min(0, BUILDINGS[b.kind].power);
  for (const u of unitsOf(m, side)) {
    if (u.order.type === 'build' && u.order.site === 0) later += BUILDINGS[u.order.kind].power;
  }
  return made - drawn + later;
}

/** Whether there is power for a building of this kind; if not, a generator is started (once). */
export function powerFor(m: Match, side: Side, kind: BuildingKind): boolean {
  const draw = -Math.min(0, BUILDINGS[kind].power);
  if (draw === 0 || spare(m, side) >= draw) return true;
  if (!growing(m, side, 'generator')) buildNear(m, side, 'generator', staging(m, side, -4));
  return false;
}
