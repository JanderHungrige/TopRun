import { familyOfKind } from '../../data/rts/families';
import { BUILDINGS, UNITS, type UnitKind } from '../../data/rts/match-kinds';
import { seesThing } from './fog';
import { DT, isUnit, type Building, type Match, type Refusal, type Unit } from './match';
import { steerTo } from './match-move';
import type { Buckets } from './spatial';
import { CRY_MAX, cries, inAura, STORM_TIME } from './cry-state';
import { figures, isSquad } from './squads';

// The Warpacks' war cry (doc 156): a meter that fills with figures at the front, kills and restlessness, drains with
// losses, and once full lets them storm; a ringleader's fall breaks the squads round it for a few seconds.

const EVERY = 10; // ticks between counts of the front
const FRONT_REACH = 7;
const FRONT_RATE = 0.05; // a second, a figure
const AURA_FILL = 1.5;
const REST_RATE = 0.08;
const KILL_PER = 15;
const LOSS_PER = 30;
const LEADER_DROP = 20;
const BREAK_REACH = 7;
const BREAK_TIME = 4;
const FLEE = 3; // cells ahead a breaking squad steers to, away from the fall

const raise = (m: Match, d: number): void => void (m.cry.level = Math.max(0, Math.min(CRY_MAX, m.cry.level + d)));

/** Whether a Warpack fighter is within FRONT_REACH of an enemy unit or building its side sees. */
function atFront(m: Match, u: Unit, buckets: Buckets): boolean {
  let near = false;
  buckets.near(u.x, u.y, FRONT_REACH, (o) => {
    if (!near && o.side === 0 && o.hp > 0 && Math.hypot(o.x - u.x, o.y - u.y) < FRONT_REACH && seesThing(m, 1, o)) near = true;
  });
  const seenBuilding = (b: Building): boolean =>
    b.side === 0 && b.hp > 0 && Math.hypot(b.x - u.x, b.y - u.y) - b.size / 2 < FRONT_REACH && seesThing(m, 1, b);
  return near || m.buildings.some(seenBuilding);
}

/** The meter's tick: ringleaders counted for the aura, the storm run down, and every half second the front counted. */
export function stepCry(m: Match, buckets: Buckets): void {
  if (!cries(m)) return;
  m.cry.leaders = m.units.filter((u) => u.side === 1 && u.kind === 'ringleader' && u.hp > 0).map((u) => ({ x: u.x, y: u.y }));
  if (m.cry.storm > 0) return void (m.cry.storm = Math.max(0, m.cry.storm - DT));
  if (m.tick % EVERY !== 0) return;
  let rate = REST_RATE;
  for (const u of m.units) {
    if (u.side !== 1 || u.hp <= 0 || UNITS[u.kind].worker || !atFront(m, u, buckets)) continue;
    rate += FRONT_RATE * figures(u) * (inAura(m, u) ? AURA_FILL : 1);
  }
  raise(m, rate * DT * EVERY);
}

/** Squads round a fallen ringleader break and run from where it fell. */
function breakPacks(m: Match, at: Unit): void {
  let n = 0;
  for (const u of m.units) {
    if (u.side !== 1 || u.hp <= 0 || !isSquad(u.kind) || !ofPacks(m, u.kind) || Math.hypot(u.x - at.x, u.y - at.y) > BREAK_REACH) continue;
    [u.fear, u.fearX, u.fearY] = [BREAK_TIME, at.x, at.y];
    n += 1;
  }
  m.events.push({ type: 'broke', side: 1, x: at.x, y: at.y, n });
}

/** An ally's units neither feed the war cry nor break with it (doc 261). */
const ofPacks = (m: Match, k: UnitKind): boolean => m.camps.length === 0 || familyOfKind(k) === 'warpack';

const priceOfThing = (t: Unit | Building): number => {
  const s = isUnit(t) ? UNITS[t.kind] : BUILDINGS[t.kind];
  return s.cost + s.fuel;
};

/** What a death does to the meter (none while a storm lasts): kills raise it, losses drain it, a ringleader's fall most. */
export function cryOnDeath(m: Match, t: Unit | Building): void {
  if (!cries(m) || m.cry.storm > 0) return;
  if (t.side === 0) return raise(m, priceOfThing(t) / KILL_PER);
  if (!isUnit(t) || UNITS[t.kind].worker || UNITS[t.kind].weapon.once || !ofPacks(m, t.kind)) return;
  raise(m, -priceOfThing(t) / LOSS_PER);
  if (t.kind !== 'ringleader') return;
  raise(m, -LEADER_DROP);
  breakPacks(m, t);
}

/** A breaking squad's tick: it runs away from the fall and holds its fire. */
export function stepFear(m: Match, u: Unit, dt: number): void {
  u.fear = Math.max(0, u.fear - dt);
  const [dx, dy] = [u.x - u.fearX, u.y - u.fearY];
  const d = Math.hypot(dx, dy) || 1;
  steerTo(m, u, u.x + (dx / d) * FLEE, u.y + (dy / d) * FLEE, dt);
}

/** The `storm` order: only with a full meter and no storm under way; it empties the meter and steadies the broken. */
export function callStorm(m: Match, side: number): Refusal | null {
  if (side !== 1 || !cries(m)) return 'kind';
  if (m.cry.level < CRY_MAX || m.cry.storm > 0) return 'locked';
  [m.cry.storm, m.cry.level] = [STORM_TIME, 0];
  for (const u of m.units) if (u.side === 1) u.fear = 0;
  m.events.push({ type: 'storm', side: 1 });
  return null;
}
