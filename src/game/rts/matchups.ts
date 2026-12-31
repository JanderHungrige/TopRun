import { COUNTERS, type Counter } from '../../data/rts/counters';
import { FAMILY, familyOfKind } from '../../data/rts/families';
import { canHit, UNITS, type UnitKind } from '../../data/rts/match-kinds';
import type { Match } from './match';
import { banned } from './match-tech';
import { enemies } from './allies';

// What beats what, for the player (doc 231): the designed counters (doc 153) cut down to this match — the family on
// this map, the kinds this mission allows. Hard counters come first. Pure.

/** The most kinds a line of the panel names. */
export const NAMED = 3;

const hardFirst = (list: Counter[]): Counter[] => [...list.filter((c) => c.kind === 'hard'), ...list.filter((c) => c.kind === 'soft')];
const mine = (m: Match, k: UnitKind): boolean => familyOfKind(k) === null && !banned(m, 0, k);
const theirs = (m: Match, k: UnitKind): boolean => enemies(m).some((f) => FAMILY[f].units.includes(k));

/** How well a commander's kind is made for an enemy the table does not list (support and specialists), by its weapon:
 * against a flier what shoots up, against a large body its bonus, against the rest its bonus and its blast. */
function fit(own: UnitKind, enemy: UnitKind): number {
  const [w, e] = [UNITS[own].weapon, UNITS[enemy]];
  if (!canHit(w, e.air)) return 0;
  if (e.air) return w.hits === 'air' ? 3 : 1 + (e.large ? (w.vsLarge ?? 0) : 0) / 100;
  return e.large ? (w.vsLarge ?? 0) : (w.vsInfantry ?? 0) + (w.splash ?? 0) * 4;
}

/** The commander's kinds that beat an enemy kind: the designed counters, else the kinds whose weapon fits it. */
export function beatenBy(m: Match, enemy: UnitKind): UnitKind[] {
  const listed = hardFirst(COUNTERS.filter((c) => c.loser === enemy && mine(m, c.winner))).map((c) => c.winner);
  if (listed.length > 0) return listed.slice(0, NAMED);
  const kinds = (Object.keys(UNITS) as UnitKind[]).filter((k) => mine(m, k) && fit(k, enemy) > 0);
  return kinds.sort((a, b) => fit(b, enemy) - fit(a, enemy)).slice(0, NAMED);
}

/** The enemy kinds a commander's kind beats. */
export const strongAgainst = (m: Match, own: UnitKind): UnitKind[] =>
  hardFirst(COUNTERS.filter((c) => c.winner === own && theirs(m, c.loser))).slice(0, NAMED).map((c) => c.loser);

/** The enemy kinds that beat a commander's kind. */
export const weakAgainst = (m: Match, own: UnitKind): UnitKind[] =>
  hardFirst(COUNTERS.filter((c) => c.loser === own && theirs(m, c.winner))).slice(0, NAMED).map((c) => c.winner);

/** The enemy fighters met so far: each kind's greatest value seen at once. */
export type Met = Map<UnitKind, number>;

/** Adds what the commander sees of the enemy now to what it has met. */
export function noteMet(met: Met, seen: readonly UnitKind[]): void {
  const now: Met = new Map();
  for (const k of seen) if (!UNITS[k].worker) now.set(k, (now.get(k) ?? 0) + UNITS[k].cost + UNITS[k].fuel);
  for (const [k, v] of now) met.set(k, Math.max(met.get(k) ?? 0, v));
}

/** For a building that trains: the weightiest enemy kind met that one of its kinds beats, and those kinds. */
export function adviceFor(m: Match, trains: readonly UnitKind[], met: Met): { foe: UnitKind; best: UnitKind[] } | null {
  for (const [foe] of [...met].sort((a, b) => b[1] - a[1])) {
    const best = beatenBy(m, foe).filter((k) => trains.includes(k));
    if (best.length > 0) return { foe, best };
  }
  return null;
}
