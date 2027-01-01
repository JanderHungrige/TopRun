import type { BuildingKind } from '../../data/rts/match-kinds';
import { cellHash } from '../../game/rts/cell-hash';

// Which of a piece's look variants a cell shows (docs 180–183, 237, 238), pure: a fixed hash of the cell, so a piece never
// flickers and needs no save, and pieces beside each other mostly differ. A frame a sheet lacks falls back to the
// plain one, so a sheet without variants still draws.

/** How many look variants a kind's sheet has (one when it is not listed). What a base produces with has one look and two
 * sisters that differ in details only; main buildings and defences have looks of their own (doc 250). */
export const VARIANTS: Readonly<Partial<Record<BuildingKind, number>>> = {
  sandbags: 4, trench: 3, fence: 3, wall: 3, bunker: 4, net: 4,
  hq: 3, generator: 3, quarters: 3, pump: 3, barracks: 3, depot: 3, armoury: 3, lab: 3, airfield: 3, heater: 3, brazier: 4, mg: 4, tower: 3, flak: 3,
  hive: 2, nest: 3, tap: 3, lasher: 2, stalk: 2, cocoon: 3,
  camp: 2, pit: 3, yard: 3, redoubt: 2, skyhook: 2,
  beacon: 2, chamber: 3, spire: 3, cradle: 3, renewal: 3, rift: 3, ward: 2, corona: 2,
  icehall: 2, lodge: 3, sledyard: 3, icesling: 2, spearmast: 2,
};

export const variantsOf = (kind: BuildingKind): number => VARIANTS[kind] ?? 1;

/** A fixed hash of a cell into 0 … n − 1 (the camo net's shape is the same number, `camo-net.ts`). */
export const variantOf = cellHash;

/** `base` for variant 0, else `base_v<v>`; a `_dmg` ending stays last. */
export function variantName(base: string, v: number): string {
  if (v <= 0) return base;
  return base.endsWith('_dmg') ? `${base.slice(0, -4)}_v${v}_dmg` : `${base}_v${v}`;
}

/** The plain name of a variant's frame (what to draw when the sheet has no such variant). */
export const plainName = (name: string): string => name.replace(/_v\d+/, '');
