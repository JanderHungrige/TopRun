import { buildPace, trainPace } from './doctrine';
import { FAMILY } from '../../data/rts/families';
import { BUILDINGS, CARRY, gathers, haulOf, MINE_TIME, SITE_HP, UNITS, type Side } from '../../data/rts/match-kinds';
import { addBuilding, addUnit, isPatch, isUnit, isVent, setCells, type Building, type Match, type Order, type Patch, type Unit } from './match';
import { priceOf, refund } from './match-cost';
import { refreshCover } from './match-defence';
import { deliver, dropOff, stepPump } from './match-fuel';
import { footprintClear, orderGroup, steerTo } from './match-move';
import { supply } from './match-power';
import { canPlace, rectDist, spawnSpot } from './match-sites';
import { stepResearch } from './match-tech';
import { nextSite } from './match-works';
import { stepLoot } from './wrecks';
import { arrivalFor } from './rifts';

// The economy of a match (docs 123, 128, 133, 134, 157): mining, pumping and looting, building sites, training, research. Called from
// stepMatch once a tick.

const REACH = 0.3; // edge distance at which a worker mines, drops off or builds
const SWITCH = 6; // cells: a busy patch sends a worker to a free one this near
const FIELD = 14; // cells: a patch this close to a drop-off is worth walking to
const PATCH_CLEAR = 0.8;

type GatherOrder = Extract<Order, { type: 'gather' }>;

/** A side whose sites grow by themselves (the Swarm's, doc 154); others are built by a worker standing at them. */
const grows = (m: Match, side: number): boolean => side === 1 && FAMILY[m.family].selfGrow;
type BuildOrder = Extract<Order, { type: 'build' }>;

function nearestPatch(m: Match, x: number, y: number, within: number, free: (p: Patch) => boolean): Patch | null {
  let best: Patch | null = null;
  let bestD = within;
  for (const p of m.patches) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (p.amount > 0 && d < bestD && free(p)) [best, bestD] = [p, d];
  }
  return best;
}

/** The patch lies near one of the side's drop-offs: a gatherer whose crystal is mined out goes on to such a one, never
 * from field to field across the map and into the other side's towers (doc 229). */
const served = (m: Match, side: Side, p: Patch): boolean =>
  m.buildings.some((b) => b.side === side && b.hp > 0 && BUILDINGS[b.kind].dropOff && Math.hypot(b.x - p.x, b.y - p.y) < FIELD);

/** Someone else is mining the patch right now. */
function taken(m: Match, p: Patch, u: Unit): boolean {
  if (p.miner === 0 || p.miner === u.id) return false;
  const o = m.byId.get(p.miner);
  return isUnit(o) && o.hp > 0 && o.order.type === 'gather' && o.order.patch === p.id && o.order.phase === 'mine';
}

function goMine(m: Match, u: Unit, o: GatherOrder, dt: number): void {
  let p = m.byId.get(o.patch);
  if (!isPatch(p) || p.amount <= 0) {
    const next = nearestPatch(m, u.x, u.y, 16, (q) => served(m, u.side, q));
    if (!next) return void (u.order = { type: 'idle' });
    o.patch = next.id;
    p = next;
  }
  const patch: Patch = p;
  if (Math.hypot(patch.x - u.x, patch.y - u.y) - 0.5 - UNITS[u.kind].radius > REACH) return steerTo(m, u, patch.x, patch.y, dt, PATCH_CLEAR);
  if (!taken(m, patch, u)) {
    patch.miner = u.id;
    [o.phase, o.t] = ['mine', MINE_TIME * haulOf(u.kind)];
    return;
  }
  const alt = nearestPatch(m, u.x, u.y, SWITCH, (q) => !taken(m, q, u));
  if (alt) o.patch = alt.id;
}

function mine(m: Match, u: Unit, o: GatherOrder, dt: number): void {
  const p = m.byId.get(o.patch);
  if (!isPatch(p) || p.amount <= 0) return void (o.phase = 'go');
  o.t -= dt;
  if (o.t > 0) return;
  [u.carry, u.carryFuel] = [Math.min(CARRY * haulOf(u.kind), p.amount), false];
  p.amount -= u.carry;
  p.miner = 0;
  o.phase = 'back';
  if (p.amount <= 0) removePatch(m, p);
}

function removePatch(m: Match, p: Patch): void {
  m.patches = m.patches.filter((q) => q !== p);
  m.byId.delete(p.id);
  setCells(m, p.cx, p.cy, 1, false);
}

export function stepGather(m: Match, u: Unit, o: GatherOrder, dt: number): void {
  if (stepPump(m, u, o, dt) || stepLoot(m, u, o, dt)) return;
  if (o.phase === 'go') return goMine(m, u, o, dt);
  if (o.phase === 'mine') return mine(m, u, o, dt);
  const b = dropOff(m, u);
  if (!b) return;
  if (rectDist(u.x, u.y, b) - UNITS[u.kind].radius > REACH) return steerTo(m, u, b.x, b.y, dt, footprintClear(b.size));
  deliver(m, u);
  o.phase = 'go';
}

/** Lets go of a patch the unit was mining (it got another order or died). */
export function releasePatch(m: Match, u: Unit): void {
  if (u.order.type !== 'gather') return;
  const p = m.byId.get(u.order.patch);
  if ((isPatch(p) || isVent(p)) && p.miner === u.id) p.miner = 0;
}

function startSite(m: Match, u: Unit, o: BuildOrder): void {
  if (!canPlace(m, u.side, o.kind, o.cx, o.cy)) {
    if (o.paid) refund(m, u.side, priceOf(o.kind));
    m.events.push({ type: 'refused', side: u.side, reason: 'place' });
    return void (u.order = { type: 'idle' });
  }
  const site = addBuilding(m, u.side, o.kind, o.cx, o.cy, false);
  o.paid = false;
  if (grows(m, u.side)) {
    u.hp = 0; // a drone becomes the building
    m.units = m.units.filter((v) => v !== u);
    m.byId.delete(u.id);
    return;
  }
  o.site = site.id;
}

export function stepBuild(m: Match, u: Unit, o: BuildOrder, dt: number): void {
  const size = BUILDINGS[o.kind].size;
  const spot = { cx: o.cx, cy: o.cy, size };
  if (o.site === 0) {
    if (rectDist(u.x, u.y, spot) - UNITS[u.kind].radius > REACH) return steerTo(m, u, o.cx + size / 2, o.cy + size / 2, dt, footprintClear(size));
    return startSite(m, u, o);
  }
  const site = m.byId.get(o.site);
  if (site?.cat !== 'building' || site.done || site.hp <= 0) return void (u.order = { type: 'idle' });
  if (rectDist(u.x, u.y, site) - UNITS[u.kind].radius > REACH + 0.3) return steerTo(m, u, site.x, site.y, dt, footprintClear(site.size));
  if (site.builtAt !== m.tick) grow(m, site, dt * buildPace(m, u.side));
  if (site.done) nextSite(m, u);
}

function grow(m: Match, b: Building, dt: number): void {
  const s = BUILDINGS[b.kind];
  b.builtAt = m.tick;
  b.progress = Math.min(1, b.progress + dt / s.time);
  b.hp = Math.min(s.hp, b.hp + (s.hp * (1 - SITE_HP) * dt) / s.time);
  if (b.progress < 1) return;
  b.done = true;
  b.shield = s.shield ?? 0; // a site has no shield; a finished building has it whole (doc 161)
  m.events.push({ type: 'built', side: b.side, kind: b.kind, id: b.id });
  if (s.cover) refreshCover(m);
}

function spawn(m: Match, b: Building): void {
  const kind = b.queue.shift();
  b.training = false;
  b.waiting = false;
  if (!kind) return;
  const r = b.rally;
  const rift = arrivalFor(m, b.side, UNITS[kind].worker); // out of an open rift (doc 163)
  const at = rift ?? spawnSpot(m, b, r ?? { x: b.x, y: b.y + b.size });
  const u = addUnit(m, b.side, kind, at.x, at.y);
  m.stats.trained[b.side] += 1;
  m.events.push({ type: 'trained', side: b.side, kind, id: u.id });
  const p = r ? m.byId.get(r.patch) : undefined;
  if (gathers(kind) && (isPatch(p) || isVent(p))) u.order = { type: 'gather', patch: p.id, phase: 'go', t: 0 };
  else if (r && !rift) orderGroup(m, [u], r.x, r.y, false);
}

/** A building's own tick: a Swarm site grows by itself; a finished building researches, presses scrap (the yard,
 * doc 157) and trains its queue, slower when power is short (doc 128). */
export function stepBuilding(m: Match, b: Building, dt: number): void {
  if (!b.done) {
    if (grows(m, b.side)) grow(m, b, dt);
    return;
  }
  stepResearch(m, b, dt);
  m.fuel[b.side] += (BUILDINGS[b.kind].presses ?? 0) * dt;
  const kind = b.queue[0];
  if (!kind) return;
  if (!b.training) {
    const { used, cap } = supply(m, b.side);
    if (used + UNITS[kind].supply > cap) {
      if (!b.waiting) m.events.push({ type: 'supply', side: b.side });
      b.waiting = true;
      return;
    }
    [b.training, b.trainLeft] = [true, UNITS[kind].time];
  }
  b.trainLeft -= dt * m.share[b.side] * trainPace(m, b.side, b.kind);
  if (b.trainLeft <= 0) spawn(m, b);
}
