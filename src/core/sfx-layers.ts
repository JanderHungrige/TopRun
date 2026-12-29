import type { Wave } from './audio-nodes';

// The building blocks of a synthesised effect (doc 01 Audio): oscillator and filtered-noise layers, a bass punch, an
// arpeggio. The recipes (sfx-recipes.ts, sfx-field.ts) are lists of them.

export interface Timing { at?: number; a?: number; h?: number; q?: number /* filter Q, noise only */; sw?: number }
/**
 * Attack `a`, hold `h`, exponential decay `d`, starting `at` s after trigger; `f` sweeps f[0]→f[1] Hz over
 * `sw` s (default: the whole layer), then stays at f[1].
 */
export interface Env extends Timing { f: [number, number]; d: number; v: number }
export interface Tone extends Env { w: Wave }
export interface Hiss extends Env { n: BiquadFilterType }
export type Layer = Tone | Hiss;

/** Oscillator layer: wave, Hz from → to, decay s, volume, optional timing. */
export const tone = (w: Wave, f0: number, f1: number, d: number, v: number, x: Timing = {}): Tone =>
  ({ w, f: [f0, f1], d, v, ...x });
/** Filtered-noise layer: filter type, cutoff Hz from → to, decay s, volume, optional timing / Q. */
export const hiss = (n: BiquadFilterType, f0: number, f1: number, d: number, v: number, x: Timing = {}): Hiss =>
  ({ n, f: [f0, f1], d, v, ...x });
/** Bass punch (doc 01 Audio): a sine whose pitch drops f0 → f1 within `sw` s, then decays over `d`. */
export const thump = (f0: number, f1: number, sw: number, d: number, v: number, x: Timing = {}): Tone =>
  tone('sine', f0, f1, d, v, { ...x, sw });
export const arp = (w: Wave, notes: number[], step: number, v: number, d = 0.07): Tone[] =>
  notes.map((f, i) => tone(w, f, f, i === notes.length - 1 ? d * 2.5 : d, v, { at: i * step }));
