import type { LineKey } from '../../i18n/lines-en';

// The Ground Command's field bases (docs 220, 227, 265, 272): Camp Promise in the desert, Camp Patience in the jungle, Camp
// Confidence in the steppe, Camp Comfort in the snow, each with a layout of its own (owner, 2026-12-30). An area is a hotspot on the picture's own
// object, in logical px on the 1280 × 720 screen; the camps carry no labels (owner, 2026-12-29). Listed left to right,
// the order ←/→ walks.

export type FieldAreaId = 'ribbons' | 'map' | 'reels';

export interface FieldArea {
  id: FieldAreaId;
  hot: { x: number; y: number; w: number; h: number };
}

export type CampId = 'promise' | 'patience' | 'confidence' | 'comfort';
export type WispKind = 'smoke' | 'pot' | 'steam';

export interface FieldCamp {
  id: CampId;
  /** The plates' names in src/assets/rts/field/: `<prefix><light>.png`. */
  prefix: '' | 'jungle-' | 'steppe-' | 'winter-';
  areas: readonly FieldArea[];
  /** Brennan's first greeting there and his hellos. */
  first: LineKey;
  hello: LineKey;
  /** What hangs in the air, and what rises: chimney smoke, the soup pot's steam, the jungle wall's steam. */
  weather: 'dust' | 'rain' | 'chaff' | 'snow';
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
      // The board with rows of little ribbons on the command tent's front.
      { id: 'ribbons', hot: { x: 26, y: 370, w: 138, h: 126 } },
      // The cinema screen between its posts, behind the armoured car: the Frontier Reel.
      { id: 'reels', hot: { x: 632, y: 284, w: 292, h: 136 } },
      // The map table under the awning.
      { id: 'map', hot: { x: 846, y: 482, w: 414, h: 186 } },
    ],
    wisps: [{ x: 590, y: 328, kind: 'smoke' }, { x: 1004, y: 372, kind: 'smoke' }],
    lamp: { x: 1040, y: 440 }, glow: 0.4, beacon: { x: 460, y: 62 }, screen: { x: 650, y: 302, w: 254, h: 106 },
    tentGlows: [{ x: 176, y: 324, w: 98, h: 180 }, { x: 912, y: 392, w: 156, h: 60 }],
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
      // The map table before the command truck, in its headlights.
      { id: 'map', hot: { x: 252, y: 420, w: 260, h: 166 } },
      // The cinema screen between its two posts, before the tents.
      { id: 'reels', hot: { x: 484, y: 196, w: 284, h: 184 } },
      // The big ribbon board before the tank's shed.
      { id: 'ribbons', hot: { x: 772, y: 384, w: 340, h: 280 } },
    ],
    wisps: [{ x: 84, y: 292, kind: 'smoke' }, { x: 446, y: 296, kind: 'smoke' }],
    lamp: { x: 380, y: 384 }, glow: 0.4, beacon: { x: 836, y: 130 }, screen: { x: 504, y: 236, w: 240, h: 124 },
    tentGlows: [{ x: 6, y: 304, w: 108, h: 76 }, { x: 396, y: 306, w: 92, h: 74 }, { x: 756, y: 296, w: 104, h: 52 }],
  },
  comfort: {
    id: 'comfort', prefix: 'winter-', first: 'cmd.base.wfirst', hello: 'cmd.base.whello', weather: 'snow',
    areas: [
      // The cinema screen hung with icicles, behind the heating machine.
      { id: 'reels', hot: { x: 592, y: 200, w: 286, h: 168 } },
      // The map table in the foreground, under its lamp.
      { id: 'map', hot: { x: 822, y: 474, w: 436, h: 200 } },
      // The ribbon board on its post, snow on its little roof.
      { id: 'ribbons', hot: { x: 1140, y: 326, w: 138, h: 140 } },
    ],
    wisps: [{ x: 510, y: 386, kind: 'steam' }],
    lamp: { x: 1054, y: 512 }, glow: 0.4, beacon: { x: 944, y: 94 }, screen: { x: 614, y: 220, w: 240, h: 138 },
    // Two small tents, and the heating machine's grille.
    tentGlows: [{ x: 578, y: 390, w: 36, h: 52 }, { x: 670, y: 388, w: 52, h: 58 }, { x: 550, y: 484, w: 72, h: 62 }],
  },
};
