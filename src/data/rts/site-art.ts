import type { BuildingKind } from './match-kinds';

// The building sites' pictures and measures (doc 249), the same as in tools/blender/rts/assets/site.py: keep them the same.

export const SITE_SHEET = 'army/site';
export const CRANE_SHEET = 'army/site_crane';
/** Cells: the height of one tier of scaffold. */
export const TIER = 0.46;
/** Cells: how high the crane's arm turns, and its reach to the trolley. */
export const MAST = 2.3;
export const REACH = 1.75 * 0.92;
/** The arm's frames: 0° points north, then clockwise by ARM_STEP degrees. */
export const ARM_STEP = 3;
export const ARMS = 25;

/** Tiers of scaffold round each building that gets one, with the slab under it; what is missing rises out of dug earth. */
export const TIERS: Readonly<Partial<Record<BuildingKind, number>>> = {
  hq: 3, barracks: 1, depot: 2, airfield: 2, generator: 1, quarters: 1, pump: 1, armoury: 1, lab: 1, tower: 2,
  camp: 3, pit: 1, yard: 2, redoubt: 1, skyhook: 2,
};
/** The sites big enough for a crane; the Warpacks build theirs by hand. */
export const CRANED: readonly BuildingKind[] = ['hq', 'barracks', 'depot', 'airfield'];
