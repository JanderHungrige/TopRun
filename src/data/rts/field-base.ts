import type { LineKey } from '../../i18n/lines-en';

// The Ground Command's field bases (docs 220, 227): Camp Promise in the desert, Camp Patience in the jungle, each with a
// layout of its own (owner, 2026-12-30). An area is a hotspot on the picture's own object, in logical px on the
// 1280 × 720 screen; the camps carry no labels (owner, 2026-12-29). Listed left to right, the order ←/→ walks.

export type FieldAreaId = 'ribbons' | 'map' | 'reels';

export interface FieldArea {
  id: FieldAreaId;
  hot: { x: number; y: number; w: number; h: number };
}

export type CampId = 'promise' | 'patience';

export interface FieldCamp {
  id: CampId;
  /** The plates' names in src/assets/rts/field/: `<prefix><light>.png`. */
  prefix: '' | 'jungle-';
  areas: readonly FieldArea[];
  /** Brennan's first greeting there and his hellos. */
  first: LineKey;
  hello: LineKey;
  /** What hangs in the air, and what rises from `wisps`: the village's chimney smoke or the jungle's steam. */
  weather: 'dust' | 'rain';
  wisp: 'smoke' | 'steam';
  wisps: readonly { x: number; y: number }[];
  /** The hanging lamp over the map table, and the red light that blinks on the ship's roof or the radar mast. */
  lamp: { x: number; y: number };
  beacon: { x: number; y: number };
  /** The lit opening at night: its rectangle, and whether the light fades out to its edges (a lantern deep in a dark
   * tent) or fills it (the ship's lit doorway). */
  doorGlow: { x: number; y: number; w: number; h: number; soft: boolean };
}

export const FIELD_CAMPS: Readonly<Record<CampId, FieldCamp>> = {
  promise: {
    id: 'promise', prefix: '', first: 'cmd.base.first', hello: 'cmd.base.hello', weather: 'dust', wisp: 'smoke',
    areas: [
      // The pointing-soldier billboard on its wooden tower at the canyon's edge.
      { id: 'reels', hot: { x: 540, y: 140, w: 208, h: 340 } },
      // The map table under the sun sail.
      { id: 'map', hot: { x: 752, y: 476, w: 508, h: 190 } },
      // The wooden board on the rock wall behind the table, rows of little ribbons on it.
      { id: 'ribbons', hot: { x: 1108, y: 324, w: 172, h: 146 } },
    ],
    wisps: [{ x: 784, y: 364 }, { x: 852, y: 366 }],
    lamp: { x: 1042, y: 372 }, beacon: { x: 226, y: 266 }, doorGlow: { x: 320, y: 320, w: 48, h: 92, soft: false },
  },
  patience: {
    id: 'patience', prefix: 'jungle-', first: 'cmd.base.jfirst', hello: 'cmd.base.jhello', weather: 'rain', wisp: 'steam',
    wisps: [{ x: 470, y: 236 }, { x: 590, y: 226 }, { x: 700, y: 240 }, { x: 790, y: 222 }],
    areas: [
      // The wooden notice board beside the tent.
      { id: 'ribbons', hot: { x: 326, y: 334, w: 88, h: 120 } },
      // The map table under the lamp in the middle.
      { id: 'map', hot: { x: 394, y: 496, w: 418, h: 200 } },
      // The billboard on the right.
      { id: 'reels', hot: { x: 930, y: 12, w: 330, h: 278 } },
    ],
    lamp: { x: 616, y: 466 }, beacon: { x: 836, y: 168 }, doorGlow: { x: 190, y: 300, w: 140, h: 230, soft: true },
  },
};
