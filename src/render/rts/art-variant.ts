import type { BuildingKind } from '../../data/rts/match-kinds';

// Which of a piece's look variants a cell shows (docs 180–183), pure: a fixed hash of the cell, so a piece never
// flickers and needs no save, and pieces beside each other mostly differ. A frame a sheet lacks falls back to the
// plain one, so a sheet without variants still draws.

/** How many look variants a kind's sheet has (one when it is not listed). */
export const VARIANTS: Readonly<Partial<Record<BuildingKind, number>>> = { sandbags: 4, trench: 3, bunker: 4, net: 4 };

export const variantsOf = (kind: BuildingKind): number => VARIANTS[kind] ?? 1;

/** A fixed hash of a cell into 0 … n − 1. */
export function variantOf(cx: number, cy: number, n: number): number {
  if (n <= 1) return 0;
  let h = Math.imul(cx | 0, 73856093) ^ Math.imul(cy | 0, 19349663);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) % n;
}

/** `base` for variant 0, else `base_v<v>`; a `_dmg` ending stays last. */
export function variantName(base: string, v: number): string {
  if (v <= 0) return base;
  return base.endsWith('_dmg') ? `${base.slice(0, -4)}_v${v}_dmg` : `${base}_v${v}`;
}

/** The plain name of a variant's frame (what to draw when the sheet has no such variant). */
export const plainName = (name: string): string => name.replace(/_v\d+/, '');
