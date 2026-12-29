import { BUILDINGS, canHit, infantry, UNITS, type Side, type Weapon } from '../../data/rts/match-kinds';
import { giveAway, seesThing } from './fog';
import { angleOf, turnToward } from './facing';
import { isBuilding, isUnit, targetOf, type Building, type Match, type Target, type Unit } from './match';
import { fieldTo, footprintClear, orderGroup, steerTo, TURRET_SPEED } from './match-move';
import { laneOf } from './paths';
import { edgeDist, gap, rectDist, type Body } from './match-sites';
import { armourOf, weaponOf } from './match-tech';
import type { Buckets } from './spatial';
import { dealtScale, figures, splashShare, takenScale } from './squads';
import { cryDamage } from './cry-state';
import { rawFor, soak } from './shields';
import { burnHit, burnNearby } from './glow-burn';
import { igniteHit } from './thickets';
import { AMBUSH_FOR, ambushScale } from './recon';
import { drumPace } from './drums';
import { snareHit } from './snares';
import { CHAIN_SHARE, chainHits } from './chain';

// Fighting in a match (docs 124, 129, 130, 139, 152, 155): looking for targets (only those the side sees), chasing, firing,
// damage, cover, breaking through walls. Shots hit at once; the dead are buried at the end of the tick (match-step.ts).
// A squad fires a volley (every figure alive), area fire hurts several of a squad's figures, ranks and retreats scale
// the damage, and a retreating unit holds its fire.

const SCAN_EVERY = 0.25;
const LEASH = 2; // a found target further than sight + this is let go
const WARN_EVERY = 10;
const BREACH = 4; // a walled-in unit looks this far beyond its sight for a wall to break
const TOUCH = 0.75; // cells from a building's edge to the middle of a cell next to it

export const isAir = (t: Target): boolean => isUnit(t) && UNITS[t.kind].air;

/** A building that fights: armed, or a bunker with someone inside. */
export function armed(m: Match, b: Building): boolean {
  const s = BUILDINGS[b.kind];
  return s.weapon !== undefined || (s.holds !== undefined && m.units.some((u) => u.inside === b.id));
}

/** Fighters (and armed buildings) come first, then workers, then buildings, then walls; nearest within each. A gun
 * made for buildings (a glider's) takes buildings first; a barrel charge (doc 155) walls, bunkers and armed buildings; a
 * burster (doc 209) goes for fighters like any other. */
function tier(m: Match, t: Target, w: Weapon): number {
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
    if (isUnit(t) ? t.inside !== 0 : !BUILDINGS[t.kind].targetable) return;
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

/** Whether a unit looks for fights on its own now, and how far (0 = it does not). */
function lookReach(m: Match, u: Unit): number {
  const s = UNITS[u.kind];
  const o = u.order;
  if (o.type === 'stop') return weaponOf(m, u.side, u.kind).range;
  if (s.worker) return 0;
  if (o.type === 'idle' || o.type === 'attack' || (o.type === 'move' && o.attack)) return Math.max(s.sight, s.weapon.range);
  return 0;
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
  if (t && !(UNITS[u.kind].sneaks && isBuilding(t))) [u.target, u.chosen] = [t.id, false]; // a commando keeps quiet (doc 196)
}

function warn(m: Match, t: Target): void {
  if (m.time - m.warned[t.side] < WARN_EVERY) return;
  m.warned[t.side] = m.time;
  m.events.push({ type: 'attacked', side: t.side, x: t.x, y: t.y });
}

/** What one hit does to a target: damage (with its bonuses) times `share`, minus armour (with research), never below
 * 0.5. */
export function hitFor(m: Match, w: Weapon, t: Target, share = 1): number {
  const bonus = isUnit(t) ? (UNITS[t.kind].large ? (w.vsLarge ?? 0) : infantry(t.kind) ? (w.vsInfantry ?? 0) : 0) : (w.vsBuilding ?? 0);
  const armour = isUnit(t) ? armourOf(m, t.side, t.kind) : BUILDINGS[t.kind].armour;
  return Math.max(0.5, (w.damage + bonus) * share - armour);
}

/** The share of a ranged hit the target takes: half for the commander's infantry under cover (doc 129); fire ignores
 * cover (doc 188). */
export function coverOf(m: Match, w: Weapon, t: Target): number {
  if (w.burns || w.range <= 1 || !isUnit(t) || t.side !== 0 || UNITS[t.kind].vehicle || UNITS[t.kind].air) return 1;
  return m.cover[Math.floor(t.y) * m.cells + Math.floor(t.x)] || 1;
}

/** A hit of `w` at `share` (cover, splash) times `scale` (the shooter's rank and storm, the splash share) on a target,
 * after its own rank and retreat: on its shield first, unarmoured (doc 161), else armoured; what it took. */
function hurt(m: Match, t: Target, w: Weapon, share: number, scale: number): number {
  const k = scale * (isUnit(t) ? takenScale(t) : 1);
  t.calm = 0;
  if (t.shield > 0) return soak(m, t, rawFor(w, t, share) * k);
  const d = hitFor(m, w, t, share) * k;
  t.hp -= d;
  return d;
}

/** A blast at a point that no unit fired (a mine, doc 195): `w` on every enemy ground unit of `side` within `r` cells. */
export function blastAt(m: Match, side: Side, w: Weapon, x: number, y: number, r: number): void {
  for (const o of m.units) {
    if (o.side === side || o.hp <= 0 || o.inside !== 0 || UNITS[o.kind].air) continue;
    if (Math.hypot(o.x - x, o.y - y) - UNITS[o.kind].radius <= r) hurt(m, o, w, 1, 1);
  }
}

/** Half damage to the target's enemies standing close round it (those the weapon can hit); what it did. */
function splash(m: Match, side: number, w: Weapon, t: Target, scale: number, buckets: Buckets): number {
  const r = w.splash ?? 0;
  let done = 0;
  buckets.near(t.x, t.y, r + 1, (o) => {
    if (o === t || o.side === side || o.hp <= 0 || o.inside !== 0 || !canHit(w, UNITS[o.kind].air)) return;
    if (Math.hypot(o.x - t.x, o.y - t.y) - UNITS[o.kind].radius > r) return;
    done += hurt(m, o, w, 0.5 * coverOf(m, w, o), scale * splashShare(w, o));
  });
  return done;
}

/** One shot (a squad's volley) by `by`, a unit or a building, for the target to answer. */
export function shoot(m: Match, by: Unit | Building, w: Weapon, t: Target, buckets: Buckets): void {
  const scale = isUnit(by) ? dealtScale(by) * cryDamage(m, by) * ambushScale(by) : 1;
  let done = hurt(m, t, w, coverOf(m, w, t), scale * (isUnit(t) ? splashShare(w, t) : 1));
  if (w.splash) done += splash(m, by.side, w, t, scale, buckets);
  if (w.chain && isUnit(t)) done += leap(m, by, w, t, scale); // the luminary's chain (doc 205)
  burnHit(m, by.side, w, t.x, t.y); // explosions burn the Stewards' glow (doc 162)
  igniteHit(m, by.side, w, t.x, t.y); // and flame the jungle's green (doc 223)
  if (isUnit(by)) by.dealt += done;
  if (w.feeds && isUnit(by)) by.hp = Math.min(UNITS[by.kind].hp, by.hp + done * w.feeds); // the maw feeds (doc 209)
  if (isUnit(t)) t.hitBy = by.id;
  if (isUnit(t) && isUnit(by)) snareHit(w, by, t); // a harpoon holds a vehicle (doc 199)
  const n = isUnit(by) ? figures(by) : 1;
  m.events.push({ type: 'shot', side: by.side, look: w.look, x0: by.x, y0: by.y, x1: t.x, y1: t.y, n });
  warn(m, t);
  giveAway(m, by, t);
}

/** A chain beam's leaps from its first target (doc 205): half the damage on each, a bolt from one to the next. */
function leap(m: Match, by: Unit | Building, w: Weapon, first: Unit, scale: number): number {
  let done = 0;
  let last = first;
  for (const o of chainHits(m, by.side, w, first)) {
    done += hurt(m, o, w, CHAIN_SHARE * coverOf(m, w, o), scale);
    o.hitBy = by.id;
    m.events.push({ type: 'shot', side: by.side, look: w.look, x0: last.x, y0: last.y, x1: o.x, y1: o.y, n: 1 });
    last = o;
  }
  return done;
}

function fire(m: Match, u: Unit, w: Weapon, t: Target, buckets: Buckets): void {
  if (u.hidden) u.ambush = AMBUSH_FOR; // the shot from hiding opens an ambush (doc 183)
  shoot(m, u, w, t, buckets);
  // a shot gives a sniper away (doc 169); the drummer's beat cools it faster (doc 199)
  [u.cooldown, u.still, u.hidden] = [w.cooldown * drumPace(m, u), 0, false];
  u.exp += 1;
  if (w.once) u.hp = 0; // a barrel runner dies in its own blast (doc 155)
}

export function letGo(u: Unit): void {
  u.target = 0;
  u.chosen = false;
  u.best = Infinity;
  u.stuck = 0;
  u.home = false;
}

/** For a ground unit that cannot reach its target: the nearest enemy building that shuts it out (doc 129). Shut out
 * means the target's field cannot be followed from here, or its goal (the open cell nearest a building walled in
 * tight) does not touch the building. A crowd queueing at a gap is not shut out. */
function breachFor(m: Match, u: Unit, t: Target): Target | null {
  if (UNITS[u.kind].air) return null;
  const f = fieldTo(m, laneOf(u), Math.floor(t.x), Math.floor(t.y));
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
  if (!u.target) pickTarget(m, u, buckets, dt);
  t = u.target ? targetOf(m, u.target) : null;
  if (!t) return lookReach(m, u) > 0 && burnNearby(m, u, weaponOf(m, u.side, u.kind)); // doc 162
  const d = edgeDist(u, t);
  const aim = angleOf(t.x - u.x, t.y - u.y);
  const w = weaponOf(m, u.side, u.kind);
  if (w.minRange && d < w.minRange) return tooClose(u); // bodies that touch have a gap below 0
  if (d <= w.range && (isUnit(t) || seesThing(m, u.side, t))) { // a building in the fog is closed in on (doc 169)
    if (s.vehicle) u.turret = turnToward(u.turret, aim, TURRET_SPEED * dt);
    else u.hull = turnToward(u.hull, aim, 12 * dt);
    if (u.cooldown <= 0) fire(m, u, w, t, buckets);
    return true;
  }
  if (u.order.type === 'stop' || (!u.chosen && d > s.sight + LEASH)) {
    letGo(u);
    return false;
  }
  const wall = shutOut(u, d, dt) ? breachFor(m, u, t) : null;
  if (wall && wall !== t) {
    [u.target, u.chosen, u.best, u.stuck] = [wall.id, false, Infinity, 0];
    return true;
  }
  if (s.vehicle) u.turret = turnToward(u.turret, aim, TURRET_SPEED * dt);
  steerTo(m, u, t.x, t.y, dt, isBuilding(t) ? footprintClear(t.size) : 0);
  return true;
}
