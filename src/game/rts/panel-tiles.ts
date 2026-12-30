import { BUILDINGS, UNITS, type BuildingKind, type UnitKind } from '../../data/rts/match-kinds';
import { priceOf } from './match-cost';
import type { Match } from './match-types';
import { power, supply } from './match-power';

// The panel's picture tiles (doc 246), pure: where they lie, what a price consists of and what of it is short.

/** The strip the buttons share, beside the selection's text. */
export const STRIP = { x: 446, y: 623, w: 818, h: 84 } as const;
const GAP = 6;
const WIDEST = 96;
/** CANCEL and BACK stand at the end, narrower. */
export const SIDE_W = 48;

export interface TileRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** `n` tiles in one row and `side` narrow buttons after them. */
export function tileRow(n: number, side: number): TileRect[] {
  const free = STRIP.w - side * (SIDE_W + GAP);
  const w = Math.min(WIDEST, Math.floor((free - GAP * (n - 1)) / Math.max(1, n)));
  const tiles = Array.from({ length: n }, (_, i) => ({ x: STRIP.x + i * (w + GAP), y: STRIP.y, w, h: STRIP.h }));
  const after = STRIP.x + n * (w + GAP);
  return [...tiles, ...Array.from({ length: side }, (_, i) => ({ x: after + i * (SIDE_W + GAP), y: STRIP.y, w: SIDE_W, h: STRIP.h }))];
}

export type Purse = 'minerals' | 'fuel' | 'supply' | 'power';

export interface PricePart {
  purse: Purse;
  /** What it takes; a building that gives supply or power has a negative one. */
  n: number;
  /** There is not enough of it now. */
  short: boolean;
}

const isUnitKind = (k: UnitKind | BuildingKind): k is UnitKind => k in UNITS;

/** A price in minerals and fuel, fuel only where it costs any. */
export function payParts(m: Match, p: { cost: number; fuel: number }): PricePart[] {
  const parts: PricePart[] = [{ purse: 'minerals', n: p.cost, short: m.minerals[0] < p.cost }];
  return p.fuel > 0 ? [...parts, { purse: 'fuel', n: p.fuel, short: m.fuel[0] < p.fuel }] : parts;
}

/** What a unit or building takes besides: supply for a unit, power for a building (or what it gives). */
export function sideParts(m: Match, kind: UnitKind | BuildingKind): PricePart[] {
  if (isUnitKind(kind)) {
    const n = UNITS[kind].supply;
    const { used, cap } = supply(m, 0);
    return n > 0 ? [{ purse: 'supply', n, short: used + n > cap }] : [];
  }
  const b = BUILDINGS[kind];
  const { made, drawn } = power(m, 0);
  const out: PricePart[] = [];
  if (b.supply > 0) out.push({ purse: 'supply', n: -b.supply, short: false });
  if (b.power !== 0) out.push({ purse: 'power', n: -b.power, short: b.power < 0 && drawn - b.power > made });
  return out;
}

export const priceParts = (m: Match, kind: UnitKind | BuildingKind): PricePart[] => payParts(m, priceOf(kind));
