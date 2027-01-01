import { UNITS, type Side, type UnitKind } from '../../data/rts/match-kinds';
import type { MatchMap } from '../../data/rts/match-map';
import { hewnUnit } from './ice-coat';
import { addUnit, makeMatch, type Match, type Unit } from './match';
import { issue } from './match-orders';
import { stepMatch } from './match-step';

// The balance kit's fight lab (doc 153): two armies of equal value meet in the open on the real simulation, and the
// result says who traded better. matrix() fights every pair of kinds; the counter tests and the balance report read it.

export interface Squadron {
  kind: UnitKind;
  n: number;
}
export type Army = readonly Squadron[];

export interface FightResult {
  winner: Side | null;
  time: number;
  valueA: number;
  valueB: number;
  lostA: number;
  lostB: number;
  /** The value A destroyed over the value A lost (a loss of 0 counts as a tenth of A's cheapest unit). */
  exchangeA: number;
  leftA: number;
  leftB: number;
}

export const ARENA = 48;
export const FIGHT_MAX = 150;
const STARTS: Readonly<Record<Side, { x: number; y: number }>> = { 0: { x: 10, y: 12 }, 1: { x: 38, y: 12 } };
const PER_ROW = 6;
const JITTER = 0.6;

/** An open field with the two main buildings far behind the fight (a match is lost without its main building). */
const FIELD: MatchMap = {
  id: 'dunes', cells: ARENA, rocks: [], patches: [], vents: [], workers: 0, minerals: 0,
  starts: { 0: { cx: 1, cy: ARENA - 4 }, 1: { cx: ARENA - 4, cy: ARENA - 4 } },
};

/** The same field in the snow, before any blizzard: the Ice Hewers live nowhere else (doc 274). */
const SNOWFIELD: MatchMap = { ...FIELD, world: 'winter', degrees: -12 };
export type Ground = 'plain' | 'cold';
const fieldOf = (armies: readonly Army[]): Ground => (armies.some((a) => a.some((s) => hewnUnit(s.kind))) ? 'cold' : 'plain');

/** What a unit is worth: minerals plus twice its fuel, the scarcer resource (doc 133). */
export const valueOf = (kind: UnitKind): number => UNITS[kind].cost + 2 * UNITS[kind].fuel;

/** As many of a kind as `budget` value buys, at least one; no part squads. */
export const armyOf = (kind: UnitKind, budget: number): Army => [{ kind, n: Math.max(1, Math.floor(budget / valueOf(kind))) }];

const worth = (army: Army): number => army.reduce((v, s) => v + valueOf(s.kind) * s.n, 0);

/** Rows round the side's start, front row nearest the enemy, facing it; each unit a little off its place by the
 * match's seed, so seeds differ. */
function place(m: Match, side: Side, army: Army): Unit[] {
  const { x, y } = STARTS[side];
  const toward = side === 0 ? 1 : -1;
  const kinds = army.flatMap((s) => Array.from({ length: s.n }, () => s.kind));
  return kinds.map((kind, i) => {
    const gap = UNITS[kind].radius * 2 + 0.4;
    const [row, col] = [Math.floor(i / PER_ROW), i % PER_ROW];
    const [jx, jy] = [m.rng.range(-JITTER, JITTER), m.rng.range(-JITTER, JITTER)];
    const u = addUnit(m, side, kind, x - toward * row * gap + jx, y + (col - (PER_ROW - 1) / 2) * gap + jy);
    u.hull = u.turret = side === 0 ? Math.PI / 2 : (3 * Math.PI) / 2;
    return u;
  });
}

/** The value a side lost: its dead in full, its survivors by the share of health they lost (a squad's figures, a
 * vehicle's repairs). */
const lost = (units: readonly Unit[]): number =>
  units.reduce((v, u) => v + valueOf(u.kind) * Math.min(1, Math.max(0, 1 - u.hp / UNITS[u.kind].hp)), 0);

/** Runs one fight to the end (or FIGHT_MAX seconds), on cold ground where one army is the Ice Hewers'; `ground` overrides it (without
 * a winter all ground counts as warm to them). */
export function fight(a: Army, b: Army, seed: number, ground: Ground = fieldOf([a, b])): FightResult {
  const m = makeMatch(ground === 'cold' ? SNOWFIELD : FIELD, seed, { fog: false });
  const us = place(m, 0, a);
  const them = place(m, 1, b);
  issue(m, 0, { type: 'attackMove', ids: us.map((u) => u.id), x: STARTS[1].x, y: STARTS[1].y });
  issue(m, 1, { type: 'attackMove', ids: them.map((u) => u.id), x: STARTS[0].x, y: STARTS[0].y });
  const alive = (list: readonly Unit[]): number => list.filter((u) => u.hp > 0).length;
  while (m.time < FIGHT_MAX && alive(us) > 0 && alive(them) > 0) {
    m.events.length = 0;
    stepMatch(m);
  }
  const [leftA, leftB] = [alive(us), alive(them)];
  const [lostA, lostB] = [lost(us), lost(them)];
  const floor = Math.min(...a.map((s) => valueOf(s.kind))) / 10;
  const winner: Side | null = leftA > 0 && leftB === 0 ? 0 : leftB > 0 && leftA === 0 ? 1 : null;
  return { winner, time: m.time, valueA: worth(a), valueB: worth(b), lostA, lostB, exchangeA: lostB / Math.max(lostA, floor), leftA, leftB };
}

export interface PairResult {
  a: UnitKind;
  b: UnitKind;
  /** A's mean exchange over the seeds (geometric, so 2 and ½ average to 1), and how many of them A won. */
  exchange: number;
  wins: number;
  fights: number;
}

export const SEEDS: readonly number[] = [1, 2, 3, 4, 5, 6];

/** A's side of a fight, whichever side of the field it stood on: its exchange and whether it won. */
function asA(a: Army, b: Army, seed: number, ground?: Ground): { exchange: number; won: boolean } {
  if (seed % 2 === 1) {
    const r = fight(a, b, seed, ground);
    return { exchange: r.exchangeA, won: r.winner === 0 };
  }
  const r = fight(b, a, seed, ground);
  const floor = Math.min(...a.map((s) => valueOf(s.kind))) / 10;
  return { exchange: r.lostA / Math.max(r.lostB, floor), won: r.winner === 1 };
}

/** Every pair of kinds at equal value, A from `kinds` against B from `against`, over the seeds; odd seeds put A on
 * the commander's side and even seeds on the other, so whoever moves first in a tick has no say. */
export function matrix(kinds: readonly UnitKind[], against: readonly UnitKind[], budget = 900, seeds: readonly number[] = SEEDS, ground?: Ground): PairResult[] {
  const out: PairResult[] = [];
  for (const a of kinds) {
    for (const b of against) {
      const runs = seeds.map((s) => asA(armyOf(a, budget), armyOf(b, budget), s, ground));
      const exchange = Math.exp(runs.reduce((v, r) => v + Math.log(Math.max(1e-3, r.exchange)), 0) / runs.length);
      out.push({ a, b, exchange, wins: runs.filter((r) => r.won).length, fights: runs.length });
    }
  }
  return out;
}
