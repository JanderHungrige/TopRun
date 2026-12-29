import { UNITS } from '../../data/rts/match-kinds';
import { isUnit, type Match, type Unit } from './match';
import { isOpen } from './flow';
import { pathGrid } from './paths';
import { squadSize } from './squads';

// The infantry carrier (doc 189): a squad rides inside it (`inside` = the carrier's id), stays at its middle, gets out
// on UNLOAD, and gets out hurt when the carrier is destroyed — or falls with it where no ground unit can stand (a
// blown bridge, doc 185).

/** The share of a rider's full hit points it loses when its carrier is destroyed. */
export const HURT = 0.25;
const RING = 0.7; // cells from the carrier's middle its riders get out at

/** The figures a carrier holds; 0 for anything that is not one. */
export const carries = (u: Unit): number => UNITS[u.kind].holds ?? 0;

/** The units riding in a carrier. */
export const ridersOf = (m: Match, c: Unit): Unit[] => m.units.filter((u) => u.inside === c.id && u.hp > 0);

/** The figures aboard a carrier now, each squad at its full strength. */
export const aboardOf = (m: Match, c: Unit): number => ridersOf(m, c).reduce((n, u) => n + squadSize(u.kind), 0);

/** The carrier a unit rides in, if it rides in one (a bunker's crew does not). */
export function carrierOf(m: Match, u: Unit): Unit | null {
  if (u.inside === 0) return null;
  const host = m.byId.get(u.inside);
  return isUnit(host) ? host : null;
}

/** Every rider stays at its carrier's middle (after the carriers moved this tick). */
export function ride(m: Match): void {
  for (const u of m.units) {
    const c = u.hp > 0 ? carrierOf(m, u) : null;
    if (c) Object.assign(u, { x: c.x, y: c.y, hull: c.hull, moving: c.moving });
  }
}

/** Lets every rider out round the carrier, idle. */
export function letOut(m: Match, c: Unit): void {
  ridersOf(m, c).forEach((u, i) => {
    const a = c.hull + Math.PI + (i - 0.5) * 0.9; // out of the back hatch
    const [x, y] = [c.x + Math.sin(a) * RING, c.y - Math.cos(a) * RING];
    Object.assign(u, { inside: 0, x, y, px: x, py: y, target: 0, home: false });
    u.order = { type: 'idle' };
  });
}

/** A destroyed carrier: where ground units can stand its riders get out hurt, elsewhere they fall with it. */
export function dropRiders(m: Match, c: Unit): void {
  const riders = ridersOf(m, c);
  if (riders.length === 0) return;
  const g = pathGrid(m, 0);
  if (!isOpen(g, Math.floor(c.x), Math.floor(c.y))) {
    for (const u of riders) [u.hp, u.inside] = [0, 0];
    return;
  }
  letOut(m, c);
  for (const u of riders) u.hp = Math.max(1, u.hp - HURT * UNITS[u.kind].hp);
}
