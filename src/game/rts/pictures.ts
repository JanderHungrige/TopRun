// How large the match keeps its pictures (doc 235), pure: full, or reduced to half their width and height for a device
// short of memory; and whether the campaign map should offer that after a match that broke off.

export const PICTURES = ['full', 'reduced'] as const;
export type Pictures = (typeof PICTURES)[number];

export const isPictures = (v: unknown): v is Pictures => PICTURES.some((p) => p === v);

/** The share of its rendered width and height a picture keeps; a shadow is soft and keeps less. */
export const PICTURE_SCALE: Readonly<Record<Pictures, { image: number; shadow: number }>> = {
  full: { image: 1, shadow: 0.5 },
  reduced: { image: 0.5, shadow: 0.25 },
};

export interface SheetSize {
  width: number;
  height: number;
  mask?: string;
  shadow?: string;
}

/** Bytes a sheet takes unpacked: its picture, its camo mask and its shadows, 4 a pixel. */
export function sheetMemory(m: SheetSize, p: Pictures): number {
  const { image, shadow } = PICTURE_SCALE[p];
  const px = m.width * m.height * 4;
  return px * image * image * (m.mask === undefined ? 1 : 2) + (m.shadow === undefined ? 0 : px * shadow * shadow);
}

/** A match still marked as running when the campaign map opens died with its page: offer reduced pictures. */
export const offersReduced = (s: { pictures: Pictures; matchOpen: boolean }): boolean => s.matchOpen && s.pictures === 'full';
