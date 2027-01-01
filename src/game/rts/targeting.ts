import { BUILDINGS, canHit, UNITS, type Side, type Weapon } from '../../data/rts/match-kinds';
import { seesThing } from './fog';
import { isUnit, type Building, type Match, type Target, type Unit } from './match';
import { gap, type Body } from './match-sites';
import type { Buckets } from './spatial';
import { snuffable } from './douse';

// What a gun goes for (docs 124, 129, 139, 155): the tiers of targets and the best one within reach that the side sees.

export const isAir = (t: Target): boolean => isUnit(t) && UNITS[t.kind].air;

/** A building that fights: armed, or a bunker with someone inside. */
export function armed(m: Match, b: Building): boolean {
  const s = BUILDINGS[b.kind];
  return s.weapon !== undefined || (s.holds !== undefined && m.units.some((u) => u.inside === b.id));
}

/** Fighters (and armed buildings) come first, then workers, then buildings, then walls; nearest within each. A gun
 * made for buildings (a glider's) takes buildings first; a barrel charge (doc 155) walls, bunkers and armed buildings; a
 * burster (doc 209) goes for fighters like any other. */
export function tier(m: Match, t: Target, w: Weapon): number {
  if (w.douses && snuffable(t)) return -1; // a snuffer goes for the fires (doc 274)
  if (w.once && w.vsBuilding) return isUnit(t) ? 2 : BUILDINGS[t.kind].line || BUILDINGS[t.kind].holds || armed(m, t) ? 0 : 1;
  if (isUnit(t)) return (UNITS[t.kind].worker ? 1 : 0) + (w.vsBuilding ? 1 : 0);
  if (BUILDINGS[t.kind].line) return 3;
  return armed(m, t) || w.vsBuilding ? 0 : 2;
}

/** Whether a side may keep fighting a target: a unit while it is seen, a building while it stands (doc 139). */
export const inSight = (m: Match, side: Side, t: Target): boolean => !isUnit(t) || seesThing(m, side, t);

/** The best enemy target a gun can hit within `reach` of its body, among those the side sees. */
export function lookFor(m: Match, side: Side, body: Body, w: Weapon, reach: number, buckets: Buckets): Target | null {
  let best: Target | null = null;
  let bestKey = Infinity;
  const consider = (t: Target): void => {
    if (t.side === side || t.hp <= 0 || !canHit(w, isAir(t)) || !seesThing(m, side, t)) return;
    if (isUnit(t) ? t.inside !== 0 : !BUILDINGS[t.kind].targetable || t.kind === 'cocoon') return; // let them sleep (doc 269)
    const d = gap(body, t);
    if (d > reach || (w.minRange && d < w.minRange)) return;
    const key = tier(m, t, w) * 1000 + d;
    if (key < bestKey) [best, bestKey] = [t, key];
  };
  buckets.near(body.x, body.y, reach + (body.rect ? body.rect.size : 1) + 1, consider);
  if (canHit(w, false)) for (const b of m.buildings) if (b.side !== side) consider(b);
  return best;
}

export const bodyOf = (u: Unit): Body => ({ x: u.x, y: u.y, r: UNITS[u.kind].radius });
