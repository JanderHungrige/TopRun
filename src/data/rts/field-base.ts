// Camp Promise (doc 220): the Ground Command's field base picture's areas — each a hotspot on the picture's own object
// (logical px on the 1280 × 720 screen); the camp carries no labels (owner, 2026-12-29). Left to right, the order ←/→
// walks.

export type FieldAreaId = 'ribbons' | 'map' | 'reels';

export interface FieldArea {
  id: FieldAreaId;
  hot: { x: number; y: number; w: number; h: number };
}

export const FIELD_AREAS: readonly FieldArea[] = Object.freeze([
  // The wooden notice board beside the tent, rows of little ribbons on it.
  { id: 'ribbons', hot: { x: 326, y: 334, w: 88, h: 120 } },
  // The map table under the lamp in the middle.
  { id: 'map', hot: { x: 394, y: 496, w: 418, h: 200 } },
  // The pointing-soldier billboard on the right.
  { id: 'reels', hot: { x: 930, y: 12, w: 330, h: 278 } },
]);

export const FIELD_AREA_IDS: readonly FieldAreaId[] = Object.freeze(FIELD_AREAS.map((a) => a.id));

/** Ambient spots on the picture (logical px): the village's chimneys, the map lamp, the radar's top light. */
export const FIELD_AMBIENT = Object.freeze({
  chimneys: [{ x: 560, y: 214 }, { x: 648, y: 230 }, { x: 716, y: 206 }] as const,
  lamp: { x: 616, y: 466 },
  radar: { x: 836, y: 168 },
  tent: { x: 250, y: 420 },
});
