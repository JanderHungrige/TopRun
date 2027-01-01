import type { MapId } from './match-map';

// How each side of a map ends (doc 254): a mountain range, a drop, a canyon, a river or deep forest (in
// the steppe: the settlers' windbreaks, doc 266; in the winter: snowy spruces and frozen rivers, doc 270), passing nobody.

/** Cells of land drawn beyond the map on every side. */
export const RIM = 8;

export type RimSide = 'mountain' | 'drop' | 'canyon' | 'river' | 'forest';

export interface RimSides {
  n: RimSide;
  e: RimSide;
  s: RimSide;
  w: RimSide;
}

export const RIMS: Readonly<Record<MapId, RimSides>> = {
  dunes: { n: 'mountain', e: 'canyon', s: 'drop', w: 'mountain' },
  saltpan: { n: 'mountain', e: 'canyon', s: 'river', w: 'mountain' },
  landing: { n: 'mountain', e: 'mountain', s: 'drop', w: 'canyon' },
  pass: { n: 'mountain', e: 'mountain', s: 'mountain', w: 'mountain' },
  vents: { n: 'mountain', e: 'drop', s: 'drop', w: 'mountain' },
  flats: { n: 'mountain', e: 'mountain', s: 'drop', w: 'canyon' },
  mesas: { n: 'mountain', e: 'mountain', s: 'drop', w: 'mountain' },
  canopy: { n: 'mountain', e: 'forest', s: 'forest', w: 'forest' },
  firebreak: { n: 'mountain', e: 'forest', s: 'forest', w: 'forest' },
  delta: { n: 'forest', e: 'forest', s: 'river', w: 'forest' },
  hollow: { n: 'mountain', e: 'forest', s: 'river', w: 'forest' },
  stilts: { n: 'forest', e: 'forest', s: 'river', w: 'forest' },
  heart: { n: 'mountain', e: 'forest', s: 'river', w: 'forest' },
  longgrass: { n: 'forest', e: 'canyon', s: 'river', w: 'forest' },
  cutoff: { n: 'drop', e: 'forest', s: 'forest', w: 'river' },
  granary: { n: 'forest', e: 'forest', s: 'canyon', w: 'forest' },
  deadline: { n: 'canyon', e: 'forest', s: 'river', w: 'forest' },
  cause: { n: 'forest', e: 'canyon', s: 'drop', w: 'canyon' },
  horizon: { n: 'mountain', e: 'forest', s: 'river', w: 'forest' },
  snowfall: { n: 'mountain', e: 'forest', s: 'forest', w: 'forest' },
  firelight: { n: 'mountain', e: 'drop', s: 'forest', w: 'forest' },
  boiler: { n: 'mountain', e: 'river', s: 'forest', w: 'canyon' },
  thinice: { n: 'forest', e: 'river', s: 'forest', w: 'river' },
  hatchery: { n: 'mountain', e: 'drop', s: 'canyon', w: 'mountain' },
  sunwell: { n: 'mountain', e: 'forest', s: 'drop', w: 'forest' },
  laststove: { n: 'mountain', e: 'drop', s: 'forest', w: 'forest' },
};
