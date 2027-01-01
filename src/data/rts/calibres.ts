import type { BuildingKind, UnitKind, Weapon } from './match-kinds';

// What goes off where a shell lands (doc 277): six calibres, each a burst of its own shape and a crater of its own size, and
// which weapon throws which. The burst's pictures run at BURST_FPS; a calibre's numbers are those of
// tools/blender/rts/kit/burst.py, which draws them.

export const CALIBRES = ['grenade', 'tank', 'mine', 'mortar', 'gun155', 'charge'] as const;
export type Calibre = (typeof CALIBRES)[number];

/** Pictures a second in a burst's sheet: a frame is named by the number it has at this pace. */
export const BURST_FPS = 18;

export interface CalibreLook {
  /** Cells: the crater's radius. */
  deep: number;
  /** Seconds the flash lights the ground, and how far, in cells. */
  flash: number;
  glow: number;
  /** Seconds until the last dust is gone and the clods lie still. */
  life: number;
}

export const CALIBRE: Readonly<Record<Calibre, CalibreLook>> = {
  grenade: { deep: 0.17, flash: 0.17, glow: 1.4, life: 1.4 },
  tank: { deep: 0.27, flash: 0.17, glow: 2.1, life: 1.8 },
  mine: { deep: 0.36, flash: 0.17, glow: 2.5, life: 2.2 },
  mortar: { deep: 0.42, flash: 0.17, glow: 2.7, life: 2.05 },
  gun155: { deep: 0.78, flash: 0.17, glow: 4.1, life: 2.9 },
  charge: { deep: 1.15, flash: 0.42, glow: 5.5, life: 3.3 },
};

/** A shot's calibre by how it looks, and how long it flies before it lands (the flight the shot effects draw). */
const BY_LOOK: Readonly<Partial<Record<Weapon['look'], readonly [Calibre, number]>>> = {
  rocket: ['grenade', 0.2], charge: ['grenade', 0.56], cannon: ['tank', 0], salvo: ['tank', 0.3], mortar: ['mortar', 1.07],
  hurl: ['mortar', 1.12], bomb: ['gun155', 0.45], blast: ['charge', 0],
};
/** Who throws more, or less, than their shot looks like. */
const BY_KIND: Readonly<Partial<Record<UnitKind | BuildingKind, readonly [Calibre, number]>>> = { artillery: ['gun155', 0.24], stomper: ['grenade', 0] };

/** What goes off where this weapon hits the ground, and after how long; null for one that throws up no earth. */
export function calibreOf(look: Weapon['look'], by?: UnitKind | BuildingKind): { calibre: Calibre; flight: number } | null {
  const usual = BY_LOOK[look];
  if (!usual) return null;
  const [calibre, flight] = (by && BY_KIND[by]) ?? usual;
  return { calibre, flight };
}

/** What a falling building throws up, by its size in cells; nothing for a post of a fence. */
export function collapseOf(size: number): Calibre | null {
  if (size <= 1) return null;
  return size === 2 ? 'mortar' : size === 3 ? 'gun155' : 'charge';
}
