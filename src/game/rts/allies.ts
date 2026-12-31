import { FAMILY, familyOfBuilding, familyOfKind, type Family } from '../../data/rts/families';
import type { BuildingKind, Side, UnitKind } from '../../data/rts/match-kinds';
import type { Brain, Building, Match } from './match-types';

// Two enemy families that hold one map together (doc 261), pure. Both are side 1: they share what they see and never fight
// each other. What belongs to whom is told by its kind — every kind is one family's. Each camp has its own purse; the one
// whose turn it is has it in the match's own fields (`minerals[1]`, `fuel[1]`, `income[1]`, `family`), so the brains, the
// workers and the prices work as they do with one family. With one family `m.camps` is empty and nothing here does anything.

export interface Camp {
  family: Family;
  minerals: number;
  fuel: number;
  income: number;
}

/** The supply each of two camps may field; one family alone has the usual cap. */
export const CAMP_SUPPLY = 70;

/** Opens the camps, each with the purse the map gives a side; the first one's turn. */
export function openCamps(m: Match, families: readonly Family[]): void {
  m.camps = families.map((family) => ({ family, minerals: m.minerals[1], fuel: m.fuel[1], income: m.income[1] }));
  m.camp = 0;
}

/** Makes it camp `k`'s turn: the purse in the match goes back to its camp, `k`'s comes in. */
export function useCamp(m: Match, k: number): void {
  const next = m.camps[k];
  const was = m.camps[m.camp];
  if (!next || !was || k === m.camp) return;
  Object.assign(was, { minerals: m.minerals[1], fuel: m.fuel[1], income: m.income[1] });
  [m.minerals[1], m.fuel[1], m.income[1], m.family, m.camp] = [next.minerals, next.fuel, next.income, next.family, k];
}

const campNo = (m: Match, family: Family | null): number => Math.max(0, m.camps.findIndex((c) => c.family === family));

/** The turn of whoever a side-1 unit or building belongs to. */
export function turnOfUnit(m: Match, side: Side, kind: UnitKind): void {
  if (side === 1 && m.camps.length > 0) useCamp(m, campNo(m, familyOfKind(kind)));
}
export function turnOfBuilding(m: Match, side: Side, kind: BuildingKind): void {
  if (side === 1 && m.camps.length > 0) useCamp(m, campNo(m, familyOfBuilding(kind)));
}
export function turnOf(m: Match, family: Family): void {
  if (m.camps.length > 0) useCamp(m, campNo(m, family));
}

/** The enemy's families: one, or the two allies. */
export const enemies = (m: Match): readonly Family[] => (m.camps.length > 0 ? m.camps.map((c) => c.family) : [m.family]);

/** Whether any enemy family lives on glowing ground, cries for war or loots wrecks. */
export const anyone = (m: Match, does: 'glows' | 'cries' | 'scavenges'): boolean => enemies(m).some((f) => FAMILY[f][does]);

/** Whether a side's unit or building belongs to the camp whose turn it is (everything does while there is one). */
export const mineUnit = (m: Match, side: Side, kind: UnitKind): boolean => side === 0 || m.camps.length === 0 || familyOfKind(kind) === m.family;
export const mineBuilding = (m: Match, side: Side, kind: BuildingKind): boolean =>
  side === 0 || m.camps.length === 0 || familyOfBuilding(kind) === m.family;

/** The main buildings of every enemy family that stand. */
export const enemyMains = (m: Match): Building[] =>
  m.buildings.filter((b) => b.side === 1 && b.hp > 0 && enemies(m).some((f) => FAMILY[f].main === b.kind));

/** A camp's brain: it thinks with its own purse in place, then hands the turn back. */
export const campBrain = (k: number, brain: Brain): Brain => (m) => {
  const was = m.camp;
  useCamp(m, k);
  brain(m);
  useCamp(m, was);
};
