import { UNITS, type Side } from '../../data/rts/match-kinds';
import { netsOf, underNet } from './camo-net';
import { heatAt } from './heat';
import { lookedInto, veiled } from './veil';
import { isUnit, type Building, type Match, type Refusal, type Unit } from './match';

// Recon (doc 169), pure: the scout buggy's flares that light the fog for a while, and the sniper team's camouflage —
// hidden from the enemy once it has stood still and held its fire for a few seconds with no enemy close. A camo net
// (doc 183) gives the same to every ground unit standing under it. The commando team (doc 196) hides on the move too,
// and only enemy units within SNEAK_DETECT give it away. A Steward shroud's veil hides its side's ground units round it
// as a net does, and a glimmer gives hidden enemies away from further off (docs 204, 205).

export const FLARE_REACH = 14;
export const FLARE_RADIUS = 7;
export const FLARE_LIFE = 10;
export const FLARE_EVERY = 30;
export const CAMO_AFTER = 3;
export const DETECT = 3;
export const SNEAK_DETECT = 2;
/** A unit that fires from hiding opens an ambush: AMBUSH times the damage for AMBUSH_FOR seconds (doc 183). */
export const AMBUSH = 2;
export const AMBUSH_FOR = 3;

/** What a unit's shots are worth now: more in the ambush it opened. */
export const ambushScale = (u: Pick<Unit, 'ambush'>): number => (u.ambush > 0 ? AMBUSH : 1);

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

/** Whether an enemy unit of `u` stands within `r` cells of it. */
const unitNear = (m: Match, u: Unit, r: number): boolean =>
  m.units.some((o) => o.side !== u.side && o.hp > 0 && o.inside === 0 && Math.hypot(o.x - u.x, o.y - u.y) <= r);

/** Whether an enemy unit or building of `u` stands within `r` cells of it. */
const enemyNear = (m: Match, u: Unit, r: number): boolean =>
  unitNear(m, u, r) || m.buildings.some((b) => b.side !== u.side && b.hp > 0 && Math.hypot(b.x - u.x, b.y - u.y) - b.size / 2 <= r);

/** Whether an enemy detector (a Steward glimmer, doc 205) out in the open has the unit within its reach. */
const detected = (m: Match, u: Unit): boolean =>
  m.units.some((o) => {
    const r = UNITS[o.kind].detects;
    return r !== undefined && o.side !== u.side && o.hp > 0 && o.inside === 0 && Math.hypot(o.x - u.x, o.y - u.y) <= r;
  });

/** Whether the enemy is close enough to give a hiding unit away: a commando only to units close by (doc 196); a
 * detector from further off (doc 205). */
const spottedBy = (m: Match, u: Unit): boolean =>
  (UNITS[u.kind].sneaks ? unitNear(m, u, SNEAK_DETECT) : enemyNear(m, u, DETECT)) || detected(m, u);

/** The living shrouds out in the open (doc 204): their veils hide the ground units of their side round them. */
const veilsOf = (m: Match): Unit[] => m.units.filter((u) => UNITS[u.kind].veil !== undefined && u.hp > 0 && u.inside === 0);

function underVeil(veils: readonly Unit[], u: Unit): boolean {
  if (UNITS[u.kind].air) return false;
  return veils.some((v) => v.side === u.side && Math.hypot(v.x - u.x, v.y - u.y) <= (UNITS[v.kind].veil ?? 0));
}

/** What a unit may hide under besides its own camouflage: its side's nets (doc 183) and veils (doc 204). */
interface Cover {
  nets: readonly Building[];
  veils: readonly Unit[];
}
const coverOf = (m: Match): Cover => ({ nets: netsOf(m), veils: veilsOf(m) });

/** Whether a unit's own camouflage hides it here: a drift stalker's does not where the snow has gone (doc 274). */
const blends = (m: Match, u: Unit): boolean => UNITS[u.kind].camo === true && (u.kind !== 'driftstalker' || (m.cold !== null && heatAt(m, u.x, u.y) === 0));

/** Whether a unit can hide now: camouflaged itself, or on the ground under its side's net or a shroud's veil. */
const cloaked = (m: Match, c: Cover, u: Unit): boolean =>
  blends(m, u) || (c.nets.length > 0 && underNet(c.nets, u)) || (c.veils.length > 0 && underVeil(c.veils, u));

/** Works out which units are hidden now (with vision, every VISION_EVERY ticks). */
export function markHidden(m: Match): void {
  const cover = coverOf(m);
  for (const u of m.units) {
    if (u.hp > 0 && u.inside === 0 && veiled(m, u) && !lookedInto(m, u)) {
      u.hidden = true; // grass or smoke (doc 260)
      continue;
    }
    if (!cloaked(m, cover, u)) {
      u.hidden = false;
      continue;
    }
    u.hidden = u.hp > 0 && u.inside === 0 && u.still >= CAMO_AFTER && !spottedBy(m, u);
  }
}

/** One tick of recon: flares burn down, buggies recharge, units that can hide count the seconds they stand still. */
export function stepRecon(m: Match, dt: number): void {
  if (m.flares.length > 0) {
    for (const f of m.flares) f.left -= dt;
    m.flares = m.flares.filter((f) => f.left > 0);
  }
  const cover = coverOf(m);
  for (const u of m.units) {
    const s = UNITS[u.kind];
    if ((s.flare || s.demolishes || s.smokes) && u.charge > 0) u.charge = Math.max(0, u.charge - dt); // a flare, a charge (doc 196)
    if (u.ambush > 0) u.ambush = Math.max(0, u.ambush - dt);
    if (!cloaked(m, cover, u) && u.kind !== 'kitchen') continue; // a kitchen's stove reaches further once it stands (doc 267)
    u.still = u.moving && !s.sneaks ? 0 : u.still + dt; // a commando's quiet counts on the move (doc 196)
    if (u.still === 0) u.hidden = false;
  }
}
