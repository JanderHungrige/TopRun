import { DUG_COVER, dugIn } from './trench-duty';
import { mainKind } from '../../data/rts/families';
import { BUILDINGS, canHit, infantry, UNITS, type Side, type Weapon } from '../../data/rts/match-kinds';
import { giveAway, seesThing } from './fog';
import { angleOf, turnToward } from './facing';
import { isBuilding, isUnit, targetOf, type Building, type Match, type Target, type Unit } from './match';
import { fieldTo, footprintClear, orderGroup, steerTo, TURRET_SPEED } from './match-move';
import { strikeIce } from './ice';
import { faint } from './ice-coat';
import { chill, douse } from './douse';
import { wayOf } from './paths';
import { edgeDist, rectDist } from './match-sites';
import { armourOf, weaponOf } from './match-tech';
import type { Buckets } from './spatial';
import { dealtScale, figures, splashShare, takenScale } from './squads';
import { cryDamage } from './cry-state';
import { rawFor, soak } from './shields';
import { burnHit, burnNearby } from './glow-burn';
import { igniteHit } from './thickets';
import { veiled } from './veil';
import { AMBUSH_FOR, ambushScale } from './recon';
import { drumPace } from './drums';
import { snareHit } from './snares';
import { CHAIN_SHARE, chainHits } from './chain';
import { earn } from './field-report';
import { callHelp, HELP, helpFor, lookAgain, relook } from './retarget';
import { bodyOf, inSight, isAir, lookFor } from './targeting';

// Fighting in a match (docs 124, 129, 130, 139, 152, 155): looking for targets (only those the side sees), chasing, firing,
// damage, cover, breaking through walls. Shots hit at once; the dead are buried at the end of the tick (match-step.ts).
// A squad fires a volley (every figure alive), area fire hurts several of a squad's figures, ranks and retreats scale
// the damage, and a retreating unit holds its fire.

const SCAN_EVERY = 0.25;
const LEASH = 2; // a found target further than sight + this is let go
const WARN_EVERY = 10;
const HOME = 14; // cells from the main building that count as the base (doc 231)
const BREACH = 4; // a walled-in unit looks this far beyond its sight for a wall to break
const OFF_POST = 1.5; // cells from its post an idle unit walks back from (doc 230)
const TOUCH = 0.75; // cells from a building's edge to the middle of a cell next to it

export { armed, bodyOf, inSight, isAir, lookFor } from './targeting';

/** Whether a unit looks for fights on its own now, and how far (0 = it does not). */
function lookReach(m: Match, u: Unit): number {
  const s = UNITS[u.kind];
  const o = u.order;
  if (o.type === 'stop' || dugIn(m, u)) return UNITS[u.kind].weapon.hits === 'none' ? 0 : weaponOf(m, u.side, u.kind).range;
  if (s.worker) return 0;
  if (o.type === 'idle' || o.type === 'attack' || (o.type === 'move' && o.attack)) return Math.max(s.sight, s.weapon.range);
  return 0;
}

/** An idle unit remembers its post when it goes after something, and walks back once there is nothing left (doc 230). */
function keepPost(m: Match, u: Unit): void {
  if (u.order.type !== 'idle') return;
  if (u.target) u.post ??= u.home ? { x: u.sx, y: u.sy } : { x: u.x, y: u.y };
  else if (u.post && Math.hypot(u.post.x - u.x, u.post.y - u.y) > OFF_POST) orderGroup(m, [u], u.post.x, u.post.y, true);
}

function pickTarget(m: Match, u: Unit, buckets: Buckets, dt: number): void {
  const o = u.order;
  const w = weaponOf(m, u.side, u.kind);
  if (o.type === 'attack') {
    const t = targetOf(m, o.target);
    if (t && canHit(w, isAir(t)) && inSight(m, u.side, t)) return void ([u.target, u.chosen] = [t.id, true]);
    u.order = { type: 'idle' };
  }
  const hitter = u.hitBy ? targetOf(m, u.hitBy) : null;
  u.hitBy = 0;
  const answers = hitter && !w.once && hitter.side !== u.side && u.order.type === 'idle'; // a barrel runner keeps its aim
  if (hitter && answers && canHit(w, isAir(hitter)) && seesThing(m, u.side, hitter)) {
    return void ([u.target, u.chosen] = [hitter.id, false]);
  }
  u.scan -= dt;
  if (u.scan > 0) return;
  u.scan = SCAN_EVERY;
  const reach = lookReach(m, u);
  const t = reach > 0 ? lookFor(m, u.side, bodyOf(u), w, reach, buckets) : null;
  if (t && !(UNITS[u.kind].sneaks && isBuilding(t))) return void ([u.target, u.chosen] = [t.id, false]); // a commando keeps quiet (doc 196)
  const call = reach > 0 && !w.once ? helpFor(m, u, (x) => canHit(w, isAir(x))) : null; // doc 230
  if (call) [u.target, u.chosen, u.helping] = [call.id, false, true];
}

/** Whether a hit on this thing is a hit on its side's base: a building, a worker, or anything near its main building. */
function atHome(m: Match, t: Target): boolean {
  if (isBuilding(t) || UNITS[t.kind].worker) return true;
  const main = mainKind(m, t.side);
  return m.buildings.some((b) => b.side === t.side && b.kind === main && Math.hypot(b.x - t.x, b.y - t.y) < HOME);
}

/** Tells a side it is under attack: its base and its troops in the field each at most every WARN_EVERY (doc 231). */
function warn(m: Match, t: Target): void {
  if (m.time - Math.min(m.warned[t.side], m.warnedField[t.side]) < WARN_EVERY) return;
  const base = atHome(m, t);
  const last = base ? m.warned : m.warnedField;
  if (m.time - last[t.side] < WARN_EVERY) return;
  last[t.side] = m.time;
  m.events.push({ type: 'attacked', side: t.side, x: t.x, y: t.y, base });
}

/** What one hit does to a target: damage (with its bonuses) times `share`, minus armour (with research), never below
 * 0.5. */
export function hitFor(m: Match, w: Weapon, t: Target, share = 1): number {
  const bonus = isUnit(t) ? (UNITS[t.kind].large ? (w.vsLarge ?? 0) : infantry(t.kind) ? (w.vsInfantry ?? 0) : 0) : (w.vsBuilding ?? 0);
  const armour = isUnit(t) ? armourOf(m, t.side, t.kind) : BUILDINGS[t.kind].armour;
  return Math.max(0.5, (w.damage + bonus) * share - armour);
}

/** The share of a ranged hit the target takes: half for the commander's infantry under cover (doc 129), less dug in (doc
 * 252); fire ignores cover (doc 188). */
export function coverOf(m: Match, w: Weapon, t: Target): number {
  if (w.burns || w.range <= 1 || !isUnit(t) || t.side !== 0 || UNITS[t.kind].vehicle || UNITS[t.kind].air) return 1;
  const share = m.cover[Math.floor(t.y) * m.cells + Math.floor(t.x)] || 1;
  return dugIn(m, t) ? Math.min(DUG_COVER, share) : share;
}

/** A hit of `w` at `share` (cover, splash) times `scale` (the shooter's rank and storm, the splash share) on a target,
 * after its own rank and retreat: on its shield first, unarmoured (doc 161), else armoured; what it took. */
function hurt(m: Match, t: Target, w: Weapon, share: number, scale: number, by?: Unit | Building): number {
  const k = scale * (isUnit(t) ? takenScale(t) : 1);
  t.calm = 0;
  if (w.chills && isUnit(t)) chill(m, t, w); // the Ice Hewers' blocks (doc 274)
  if (w.douses) douse(m, t, w);
  if (t.shield > 0) return soak(m, t, rawFor(w, t, share) * k);
  const d = hitFor(m, w, t, share) * k;
  if (by && isUnit(by) && t.hp > 0 && t.hp <= d) by.kills += 1; // doc 232
  t.hp -= d;
  return d;
}

/** A blast at a point that no unit fired (a mine, doc 195): `w` on every enemy ground unit of `side` within `r` cells. */
export function blastAt(m: Match, side: Side, w: Weapon, x: number, y: number, r: number): void {
  for (const o of m.units) {
    if (o.side === side || o.hp <= 0 || o.inside !== 0 || UNITS[o.kind].air) continue;
    if (Math.hypot(o.x - x, o.y - y) - UNITS[o.kind].radius <= r) hurt(m, o, w, 1, 1);
  }
  strikeIce(m, { ...w, splash: r }, x, y);
}

/** Half damage to the target's enemies standing close round it (those the weapon can hit); what it did. */
function splash(m: Match, by: Unit | Building, w: Weapon, t: Target, scale: number, buckets: Buckets): number {
  const r = w.splash ?? 0;
  let done = 0;
  buckets.near(t.x, t.y, r + 1, (o) => {
    if (o === t || o.side === by.side || o.hp <= 0 || o.inside !== 0 || !canHit(w, UNITS[o.kind].air)) return;
    if (Math.hypot(o.x - t.x, o.y - t.y) - UNITS[o.kind].radius > r) return;
    done += hurt(m, o, w, 0.5 * coverOf(m, w, o), scale * splashShare(w, o), by);
  });
  return done;
}

/** One shot (a squad's volley) by `by`, a unit or a building, for the target to answer. */
export function shoot(m: Match, by: Unit | Building, w: Weapon, t: Target, buckets: Buckets): void {
  const scale = isUnit(by) ? dealtScale(by) * cryDamage(m, by) * ambushScale(by) : 1;
  let done = hurt(m, t, w, coverOf(m, w, t), scale * (isUnit(t) ? splashShare(w, t) : 1), by);
  if (w.splash) done += splash(m, by, w, t, scale, buckets);
  if (w.chain && isUnit(t)) done += leap(m, by, w, t, scale); // the luminary's chain (doc 205)
  burnHit(m, by.side, w, t.x, t.y); // explosions burn the Stewards' glow (doc 162)
  igniteHit(m, by.side, w, t.x, t.y); // and flame the jungle's green (doc 223)
  strikeIce(m, w, t.x, t.y); // and shells the winter's ice (doc 268)
  if (isUnit(by)) earn(m, by, done);
  if (w.feeds && isUnit(by)) by.hp = Math.min(UNITS[by.kind].hp, by.hp + done * w.feeds); // the maw feeds (doc 209)
  if (isUnit(t)) t.hitBy = by.id;
  callHelp(m, t, by.id);
  if (isUnit(t) && isUnit(by)) snareHit(w, by, t); // a harpoon holds a vehicle (doc 199)
  const n = isUnit(by) ? figures(by) : 1;
  m.events.push({ type: 'shot', side: by.side, look: w.look, x0: by.x, y0: by.y, x1: t.x, y1: t.y, n, by: by.kind, air: isUnit(t) && isAir(t), size: isUnit(t) ? 0 : t.size, barrel: isUnit(by) ? by.turret : undefined });
  warn(m, t);
  giveAway(m, by, t);
}

/** A chain beam's leaps from its first target (doc 205): half the damage on each, a bolt from one to the next. */
function leap(m: Match, by: Unit | Building, w: Weapon, first: Unit, scale: number): number {
  let done = 0;
  let last = first;
  for (const o of chainHits(m, by.side, w, first)) {
    done += hurt(m, o, w, CHAIN_SHARE * coverOf(m, w, o), scale, by);
    o.hitBy = by.id;
    m.events.push({ type: 'shot', side: by.side, look: w.look, x0: last.x, y0: last.y, x1: o.x, y1: o.y, n: 1 });
    last = o;
  }
  return done;
}

function fire(m: Match, u: Unit, w: Weapon, t: Target, buckets: Buckets): void {
  if (u.hidden && !veiled(m, u)) u.ambush = AMBUSH_FOR; // the shot from hiding opens an ambush (doc 183), from grass or smoke not
  shoot(m, u, w, t, buckets);
  // a shot gives a sniper away (doc 169); the drummer's beat cools it faster (doc 199)
  [u.cooldown, u.still, u.hidden] = [w.cooldown * drumPace(m, u) * faint(m, u), 0, false];
  u.exp += 1;
  if (w.once) u.hp = 0; // a barrel runner dies in its own blast (doc 155)
}

export function letGo(u: Unit): void {
  u.target = 0;
  u.chosen = false;
  u.best = Infinity;
  u.stuck = 0;
  u.home = false;
  u.breach = false;
  u.helping = false;
}

/** For a ground unit that cannot reach its target: the nearest enemy building that shuts it out (doc 129). Shut out
 * means the target's field cannot be followed from here, or its goal (the open cell nearest a building walled in
 * tight) does not touch the building. A crowd queueing at a gap is not shut out. */
function breachFor(m: Match, u: Unit, t: Target): Target | null {
  if (UNITS[u.kind].air) return null;
  const f = fieldTo(m, wayOf(m, u), Math.floor(t.x), Math.floor(t.y));
  const left = f.dist[Math.floor(u.y) * m.cells + Math.floor(u.x)] ?? -1;
  const walled = isBuilding(t) && rectDist(f.gx + 0.5, f.gy + 0.5, t) > TOUCH;
  if (left !== -1 && !walled) return null;
  let best: Target | null = null;
  let bestD = UNITS[u.kind].sight + BREACH;
  for (const b of m.buildings) {
    if (b.side === u.side || b.hp <= 0 || !BUILDINGS[b.kind].solid || !BUILDINGS[b.kind].targetable) continue;
    const d = edgeDist(u, b);
    if (d < bestD) [best, bestD] = [b, d];
  }
  return best;
}

/** Whether to check that a chaser is walled off: once a second while it is not getting closer. */
function shutOut(u: Unit, d: number, dt: number): boolean {
  if (d < u.best - 0.05) [u.best, u.stuck] = [d, 0];
  else u.stuck += dt;
  if (u.stuck < 1) return false;
  u.stuck = 0;
  return true;
}

/** A target gone into the fog (doc 139): an ordered chase goes on as an attack-move to where it was last seen. */
function lost(m: Match, u: Unit, t: Target): void {
  const chased = u.chosen;
  letGo(u);
  if (chased) orderGroup(m, [u], t.x, t.y, true);
}

/** A target inside a gun's minimum range (doc 135): an ordered one is held (the unit waits), a found one let go. */
function tooClose(u: Unit): boolean {
  if (u.chosen) return true;
  letGo(u);
  return false;
}

/** The unit's fight this tick; true when it is busy fighting (in range or chasing), so it does not follow its order. */
export function stepCombat(m: Match, u: Unit, dt: number, buckets: Buckets): boolean {
  u.cooldown -= dt;
  if (u.order.type === 'retreat' || u.order.type === 'charge' || UNITS[u.kind].weapon.hits === 'none') return false; // doc 168, 196
  const s = UNITS[u.kind];
  let t = u.target ? targetOf(m, u.target) : null;
  if (u.target && t && t.side !== u.side && !inSight(m, u.side, t)) lost(m, u, t);
  else if (u.target && (!t || t.side === u.side)) letGo(u);
  if (!u.target) {
    pickTarget(m, u, buckets, dt);
    keepPost(m, u);
  }
  t = u.target ? targetOf(m, u.target) : null;
  const w = weaponOf(m, u.side, u.kind);
  if (!t) return lookReach(m, u) > 0 && burnNearby(m, u, w); // doc 162
  if (!u.chosen && !w.once && relook(u, dt)) t = lookAgain(m, u, t, w, buckets); // doc 230
  const d = edgeDist(u, t);
  const aim = angleOf(t.x - u.x, t.y - u.y);
  if (w.minRange && d < w.minRange) return tooClose(u); // bodies that touch have a gap below 0
  if (d <= w.range && (isUnit(t) || seesThing(m, u.side, t))) { // a building in the fog is closed in on (doc 169)
    if (s.vehicle) u.turret = turnToward(u.turret, aim, TURRET_SPEED * dt);
    else u.hull = turnToward(u.hull, aim, 12 * dt);
    if (u.cooldown <= 0) fire(m, u, w, t, buckets);
    return true;
  }
  if (u.order.type === 'stop' || u.order.type === 'man' || (!u.chosen && d > s.sight + LEASH + (u.helping ? HELP : 0))) {
    letGo(u);
    return false;
  }
  const wall = shutOut(u, d, dt) ? breachFor(m, u, t) : null;
  if (wall && wall !== t) {
    [u.target, u.chosen, u.best, u.stuck, u.breach] = [wall.id, false, Infinity, 0, true];
    return true;
  }
  if (s.vehicle) u.turret = turnToward(u.turret, aim, TURRET_SPEED * dt);
  steerTo(m, u, t.x, t.y, dt, isBuilding(t) ? footprintClear(t.size) : 0);
  return true;
}
