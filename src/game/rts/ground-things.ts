import type { UnitKind } from '../../data/rts/match-kinds';

// The things on the ground that are not units or buildings (docs 123, 133, 148, 157): mineral patches, fuel vents and
// wrecks. Part of the match's state (match-types.ts).

export interface Patch {
  cat: 'patch';
  id: number;
  cx: number;
  cy: number;
  x: number;
  y: number;
  amount: number;
  /** What it held at the start (its art shows how much is left, doc 148). */
  start: number;
  /** The worker mining it now (0 = free). */
  miner: number;
}

/** A fuel vent (doc 133): 2 × 2 cells, pumped through the extractor standing on it. */
export interface Vent {
  cat: 'vent';
  id: number;
  cx: number;
  cy: number;
  x: number;
  y: number;
  size: number;
  amount: number;
  /** The worker at its pump now (0 = free). */
  miner: number;
}

/** What a wreck shows (doc 157): a heap or rubble, or the dead unit it was. */
export type WreckLook = 'heap' | 'rubble' | UnitKind;

/** A wreck or a scrap heap (doc 157): scrap to loot, not blocking. */
export interface Wreck {
  cat: 'wreck';
  id: number;
  x: number;
  y: number;
  amount: number;
  start: number;
  look: WreckLook;
  facing: number;
  /** Left by a fight (else one of the map's heaps). */
  battle: boolean;
}
