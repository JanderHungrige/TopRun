import type { Section, Song } from './music-patterns';

// The winter's two songs (docs 233, 272). The calm one: a low breath in and out, small glass bells far apart, and the patrol
// tune's first four notes, which now only go down. The fight: a slow frame drum that never hurries, because nobody can.
// Notation: music-patterns.ts.

const rep = (n: number, ...bars: string[]): string[] => Array.from({ length: n }, () => bars).flat();
const whole = (c: string): string => c + '-'.repeat(15);
const held = (n: number): string[] => rep(n, whole('r'), '-'.repeat(16));

// ── winter, calm: "Last Lamp", D minor, 56 BPM ──────────────────────────────────────────────
const LAMP_BREATH: Section = {
  chords: ['D5', 'D5', 'Bb', 'Am', 'D5', 'Dm', 'Gm', 'Asus'],
  mix: { drone: 0.62, arp: 0.34, bass: 0.34, fx: 0.3 },
  drone: held(4),
  arp: ['3...............', '........4.......', '', '2.......3.......', '4...............', '', '......2.........', ''],
  bass: rep(4, whole('r'), ''),
  fx: ['g...............', ...rep(7, '')],
};
const LAMP_TUNE: Section = {
  ...LAMP_BREATH,
  mix: { drone: 0.62, arp: 0.28, lead: 0.4, bass: 0.34 },
  lead: [
    'A4 - - - F4 - - -', 'E4 - D4 - - - - .', '. . . . . . . .', 'A4 - - - G4 - F4 -',
    'D4 - - - - - - .', '. . . . . . . .', 'Bb4 - - - A4 - G4 -', '~A4 - - - - - . .',
  ],
  fx: rep(8, ''),
};
/** Somebody stokes the fire: a drum like a slow heart, and for two bars it is a major chord. */
const LAMP_STOVE: Section = {
  chords: ['Dm', 'Dm', 'F', 'C', 'Bb', 'F', 'Gm', 'Asus'],
  mix: { drone: 0.55, k: 0.34, arp: 0.34, bass: 0.42, brass: 0.16 },
  drone: held(4),
  k: rep(8, 'x..x............'),
  arp: ['0...2...3...2...', '', '0...2...4...3...', '', '0...2...3...2...', '', '3...2...1.......', ''],
  bass: rep(8, whole('r')),
  brass: [...rep(2, ''), whole('x'), whole('x'), ...rep(4, '')],
};
export const WINTER_FIELD: Song = {
  bpm: 56, loop: true, loopFrom: 0, bright: 0.55, sections: [LAMP_BREATH, LAMP_TUNE, LAMP_BREATH, LAMP_STOVE, LAMP_TUNE],
};

// ── winter, fight: "Forty Seconds", D minor, 104 BPM ────────────────────────────────────────
const HEART = 'x.....x.x.......';
const MARCH_ON: Section = {
  chords: ['D5', 'D5', 'Bb5', 'C5', 'D5', 'D5', 'G5', 'A5'],
  mix: { k: 0.82, t: 0.7, bass: 0.7, gtr: 0.42, drone: 0.42 },
  k: rep(8, HEART),
  t: ['4.......4.......', '4.......4...3.4.'],
  bass: rep(8, 'r.....r.r.......'),
  gtr: ['', '', 'x---------------', 'x---------------', '', '', 'x---------------', 'x-------X-------'],
  drone: held(4),
};
const OUT_OF_BREATH: Section = {
  ...MARCH_ON,
  mix: { k: 0.82, t: 0.7, bass: 0.7, gtr: 0.46, s: 0.5, h: 0.26, lead: 0.48, drone: 0.36 },
  s: rep(8, '........X.......'),
  h: rep(8, 'x...x...x...x...'),
  lead: [
    'D5 - - - F5 - E5 -', 'D5 - - - A4 - - .', 'F5 - - - G5 - F5 -', '~E5 - - - - - - .',
    'D5 - - - F5 - A5 -', 'G5 - F5 - D5 - - .', 'Bb5 - - - A5 - G5 -', '~A5 - - - - - . .',
  ],
};
/** Out of warmth: everything but the heart falls away and the bells come back. */
const COLD_FEET: Section = {
  chords: ['Dm', 'Dm', 'Bb', 'Bb', 'Gm', 'Gm', 'Asus', 'A'],
  mix: { k: 0.6, drone: 0.6, arp: 0.34, bass: 0.5, s: 0.5 },
  k: rep(8, 'x..x............'),
  drone: held(4),
  arp: ['4.......3.......', '', '3.......2.......', '', '2.......1.......', '', '4...3...2...1...', ''],
  bass: rep(8, whole('r')),
  s: [...rep(7, ''), '........x.x.xxXX'],
};
export const WINTER_FIGHT: Song = {
  bpm: 104, loop: true, loopFrom: 0, bright: 0.6, sections: [MARCH_ON, OUT_OF_BREATH, COLD_FEET, OUT_OF_BREATH],
};
