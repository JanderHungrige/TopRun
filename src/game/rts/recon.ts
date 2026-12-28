import { UNITS, type Side } from '../../data/rts/match-kinds';
import { isUnit, type Match, type Refusal, type Unit } from './match';

// Recon (doc 169), pure: the scout buggy's flares that light the fog for a while, and the sniper team's camouflage —
// hidden from the enemy once it has stood still and held its fire for a few seconds with no enemy close.

export const FLARE_REACH = 14;
export const FLARE_RADIUS = 7;
export const FLARE_LIFE = 10;
export const FLARE_EVERY = 30;
export const CAMO_AFTER = 3;
export const DETECT = 3;

/** The side's buggies among `ids` that are alive and outside: the ones that can fire a flare. */
const flarers = (m: Match, side: Side, ids: readonly number[]): Unit[] =>
  ids.map((id) => m.byId.get(id)).filter((u): u is Unit => isUnit(u) && u.side === side && u.hp > 0 && u.inside === 0 && UNITS[u.kind].flare === true);

/** The first ready buggy fires a flare toward the point, at most FLARE_REACH away; refused without a buggy (`kind`)
 * or when none is ready (`wait`). */
export function fireFlare(m: Match, side: Side, ids: readonly number[], x: number, y: number): Refusal | null {
  const all = flarers(m, side, ids);
  if (all.length === 0) return 'kind';
  const u = all.find((b) => b.charge <= 0);
  if (!u) return 'wait';
  const d = Math.hypot(x - u.x, y - u.y);
  const k = d > FLARE_REACH ? FLARE_REACH / d : 1;
  const [fx, fy] = [u.x + (x - u.x) * k, u.y + (y - u.y) * k];
  m.flares.push({ side, x: fx, y: fy, left: FLARE_LIFE });
  u.charge = FLARE_EVERY;
  m.events.push({ type: 'flare', side, x0: u.x, y0: u.y, x: fx, y: fy });
  return null;
}

/** The seconds until the next flare of the readiest buggy among `ids` (0 = ready), or null without a buggy. */
export function flareWait(m: Match, side: Side, ids: readonly number[]): number | null {
  const all = flarers(m, side, ids);
  return all.length === 0 ? null : Math.max(0, Math.min(...all.map((u) => u.charge)));
}

/** Whether an enemy unit or building of `u` stands within `r` cells of it. */
function enemyNear(m: Match, u: Unit, r: number): boolean {
  for (const o of m.units) if (o.side !== u.side && o.hp > 0 && o.inside === 0 && Math.hypot(o.x - u.x, o.y - u.y) <= r) return true;
  return m.buildings.some((b) => b.side !== u.side && b.hp > 0 && Math.hypot(b.x - u.x, b.y - u.y) - b.size / 2 <= r);
}

/** Works out which camouflaged units are hidden now (with vision, every VISION_EVERY ticks). */
export function markHidden(m: Match): void {
  for (const u of m.units) {
    if (!UNITS[u.kind].camo) continue;
    u.hidden = u.hp > 0 && u.inside === 0 && u.still >= CAMO_AFTER && !enemyNear(m, u, DETECT);
  }
}

/** One tick of recon: flares burn down, buggies recharge, camouflaged units count the seconds they stand still. */
export function stepRecon(m: Match, dt: number): void {
  if (m.flares.length > 0) {
    for (const f of m.flares) f.left -= dt;
    m.flares = m.flares.filter((f) => f.left > 0);
  }
  for (const u of m.units) {
    const s = UNITS[u.kind];
    if (s.flare && u.charge > 0) u.charge = Math.max(0, u.charge - dt);
    if (!s.camo) continue;
    u.still = u.moving ? 0 : u.still + dt;
    if (u.still === 0) u.hidden = false;
  }
}
