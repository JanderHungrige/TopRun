import { BUILDINGS, UNITS, type BuildingKind, type Side, type UnitKind } from '../../data/rts/match-kinds';
import { RESEARCH, type ResearchKind } from '../../data/rts/research';
import type { Match } from './match';

// Prices in minerals and fuel (doc 133): what a unit, a building or a research level costs, whether a side can pay
// it, paying and paying back.

export interface Price {
  cost: number;
  fuel: number;
}

const isUnitKind = (k: UnitKind | BuildingKind): k is UnitKind => k in UNITS;

export function priceOf(kind: UnitKind | BuildingKind): Price {
  const s = isUnitKind(kind) ? UNITS[kind] : BUILDINGS[kind];
  return { cost: s.cost, fuel: s.fuel };
}

/** The price of a research's next level (from level 0), or null when every level is done. */
export function researchPrice(kind: ResearchKind, level: number): Price | null {
  const l = RESEARCH[kind].levels[level];
  return l ? { cost: l.cost, fuel: l.fuel } : null;
}

/** What the side lacks for a price: minerals first, then fuel; null when it can pay. */
export function lack(m: Match, side: Side, p: Price): 'cost' | 'fuel' | null {
  if (m.minerals[side] < p.cost) return 'cost';
  return m.fuel[side] < p.fuel ? 'fuel' : null;
}

export const canPay = (m: Match, side: Side, p: Price): boolean => lack(m, side, p) === null;

/** Takes the price (or, with a share of −1, gives it back). */
export function pay(m: Match, side: Side, p: Price, share = 1): void {
  m.minerals[side] -= p.cost * share;
  m.fuel[side] -= p.fuel * share;
}

export const refund = (m: Match, side: Side, p: Price): void => pay(m, side, p, -1);
