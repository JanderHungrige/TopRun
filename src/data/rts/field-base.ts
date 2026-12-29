import type { LineKey } from '../../i18n/lines-en';

// The Ground Command's field bases (docs 220, 227): Camp Promise in the desert, Camp Patience in the jungle — one picture
// made from the other, so the areas (each a hotspot on the picture's own object, logical px on the 1280 × 720 screen)
// are shared; the camps carry no labels (owner, 2026-12-29). Left to right, the order ←/→ walks.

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

export type CampId = 'promise' | 'patience';

export interface FieldCamp {
  id: CampId;
  /** The plates' names in src/assets/rts/field/: `<prefix><light>.png`. */
  prefix: '' | 'jungle-';
  /** Brennan's first greeting there and his hellos. */
  first: LineKey;
  hello: LineKey;
  /** What hangs in the air, and what rises from `wisps`: the village's chimney smoke or the jungle's steam. */
  weather: 'dust' | 'rain';
  wisp: 'smoke' | 'steam';
  wisps: readonly { x: number; y: number }[];
  /** The tent's lit opening at night: its rectangle, and whether the light fades out to its edges (a lantern deep in
   * a dark tent) or fills it (the desert tent's lit doorway). */
  tentGlow: { x: number; y: number; w: number; h: number; soft: boolean };
}

export const FIELD_CAMPS: Readonly<Record<CampId, FieldCamp>> = {
  promise: {
    id: 'promise', prefix: '', first: 'cmd.base.first', hello: 'cmd.base.hello', weather: 'dust', wisp: 'smoke',
    wisps: [{ x: 560, y: 214 }, { x: 648, y: 230 }, { x: 716, y: 206 }], tentGlow: { x: 190, y: 380, w: 120, h: 110, soft: false },
  },
  patience: {
    id: 'patience', prefix: 'jungle-', first: 'cmd.base.jfirst', hello: 'cmd.base.jhello', weather: 'rain', wisp: 'steam',
    wisps: [{ x: 470, y: 236 }, { x: 590, y: 226 }, { x: 700, y: 240 }, { x: 790, y: 222 }],
    tentGlow: { x: 190, y: 300, w: 140, h: 230, soft: true },
  },
};

/** Ambient spots shared by the camps (logical px): the map lamp and the radar's top light. */
export const FIELD_AMBIENT = Object.freeze({
  lamp: { x: 616, y: 466 },
  radar: { x: 836, y: 168 },
});
