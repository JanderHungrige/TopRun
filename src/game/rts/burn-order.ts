import { UNITS, type Side } from '../../data/rts/match-kinds';
import { angleOf } from './facing';
import type { Match, Refusal, Unit } from './match';
import { steerTo } from './match-move';
import { weaponOf } from './match-tech';
import type { BurnOrder } from './raid-types';
import { brushAt, GREEN, igniteHit, setsFire } from './thickets';

// The BURN order (doc 223), pure: the side's units whose weapon sets the green alight (the flame team; after Incendiary
// Shells every explosive gun of the commander's) close in on a green cell and fire one shot at the ground there, which
// sets it and its splash burning; then they stand. Refused without such a unit, or where no green grows.

/** How far into its range a unit closes before it fires at the ground. */
const REACH = 0.85;

/** Whether a unit of `side` can carry out a BURN order now. */
export const burner = (m: Match, side: Side, u: Unit): boolean =>
  u.side === side && u.hp > 0 && u.inside === 0 && !UNITS[u.kind].air && UNITS[u.kind].weapon.hits !== 'air' &&
  setsFire(m, side, weaponOf(m, side, u.kind));

/** The BURN command for `units` at (x, y). */
export function orderBurn(m: Match, side: Side, units: readonly Unit[], x: number, y: number): Refusal | null {
  const burners = units.filter((u) => burner(m, side, u));
  if (burners.length === 0) return 'kind';
  if (brushAt(m.ground, m.cells, x, y) !== GREEN) return 'place';
  for (const u of burners) Object.assign(u, { order: { type: 'burn', x, y }, target: 0, chosen: false });
  return null;
}

/** A unit on a BURN order: into range, then one shot at the ground; it stands once the cell no longer grows green. */
export function stepBurn(m: Match, u: Unit, o: BurnOrder, dt: number): void {
  if (brushAt(m.ground, m.cells, o.x, o.y) !== GREEN) return void (u.order = { type: 'idle' });
  const w = weaponOf(m, u.side, u.kind);
  if (Math.hypot(o.x - u.x, o.y - u.y) > w.range * REACH) return steerTo(m, u, o.x, o.y, dt);
  const aim = angleOf(o.x - u.x, o.y - u.y);
  if (UNITS[u.kind].vehicle) u.turret = aim;
  else u.hull = aim;
  if (u.cooldown > 0) return;
  u.cooldown = w.cooldown;
  m.events.push({ type: 'shot', side: u.side, look: w.look, x0: u.x, y0: u.y, x1: o.x, y1: o.y, n: 1 });
  igniteHit(m, u.side, w, o.x, o.y);
}
