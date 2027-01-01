import { hiss, thump, tone, type Layer } from './sfx-layers';

// The winter's own sounds (doc 272): the ice that groans far off, cracks underfoot and gives way, something heavy going
// down, a raven, the crackle of a stove, and the Ice Hewers' horn and blocks.

export type WinterSfx = 'iceGroan' | 'iceCrack' | 'iceBreak' | 'splashHeavy' | 'raven' | 'stove' | 'horn' | 'iceBurst' | 'sizzle';

export const WINTER_SFX: Record<WinterSfx, Layer[]> = {
  // a long falling tone under the lake, answered a little higher
  iceGroan: [
    tone('sine', 210, 62, 1.1, 0.12, { a: 0.05, h: 0.15 }), tone('triangle', 320, 88, 0.7, 0.05, { at: 0.5, a: 0.03, h: 0.05 }),
    hiss('bandpass', 420, 160, 1, 0.05, { q: 6, a: 0.1 }),
  ],
  iceCrack: [hiss('highpass', 5200, 1800, 0.05, 0.5, { a: 0.001 }), tone('sine', 1500, 240, 0.16, 0.16, { a: 0.001 }), tone('sine', 900, 150, 0.22, 0.09, { at: 0.05, a: 0.001 })],
  iceBreak: [
    hiss('highpass', 4200, 1200, 0.09, 0.6, { a: 0.001 }), tone('sine', 1100, 130, 0.24, 0.16, { a: 0.001 }), thump(110, 38, 0.1, 0.4, 0.4, { at: 0.06 }),
    hiss('lowpass', 1600, 240, 0.6, 0.35, { at: 0.14, a: 0.04 }),
  ],
  splashHeavy: [
    thump(88, 30, 0.1, 0.7, 0.6), hiss('lowpass', 2100, 180, 1, 0.5, { at: 0.06, a: 0.05 }),
    ...[0.7, 0.92, 1.2].map((at) => tone('sine', 240, 420, 0.08, 0.07, { at, a: 0.01 })),
  ],
  raven: [0, 0.34].flatMap((at) => [tone('sawtooth', 430, 340, 0.16, 0.05, { at, a: 0.02, h: 0.04 }), hiss('bandpass', 1100, 850, 0.18, 0.14, { q: 2.5, at, a: 0.02 })]),
  stove: [0, 0.13, 0.19, 0.42, 0.66].map((at, i) => hiss('bandpass', 2600 - i * 260, 900, 0.03, 0.2, { q: 1.4, at, a: 0.001 })),
  // the Ice Hewers' (doc 276): a deep horn that slides up and is held, a block bursting, snow on a fire
  horn: [
    tone('sawtooth', 62, 88, 2.1, 0.13, { a: 0.18, h: 1 }), tone('triangle', 93, 132, 2, 0.12, { at: 0.08, a: 0.22, h: 0.9 }),
    tone('sine', 46, 66, 2.2, 0.2, { a: 0.2, h: 1 }), hiss('bandpass', 300, 420, 1.9, 0.05, { q: 4, a: 0.3 }),
  ],
  iceBurst: [hiss('highpass', 4600, 1500, 0.1, 0.42, { a: 0.001 }), tone('sine', 1250, 300, 0.14, 0.1, { a: 0.001 }), thump(140, 52, 0.07, 0.25, 0.28)],
  sizzle: [hiss('highpass', 3200, 5200, 0.5, 0.26, { a: 0.01 }), hiss('bandpass', 900, 400, 0.35, 0.16, { q: 1.2, a: 0.02 })],
};

export const WINTER_SPAM: Partial<Record<WinterSfx, number>> = { iceCrack: 0.18, iceBurst: 0.12, sizzle: 0.3 };
export const WINTER_GAP: Partial<Record<WinterSfx, number>> = { iceBreak: 0.3, splashHeavy: 0.5, stove: 0.8 };
