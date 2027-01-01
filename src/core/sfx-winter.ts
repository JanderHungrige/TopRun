import { hiss, thump, tone, type Layer } from './sfx-layers';

// The winter's own sounds (doc 272): the ice that groans far off, cracks underfoot and gives way, something heavy going
// down, a raven, and the crackle of a stove.

export type WinterSfx = 'iceGroan' | 'iceCrack' | 'iceBreak' | 'splashHeavy' | 'raven' | 'stove';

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
};

export const WINTER_SPAM: Partial<Record<WinterSfx, number>> = { iceCrack: 0.18 };
export const WINTER_GAP: Partial<Record<WinterSfx, number>> = { iceBreak: 0.3, splashHeavy: 0.5, stove: 0.8 };
