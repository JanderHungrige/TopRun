import { UNITS, type BuildingKind, type Side, type UnitKind } from '../../data/rts/match-kinds';
import { isBuilding, type Building, type Match, type Order, type Refusal, type Unit } from './match';
import { refillShare } from './doctrine';
import { lack, pay, type Price } from './match-cost';
import { driveGroup, orderGroup } from './match-move';
import { own, reset } from './match-orders-kit';
import { rectDist } from './match-sites';
import { figureHp, isSquad } from './squads';

// A squad's orders (doc 152): reinforce — refill lost figures piece by piece near a reinforcement point, paying as
// each piece starts — and retreat — fall back to the nearest base building, faster, holding fire and harder to hurt.

/** Cells from a building's edge within which a squad refills, and where a retreat ends. */
export const REINFORCE_REACH = 4;
/** A refilled figure costs this share of a figure's price, and takes this share of a figure's training time. */
export const REFILL_PRICE = 0.7;
export const REFILL_TIME = 0.6;
/** A retreat runs at this many times the unit's speed. */
export const RETREAT_SPEED = 1.3;

const POINTS: readonly BuildingKind[] = ['hq', 'barracks', 'bunker'];
const HAVENS: readonly BuildingKind[] = ['hq', 'barracks', 'depot', 'airfield', 'bunker'];

const usable = (u: Unit, b: Building, kinds: readonly BuildingKind[]): boolean =>
  b.side === u.side && b.done && b.hp > 0 && kinds.includes(b.kind);

const reach = (u: Unit, b: Building): number => rectDist(u.x, u.y, b) - UNITS[u.kind].radius;

/** Whether a unit stands where it can be reinforced: near a finished HQ, barracks or bunker of its side. */
export const atPoint = (m: Match, u: Unit): boolean =>
  m.buildings.some((b) => usable(u, b, POINTS) && reach(u, b) <= REINFORCE_REACH);

/** The price of refilling `hp` of a squad's health; `factor`: a doctrine's (doc 234). */
export function refillPrice(kind: UnitKind, hp: number, factor = 1): Price {
  const s = UNITS[kind];
  const share = (factor * REFILL_PRICE * hp) / s.hp;
  return { cost: Math.round(s.cost * share), fuel: Math.round(s.fuel * share) };
}

export const refillTime = (kind: UnitKind, hp: number): number => (REFILL_TIME * UNITS[kind].time * hp) / UNITS[kind].hp;

/** Marks the selected squads that are not full for reinforcing. */
export function reinforce(m: Match, side: Side, ids: readonly number[]): Refusal | null {
  const squads = m.units.filter((u) => ids.includes(u.id) && u.side === side && isSquad(u.kind) && u.hp < UNITS[u.kind].hp);
  if (squads.length === 0) return 'kind';
  for (const u of squads) if (u.reinforce === 'off') u.reinforce = 'want';
  return null;
}

function nearestHaven(m: Match, u: Unit): Building | null {
  let best: Building | null = null;
  let bestD = Infinity;
  for (const b of m.buildings) {
    if (!usable(u, b, HAVENS)) continue;
    const d = reach(u, b);
    if (d < bestD) [best, bestD] = [b, d];
  }
  return best;
}

/** Sends the selected fighters back to their nearest base building, those bound for the same one as a group. */
export function retreat(m: Match, side: Side, ids: readonly number[]): Refusal | null {
  const by = new Map<number, Unit[]>();
  for (const u of own(m, side, ids)) {
    if (UNITS[u.kind].worker) continue;
    const b = nearestHaven(m, u);
    if (!b) continue;
    reset(m, u);
    by.set(b.id, [...(by.get(b.id) ?? []), u]);
  }
  if (by.size === 0) return 'kind';
  for (const [to, units] of by) {
    const b = m.byId.get(to);
    if (!isBuilding(b)) continue;
    orderGroup(m, units, b.x, b.y + b.size / 2 + 1, false);
    const group = units[0]?.order.type === 'move' ? units[0].order.group : -1;
    const g = m.groups.get(group);
    if (g) g.speed *= RETREAT_SPEED;
    for (const u of units) u.order = { type: 'retreat', group, to };
  }
  return null;
}

/** A retreat: drive with its group until it is within reach of its building (or the group's end), then stand. */
export function stepRetreat(m: Match, u: Unit, o: Extract<Order, { type: 'retreat' }>, dt: number): void {
  const b = m.byId.get(o.to);
  const arrived = isBuilding(b) && reach(u, b) <= REINFORCE_REACH;
  if (arrived || driveGroup(m, u, o.group, dt)) {
    Object.assign(u, { home: true, back: false, sx: u.x, sy: u.y });
    u.order = { type: 'idle' };
  }
}

/** A squad's reinforcing this tick: a piece under way goes on while it is at a point; the next starts when paid. */
export function stepRefill(m: Match, u: Unit, dt: number): void {
  if (u.reinforce === 'off') return;
  const max = UNITS[u.kind].hp;
  const here = atPoint(m, u);
  if (u.refill > 0) {
    if (!here) return;
    u.refill -= dt;
    if (u.refill <= 0) [u.hp, u.refill, u.refillHp] = [Math.min(max, u.hp + u.refillHp), 0, 0];
    return;
  }
  if (u.hp >= max) return void (u.reinforce = 'off');
  if (!here) return;
  const piece = Math.min(max - u.hp, figureHp(u.kind));
  const price = refillPrice(u.kind, piece, refillShare(m, u.side));
  const short = lack(m, u.side, price);
  if (short) {
    if (u.reinforce === 'want') m.events.push({ type: 'refused', side: u.side, reason: short });
    u.reinforce = 'broke';
    return;
  }
  pay(m, u.side, price);
  [u.reinforce, u.refill, u.refillHp] = ['want', refillTime(u.kind, piece), piece];
}
