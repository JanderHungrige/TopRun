import { arp, hiss, thump, tone, type Layer } from './sfx-layers';

// The Ground Command's battlefield (doc 233): its guns, short and dry so a line of them stays a texture; what happens
// at home (work finished, a unit ready, the base alarm, a promotion, an attack beaten off, a building coming down); and
// the air of its worlds — wind over sand, insects, a far bird, rain dripping from leaves.

export type FieldSfx =
  | 'rifle' | 'mgBurst' | 'tankGun' | 'flakGun' | 'slugs' | 'claw' | 'spit' | 'collapse' | 'built' | 'ready' | 'baseAlarm'
  | 'promoted' | 'repelled' | 'record' | 'wind' | 'insects' | 'bird' | 'drip' | 'farGuns';

const shots = (n: number, step: number, v: number): Layer[] =>
  Array.from({ length: n }, (_, i) => hiss('bandpass', 1900, 700, 0.045, v * (1 - i * 0.08), { q: 0.8, at: i * step, a: 0.001 }));

export const FIELD_SFX: Record<FieldSfx, Layer[]> = {
  rifle: [...shots(3, 0.055, 0.3), hiss('highpass', 4200, 2600, 0.03, 0.12), hiss('lowpass', 700, 200, 0.12, 0.12)],
  mgBurst: [...shots(5, 0.042, 0.3), thump(150, 70, 0.03, 0.08, 0.16)],
  tankGun: [
    thump(125, 42, 0.05, 0.34, 0.6), hiss('lowpass', 2600, 220, 0.3, 0.5, { a: 0.002 }), hiss('bandpass', 1500, 500, 0.12, 0.22, { q: 0.9 }),
    tone('triangle', 260, 90, 0.12, 0.12),
  ],
  flakGun: [thump(180, 66, 0.03, 0.1, 0.26), ...shots(2, 0.08, 0.32), hiss('bandpass', 900, 400, 0.18, 0.16, { q: 1, at: 0.14 })],
  slugs: [hiss('bandpass', 1300, 420, 0.07, 0.3, { q: 1.2, a: 0.001 }), tone('square', 210, 95, 0.05, 0.08), hiss('bandpass', 1200, 420, 0.06, 0.2, { q: 1.2, at: 0.07 })],
  claw: [hiss('highpass', 2600, 1400, 0.05, 0.16, { a: 0.002 }), hiss('bandpass', 800, 380, 0.06, 0.18, { q: 1.5, at: 0.015 })],
  spit: [hiss('bandpass', 700, 2100, 0.11, 0.2, { q: 2.5, a: 0.01 }), tone('sine', 420, 160, 0.1, 0.08, { a: 0.004 })],
  // a groan of metal, the fall, rubble settling
  collapse: [
    tone('sawtooth', 150, 58, 0.4, 0.09, { a: 0.03, h: 0.1 }), thump(120, 36, 0.12, 0.8, 0.7, { at: 0.16 }),
    hiss('lowpass', 2400, 140, 0.9, 0.7, { at: 0.16, a: 0.01, h: 0.05 }), hiss('bandpass', 1300, 500, 0.6, 0.18, { q: 0.8, at: 0.6, a: 0.05 }),
  ],
  built: [tone('triangle', 523, 523, 0.09, 0.14), tone('triangle', 784, 784, 0.24, 0.15, { at: 0.09 }), hiss('bandpass', 3200, 2400, 0.04, 0.12, { q: 3 })],
  ready: [hiss('bandpass', 2600, 1900, 0.016, 0.14, { q: 0.9, h: 0.05 }), tone('square', 659, 659, 0.05, 0.05, { at: 0.07 })],
  baseAlarm: [0, 0.34, 0.68].flatMap((at) => [
    tone('sawtooth', 420, 620, 0.06, 0.09, { at, a: 0.02, h: 0.2 }), tone('square', 212, 312, 0.06, 0.05, { at, a: 0.02, h: 0.2 }),
  ]),
  promoted: arp('triangle', [523, 659, 784, 1047], 0.075, 0.17, 0.1),
  repelled: [...arp('sawtooth', [392, 523, 659], 0.12, 0.07, 0.14), ...arp('triangle', [784, 1047, 1319], 0.12, 0.12, 0.16), hiss('highpass', 6000, 6000, 0.4, 0.07, { at: 0.24 })],
  record: arp('triangle', [523, 659, 784, 1047, 1319, 1568], 0.08, 0.15, 0.12),
  wind: [hiss('bandpass', 320, 620, 1.6, 0.2, { q: 1.2, a: 1.4, h: 0.8, sw: 2.2 }), hiss('bandpass', 900, 500, 1.4, 0.05, { q: 3, a: 1.2, h: 0.6 })],
  insects: [0, 0.16, 0.32, 0.55, 0.71].flatMap((at) => [hiss('bandpass', 5200, 5000, 0.05, 0.05, { q: 14, at, a: 0.02, h: 0.05 })]),
  bird: [tone('sine', 1500, 2100, 0.12, 0.05, { a: 0.02, h: 0.05 }), tone('sine', 2100, 1250, 0.3, 0.05, { at: 0.24, a: 0.02, h: 0.04 })],
  drip: [tone('sine', 900, 1500, 0.05, 0.07, { a: 0.002 }), tone('sine', 760, 1300, 0.05, 0.045, { at: 0.21, a: 0.002 }), hiss('bandpass', 2400, 1800, 0.5, 0.025, { q: 0.7, a: 0.2 })],
  farGuns: [thump(80, 40, 0.1, 0.5, 0.2), hiss('lowpass', 400, 110, 0.7, 0.2, { a: 0.02 }), hiss('lowpass', 320, 100, 0.6, 0.14, { at: 0.35, a: 0.03 })],
};

/** The rapid ones: rate-limited, pitch-jittered and dropped at the voice cap, like the shooter's guns. */
export const FIELD_SPAM: Partial<Record<FieldSfx, number>> = {
  rifle: 0.11, mgBurst: 0.13, tankGun: 0.09, flakGun: 0.12, slugs: 0.11, claw: 0.12, spit: 0.12,
};
export const FIELD_GAP: Partial<Record<FieldSfx, number>> = {
  collapse: 0.25, built: 0.4, ready: 0.5, baseAlarm: 4, promoted: 0.6, repelled: 3, farGuns: 1.2,
};
export const FIELD_HEAVY: readonly FieldSfx[] = ['tankGun', 'flakGun', 'collapse'];
