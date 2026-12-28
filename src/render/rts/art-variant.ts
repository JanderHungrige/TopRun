import type { BuildingKind } from '../../data/rts/match-kinds';
import { cellHash } from '../../game/rts/cell-hash';

// Which of a piece's look variants a cell shows (docs 180–183), pure: a fixed hash of the cell, so a piece never
// flickers and needs no save, and pieces beside each other mostly differ. A frame a sheet lacks falls back to the
// plain one, so a sheet without variants still draws.

/** How many look variants a kind's sheet has (one when it is not listed). */
export const VARIANTS: Readonly<Partial<Record<BuildingKind, number>>> = { sandbags: 4, trench: 3, bunker: 4, net: 4 };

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
