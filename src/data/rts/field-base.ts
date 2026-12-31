import type { LineKey } from '../../i18n/lines-en';

// The Ground Command's field bases (docs 220, 227, 265): Camp Promise in the desert, Camp Patience in the jungle, Camp
// Confidence in the steppe, each with a layout of its own (owner, 2026-12-30). An area is a hotspot on the picture's own
// object, in logical px on the 1280 × 720 screen; the camps carry no labels (owner, 2026-12-29). Listed left to right,
// the order ←/→ walks.

export type FieldAreaId = 'ribbons' | 'map' | 'reels';

export interface FieldArea {
  id: FieldAreaId;
  hot: { x: number; y: number; w: number; h: number };
}

export type CampId = 'promise' | 'patience' | 'confidence';
export type WispKind = 'smoke' | 'pot' | 'steam';

export interface FieldCamp {
  id: CampId;
  /** The plates' names in src/assets/rts/field/: `<prefix><light>.png`. */
  prefix: '' | 'jungle-' | 'steppe-';
  areas: readonly FieldArea[];
  /** Brennan's first greeting there and his hellos. */
  first: LineKey;
  hello: LineKey;
  /** What hangs in the air, and what rises: chimney smoke, the soup pot's steam, the jungle wall's steam. */
  weather: 'dust' | 'rain' | 'chaff';
  wisps: readonly { x: number; y: number; kind: WispKind }[];
  /** The hanging lamp over the map table, and the red light that blinks on the watchtower or the radar mast. */
  lamp: { x: number; y: number };
  /** How strong the lamp's drawn glow is: 1, or less where the plate already carries the lamp's light. */
  glow: number;
  beacon: { x: number; y: number };
  /** The tents a lantern lights from inside at night: their openings, the light fading out to the edges. */
  tentGlows: readonly { x: number; y: number; w: number; h: number }[];
  /** The film running on the camp's cinema screen: it flickers, and lights the dust in the dark. */
  screen?: { x: number; y: number; w: number; h: number };
}

export const FIELD_CAMPS: Readonly<Record<CampId, FieldCamp>> = {
  promise: {
    id: 'promise', prefix: '', first: 'cmd.base.first', hello: 'cmd.base.hello', weather: 'dust',
    areas: [
      // The board with rows of little ribbons, under its own small roof.
      { id: 'ribbons', hot: { x: 180, y: 380, w: 224, h: 172 } },
      // The open-air cinema's screen: the Frontier Reel, watched from planks on crates.
      { id: 'reels', hot: { x: 492, y: 232, w: 264, h: 156 } },
      // The map table under the camouflage net.
      { id: 'map', hot: { x: 868, y: 544, w: 396, h: 118 } },
    ],
    wisps: [{ x: 353, y: 238, kind: 'smoke' }, { x: 277, y: 246, kind: 'smoke' }, { x: 20, y: 304, kind: 'smoke' }, { x: 82, y: 456, kind: 'pot' }],
    lamp: { x: 1052, y: 400 }, glow: 0.3, beacon: { x: 364, y: 118 }, screen: { x: 512, y: 248, w: 224, h: 128 },
    tentGlows: [{ x: 312, y: 300, w: 96, h: 64 }, { x: 460, y: 312, w: 40, h: 60 }, { x: 884, y: 304, w: 84, h: 76 }],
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
    lamp: { x: 616, y: 466 }, glow: 1, beacon: { x: 836, y: 168 }, tentGlows: [{ x: 190, y: 300, w: 140, h: 230 }],
  },
  confidence: {
    id: 'confidence', prefix: 'steppe-', first: 'cmd.base.sfirst', hello: 'cmd.base.shello', weather: 'chaff',
    areas: [
      // The map table under the net, before the tent.
      { id: 'map', hot: { x: 56, y: 536, w: 356, h: 152 } },
      // The cinema's torn and sewn sheet before the barn.
      { id: 'reels', hot: { x: 416, y: 232, w: 244, h: 208 } },
      // The ribbon board by the kitchen.
      { id: 'ribbons', hot: { x: 940, y: 376, w: 232, h: 272 } },
    ],
    wisps: [{ x: 1229, y: 300, kind: 'smoke' }, { x: 516, y: 452, kind: 'smoke' }, { x: 640, y: 236, kind: 'smoke' }],
    lamp: { x: 239, y: 378 }, glow: 0.3, beacon: { x: 1171, y: 34 }, screen: { x: 430, y: 250, w: 212, h: 122 },
    tentGlows: [{ x: 320, y: 312, w: 90, h: 92 }, { x: 890, y: 290, w: 150, h: 92 }],
  },
};
