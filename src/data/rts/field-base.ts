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
export type WispKind = 'smoke' | 'pot' | 'steam';

export interface FieldCamp {
  id: CampId;
  /** The plates' names in src/assets/rts/field/: `<prefix><light>.png`. */
  prefix: '' | 'jungle-';
  areas: readonly FieldArea[];
  /** Brennan's first greeting there and his hellos. */
  first: LineKey;
  hello: LineKey;
  /** What hangs in the air, and what rises: chimney smoke, the soup pot's steam, the jungle wall's steam. */
  weather: 'dust' | 'rain';
  wisps: readonly { x: number; y: number; kind: WispKind }[];
  /** The hanging lamp over the map table, and the red light that blinks on the watchtower or the radar mast. */
  lamp: { x: number; y: number };
  beacon: { x: number; y: number };
  /** The tents a lantern lights from inside at night: their openings, the light fading out to the edges. */
  tentGlows: readonly { x: number; y: number; w: number; h: number }[];
}

export const FIELD_CAMPS: Readonly<Record<CampId, FieldCamp>> = {
  promise: {
    id: 'promise', prefix: '', first: 'cmd.base.first', hello: 'cmd.base.hello', weather: 'dust',
    areas: [
      // The board with rows of little ribbons on the first tent, by the field kitchen.
      { id: 'ribbons', hot: { x: 28, y: 404, w: 92, h: 128 } },
      // The big map table under the lamp.
      { id: 'map', hot: { x: 828, y: 484, w: 432, h: 184 } },
      // The pointing-soldier billboard over it.
      { id: 'reels', hot: { x: 932, y: 12, w: 318, h: 304 } },
    ],
    wisps: [{ x: 640, y: 320, kind: 'smoke' }, { x: 676, y: 328, kind: 'smoke' }, { x: 148, y: 504, kind: 'pot' }],
    lamp: { x: 1036, y: 424 }, beacon: { x: 456, y: 214 },
    tentGlows: [{ x: 848, y: 396, w: 88, h: 108 }, { x: 288, y: 428, w: 44, h: 128 }, { x: 424, y: 412, w: 28, h: 60 }, { x: 470, y: 406, w: 24, h: 60 }],
  },
  patience: {
    id: 'patience', prefix: 'jungle-', first: 'cmd.base.jfirst', hello: 'cmd.base.jhello', weather: 'rain',
    areas: [
      // The wooden notice board beside the tent.
      { id: 'ribbons', hot: { x: 326, y: 334, w: 88, h: 120 } },
      // The map table under the lamp in the middle.
      { id: 'map', hot: { x: 394, y: 496, w: 418, h: 200 } },
      // The billboard on the right.
      { id: 'reels', hot: { x: 930, y: 12, w: 330, h: 278 } },
    ],
    wisps: [{ x: 470, y: 236, kind: 'steam' }, { x: 590, y: 226, kind: 'steam' }, { x: 700, y: 240, kind: 'steam' }, { x: 790, y: 222, kind: 'steam' }],
    lamp: { x: 616, y: 466 }, beacon: { x: 836, y: 168 }, tentGlows: [{ x: 190, y: 300, w: 140, h: 230 }],
  },
};
