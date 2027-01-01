import { UNITS, type UnitKind } from '../../data/rts/match-kinds';
import { seesThing, knownBuildings } from './fog';
import type { Building, Match, Unit } from './match';
import { issue } from './match-orders';
import { FLARE_REACH } from './recon';
import { kitchenDue } from './bot-winter';
import { armyOf, buildingsOf, countWithQueued, unitsOf } from './brain-kit';

// The bot commander's new roles (doc 172): a medic team for every four squads, an ambulance once there are tanks (the
// healers follow the army instead of leading its attacks), a buggy that spots for the artillery and fires flares on
// buildings in the fog, snipers against the Swarm's infantry, and one Stomper (two late) once the lab and the armoury
// stand.

const SIDE = 0;
/** Squads in the army for each medic team. */
const SQUADS_PER_MEDIC = 4;
/** Riflemen for each sniper team. */
const RIFLES_PER_SNIPER = 3;
/** From this minute it keeps two Stompers. */
const LATE = 18 * 60;
/** How far from the buggy an artillery piece must stand for a flare to be worth it. */
const SPOTS_FOR = 12;
/** Healers further than this from the army's middle walk back to it. */
const ESCORT = 5;

const has = (m: Match, kind: 'armoury' | 'lab'): boolean => buildingsOf(m, SIDE, kind).some((b) => b.done);
const n = (m: Match, k: UnitKind): number => countWithQueued(m, SIDE, k);

/** What the barracks trains before its plain mix: a medic team, then a sniper team against infantry. */
function barracksRole(m: Match, withTech: boolean): UnitKind | null {
  const squads = n(m, 'rifleman') + n(m, 'rocket') + n(m, 'sniper');
  if (n(m, 'medic') < Math.floor(squads / SQUADS_PER_MEDIC)) return 'medic';
  if (m.wind && n(m, 'flamer') === 0 && n(m, 'rifleman') >= 4) return 'flamer'; // somebody has to light the grass (doc 260)
  if (withTech && m.family === 'swarm' && has(m, 'armoury') && n(m, 'sniper') * RIFLES_PER_SNIPER < n(m, 'rifleman')) return 'sniper';
  return null;
}

/** What the depot trains before its plain mix: an ambulance, a spotter buggy once there is artillery, a Stomper. */
function depotRole(m: Match, withTech: boolean): UnitKind | null {
  const soup = kitchenDue(m);
  if (soup) return soup;
  if (n(m, 'ambulance') === 0 && n(m, 'tank') >= 2) return 'ambulance';
  if (!withTech) return null;
  if (n(m, 'buggy') === 0 && n(m, 'artillery') >= 1) return 'buggy';
  const stompers = m.time >= LATE ? 2 : 1;
  if (has(m, 'lab') && has(m, 'armoury') && n(m, 'stomper') < stompers) return 'stomper';
  return null;
}

/** The role unit a production building trains next, or null for its plain mix. */
export function roleUnit(m: Match, b: Building, withTech: boolean): UnitKind | null {
  if (b.kind === 'barracks') return barracksRole(m, withTech);
  if (b.kind === 'depot') return depotRole(m, withTech);
  return null;
}

/** The nearest remembered enemy building within flare reach of the buggy that the side does not see now. */
function unseenNear(m: Match, u: Unit): Building | null {
  let best: Building | null = null;
  let bestD = FLARE_REACH;
  for (const b of knownBuildings(m, SIDE)) {
    const d = Math.hypot(b.x - u.x, b.y - u.y);
    if (d < bestD && !seesThing(m, SIDE, b)) [best, bestD] = [b, d];
  }
  return best;
}

/** Healers (doc 168) keep out of the attacks: they walk to the middle of the armed army when they are far from it. */
export function escortHealers(m: Match): void {
  const army = armyOf(m, SIDE);
  const armed = army.filter((u) => UNITS[u.kind].weapon.hits !== 'none');
  if (armed.length === 0) return;
  const cx = armed.reduce((s, u) => s + u.x, 0) / armed.length;
  const cy = armed.reduce((s, u) => s + u.y, 0) / armed.length;
  const far = army.filter((u) => UNITS[u.kind].heal && u.heals === 0 && Math.hypot(u.x - cx, u.y - cy) > ESCORT && !headingTo(m, u, cx, cy));
  if (far.length > 0) issue(m, SIDE, { type: 'move', ids: far.map((u) => u.id), x: cx, y: cy });
}

/** Whether a unit is already on a move to near (x, y). */
function headingTo(m: Match, u: Unit, x: number, y: number): boolean {
  if (u.order.type !== 'move') return false;
  const g = m.groups.get(u.order.group);
  return g !== undefined && Math.hypot(g.x - x, g.y - y) < ESCORT;
}

/** A ready buggy near the artillery fires a flare on an enemy building in the fog, so the guns can shell it. */
export function spot(m: Match): void {
  const guns = unitsOf(m, SIDE, 'artillery');
  if (guns.length === 0) return;
  for (const u of unitsOf(m, SIDE, 'buggy')) {
    if (u.charge > 0 || !UNITS[u.kind].flare || !guns.some((g) => Math.hypot(g.x - u.x, g.y - u.y) < SPOTS_FOR)) continue;
    const b = unseenNear(m, u);
    if (b) issue(m, SIDE, { type: 'flare', ids: [u.id], x: b.x, y: b.y });
  }
}
