import { UNITS, type UnitKind } from '../../data/rts/match-kinds';
import type { Match, Unit } from './match';
import { priceOf } from './match-cost';

// What a bot playtest measures (doc 215), the numbers the RTS report asks for: when the sides first meet and first
// hit each other's base, how much of the match is fighting and the longest lull, each side's units made and lost (by
// kind and by value), its peak army, the money it lets pile up, and units that stand stuck on an order. Fed each tick
// with the tick's events, before they are cleared.

/** Minerals a side may hold before the money counts as banked (not spent). */
export const BANKED = 600;
/** How often the stuck check samples positions, and how long a unit on an order must stay put to count as stuck. */
const SAMPLE = 5;
const STUCK_AFTER = 20;
/** A unit that moved less than this (cells) over STUCK_AFTER seconds has not moved. */
const STILL = 0.5;
/** Ticks a second (the simulation's 20 Hz). */
const TICKS = 20;

export interface SideStats {
  made: Partial<Record<UnitKind, number>>;
  lost: Partial<Record<UnitKind, number>>;
  /** Minerals and fuel of the units it lost. */
  valueLost: number;
  /** Peak supply of its fighting units (no workers). */
  peakArmy: number;
  /** Seconds it held at least BANKED minerals. */
  banked: number;
  /** When its buildings or units were first attacked (null: never). */
  firstHit: number | null;
  /** Buildings it lost. */
  buildingsLost: number;
  /** The value (minerals + fuel) of its fighting units at minutes 3, 6, 10 and 15 (null: the match was over). */
  armyAt: (number | null)[];
}

export interface MatchStats {
  sides: [SideStats, SideStats];
  firstShot: number | null;
  /** Seconds in which a shot was fired. */
  fighting: number;
  longestLull: number;
  lastShot: number;
  /** Units that stood still for STUCK_AFTER seconds with a move order, by kind. */
  stuck: Partial<Record<UnitKind, number>>;
  /** Where each unit on a move order stood at the last samples: id → [x, y, time]. */
  trail: Map<number, [number, number, number]>;
  stuckIds: Set<number>;
  shotThisSecond: boolean;
}

/** The minutes the power windows are read at (the RTS report: who is ahead early, in the middle, late). */
export const MARKS = [3, 6, 10, 15] as const;

const side = (): SideStats => ({
  made: {}, lost: {}, valueLost: 0, peakArmy: 0, banked: 0, firstHit: null, buildingsLost: 0, armyAt: MARKS.map(() => null),
});

export const newStats = (): MatchStats => ({
  sides: [side(), side()], firstShot: null, fighting: 0, longestLull: 0, lastShot: 0, stuck: {}, trail: new Map(),
  stuckIds: new Set(), shotThisSecond: false,
});

const add = (r: Partial<Record<UnitKind, number>>, k: UnitKind): void => void (r[k] = (r[k] ?? 0) + 1);

function events(s: MatchStats, m: Match): void {
  for (const e of m.events) {
    if (e.type === 'trained') add(s.sides[e.side].made, e.kind);
    else if (e.type === 'attacked') s.sides[e.side].firstHit ??= m.time;
    else if (e.type === 'death' && e.building) s.sides[e.side].buildingsLost++;
    else if (e.type === 'death' && e.kind in UNITS) {
      const k = e.kind as UnitKind;
      add(s.sides[e.side].lost, k);
      const p = priceOf(k);
      s.sides[e.side].valueLost += p.cost + p.fuel;
    } else if (e.type === 'shot') {
      if (s.firstShot === null) s.firstShot = m.time;
      else s.longestLull = Math.max(s.longestLull, m.time - s.lastShot);
      s.lastShot = m.time;
      s.shotThisSecond = true;
    }
  }
}

const onMove = (u: Unit): boolean => u.order.type === 'move' && u.inside === 0 && u.target === 0 && u.hp > 0;

/** Units on a move order that have not moved for STUCK_AFTER seconds. */
function stuckCheck(s: MatchStats, m: Match): void {
  const seen = new Set<number>();
  for (const u of m.units) {
    if (!onMove(u)) continue;
    seen.add(u.id);
    const t = s.trail.get(u.id);
    if (!t || Math.hypot(u.x - t[0], u.y - t[1]) > STILL) s.trail.set(u.id, [u.x, u.y, m.time]);
    else if (m.time - t[2] >= STUCK_AFTER && !s.stuckIds.has(u.id)) {
      s.stuckIds.add(u.id);
      add(s.stuck, u.kind);
    }
  }
  for (const id of [...s.trail.keys()]) if (!seen.has(id)) s.trail.delete(id);
}

function perSecond(s: MatchStats, m: Match): void {
  if (s.shotThisSecond) s.fighting++;
  s.shotThisSecond = false;
  for (const sd of [0, 1] as const) {
    if (m.minerals[sd] >= BANKED) s.sides[sd].banked++;
    const army = m.units.filter((u) => u.side === sd && u.hp > 0 && !UNITS[u.kind].worker);
    s.sides[sd].peakArmy = Math.max(s.sides[sd].peakArmy, army.reduce((a, u) => a + UNITS[u.kind].supply, 0));
    const mark = MARKS.findIndex((t) => t * 60 * TICKS === m.tick);
    if (mark >= 0) s.sides[sd].armyAt[mark] = army.reduce((a, u) => a + priceOf(u.kind).cost + priceOf(u.kind).fuel, 0);
  }
}

/** Feeds a tick: call after the tick, before its events are cleared. */
export function recordTick(s: MatchStats, m: Match): void {
  events(s, m);
  if (m.tick % TICKS === 0) perSecond(s, m);
  if (m.tick % (SAMPLE * TICKS) === 0) stuckCheck(s, m);
}

/** The match's end: closes the lull that runs to the end. */
export function closeStats(s: MatchStats, m: Match): void {
  if (s.firstShot !== null) s.longestLull = Math.max(s.longestLull, m.time - s.lastShot);
}
