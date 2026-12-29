import { BUILDINGS, UNITS, type UnitKind } from '../../data/rts/match-kinds';
import type { Building, Match, Unit } from './match-types';
import { rank } from './squads';

// The battle's own record (doc 232), kept by the simulation as it runs: what each side lost and was worth, buildings
// razed, both sides' strength over time, and the commander's best unit — remembered after it falls. The end screens
// show it. Pure.

/** Seconds between two points of the army curve. */
export const CURVE_EVERY = 10;
const CURVE_TICKS = CURVE_EVERY * 20;

export interface BestUnit { id: number; kind: UnitKind; kills: number; dealt: number; rank: number; alive: boolean }

export interface FieldReport {
  /** Minerals and fuel of the units and buildings each side lost. */
  value: [number, number];
  /** Buildings each side lost (not fences, sandbags and the like). */
  razed: [number, number];
  /** Each side's fighting value every CURVE_EVERY seconds. */
  curve: [number[], number[]];
  best: BestUnit | null;
}

export const newReport = (): FieldReport => ({ value: [0, 0], razed: [0, 0], curve: [[], []], best: null });

const worth = (kind: UnitKind): number => UNITS[kind].cost + UNITS[kind].fuel;

const beats = (u: Pick<Unit, 'kills' | 'dealt'>, b: BestUnit | null): boolean =>
  u.kills > 0 && (!b || u.kills > b.kills || (u.kills === b.kills && u.dealt > b.dealt));

/** Puts a commander's unit into the record when it is the best so far, or keeps the record's own up to date. */
function rate(r: FieldReport, u: Unit, alive: boolean): void {
  if (u.side !== 0 || (r.best?.id !== u.id && !beats(u, r.best))) return;
  r.best = { id: u.id, kind: u.kind, kills: u.kills, dealt: u.dealt, rank: rank(u), alive };
}

export function noteFallen(m: Match, u: Unit): void {
  m.report.value[u.side] += worth(u.kind);
  rate(m.report, u, false);
}

export function noteRazed(m: Match, b: Building): void {
  const s = BUILDINGS[b.kind];
  if (!b.done || s.line || !s.targetable) return;
  m.report.razed[b.side] += 1;
  m.report.value[b.side] += s.cost + s.fuel;
}

/** What a unit's shot did goes to its account; a squad that reaches a rank by it raises `ranked`. */
export function earn(m: Match, u: Unit, done: number): void {
  const before = rank(u);
  u.dealt += done;
  const now = rank(u);
  if (now > before) m.events.push({ type: 'ranked', side: u.side, kind: u.kind, x: u.x, y: u.y, rank: now });
}

/** The fighting value a side has on the field now. */
export const strengthNow = (m: Match, side: 0 | 1): number =>
  m.units.reduce((n, u) => n + (u.side === side && u.hp > 0 && !UNITS[u.kind].worker ? worth(u.kind) : 0), 0);

/** Once a tick: a point of the curve when it is due, and at the end. */
export function stepReport(m: Match): void {
  if (m.tick % CURVE_TICKS !== 0 && !m.result) return;
  for (const side of [0, 1] as const) m.report.curve[side].push(strengthNow(m, side));
  for (const u of m.units) rate(m.report, u, true);
}
