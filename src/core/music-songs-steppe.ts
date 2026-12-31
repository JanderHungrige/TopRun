import type { Section, Song } from './music-patterns';

// The steppe's two songs (docs 233, 265). The calm one: the desert's patrol tune once more, with nobody marching to it — a
// low open fifth, plucked strings far apart, a bell somewhere across the fields, and every phrase breaks off a bar early.
// The fight: two drums that do not belong together keep the same time, because two enemies do. Notation: music-patterns.ts.

const rep = (n: number, ...bars: string[]): string[] => Array.from({ length: n }, () => bars).flat();
const whole = (c: string): string => c + '-'.repeat(15);
const held = (n: number): string[] => rep(n, whole('r'), '-'.repeat(16));

// ── steppe, calm: "Nobody's Mile", A minor, 63 BPM ──────────────────────────────────────────
const MILE_WAIT: Section = {
  chords: ['A5', 'A5', 'F', 'Esus', 'A5', 'Am', 'G', 'Am'],
  mix: { drone: 0.6, arp: 0.42, fx: 0.35, bass: 0.38 },
  drone: held(4),
  arp: ['0.......2.......', '', '....1.......3...', '', '0.....2.........', '........4.......', '', '..2.............'],
  bass: rep(4, whole('r'), ''),
  fx: ['g...............', ...rep(7, '')],
};
const MILE_TUNE: Section = {
  ...MILE_WAIT,
  mix: { drone: 0.6, arp: 0.34, lead: 0.44, bass: 0.38, fx: 0.3 },
  lead: [
    'E4 - A4 - C5 - - B4', 'A4 - - - - - - .', 'E4 - A4 - C5 - - .', '. . . . . . . .',
    'C5 - - D5 E5 - - -', 'C5 - A4 - - - - .', 'B4 - - - G4 - - .', '. . . . . . . .',
  ],
  fx: [...rep(7, ''), 'g...............'],
};
/** The march is remembered for four bars, by one snare a long way off. */
const MILE_MARCH: Section = {
  chords: ['Am', 'Am', 'G', 'G', 'F', 'F', 'Esus', 'Em'],
  mix: { drone: 0.55, s: 0.16, k: 0.3, arp: 0.3, bass: 0.4 },
  drone: held(4),
  s: [...rep(4, 'g.ggg.g.g.ggx.g.'), 'g.ggg.g.g.......', '', '', ''],
  k: [...rep(4, 'x.......x.......'), 'x...............', '', '', ''],
  arp: ['', '', '', '', '....2.......1...', '', '......3.........', ''],
  bass: rep(4, whole('r'), ''),
};
export const STEPPE_FIELD: Song = {
  bpm: 63, loop: true, loopFrom: 0, bright: 0.5, sections: [MILE_WAIT, MILE_TUNE, MILE_WAIT, MILE_MARCH, MILE_TUNE],
};

// ── steppe, fight: "Common Ground", E minor, 126 BPM ────────────────────────────────────────
const GALLOP = 'x..xx..xx..xx.x.';
const HOOVES: Section = {
  chords: ['E5', 'E5', 'G5', 'D5', 'E5', 'E5', 'C5', 'D5'],
  mix: { k: 0.8, t: 0.72, bass: 0.72, gtr: 0.5, h: 0.32, drone: 0.35 },
  k: rep(8, GALLOP),
  t: ['4...4...3...4.3.', '4...4...3.3.4...'],
  bass: rep(8, 'r..rr..rr..rr.f.'),
  gtr: ['', '', 'x---------------', 'x-------x-------', '', '', 'x---------------', 'x-------x-x-X---'],
  h: rep(8, 'x...x...x...x...'),
  drone: held(4),
};
const TWO_BANNERS: Section = {
  ...HOOVES,
  mix: { k: 0.8, t: 0.72, bass: 0.72, gtr: 0.5, s: 0.62, h: 0.34, lead: 0.48, brass: 0.38 },
  s: rep(8, '....X..g....X...'),
  brass: rep(8, whole('x')),
  lead: [
    'E5 - - G5 - - F#5 -', 'E5 - - B4 - - - -', 'D5 - - G5 - - B5 -', 'A5 - F#5 - D5 - - -',
    'E5 - - G5 - - B5 -', 'E5 - - B4 - - - -', 'C5 - - E5 - - G5 -', '~F#5 - - - - - . .',
  ],
};
/** Both armies stand still: a held low note, the wind, one tom answering the other. */
const HOLD_BREATH: Section = {
  chords: ['Em', 'Em', 'C', 'C', 'Am', 'Am', 'Bsus', 'B'],
  mix: { drone: 0.6, t: 0.7, bass: 0.6, arp: 0.34, k: 0.55, s: 0.55 },
  drone: held(4),
  t: ['1.......4.......', '1...1...4...4...'],
  bass: rep(8, 'r.......r.......'),
  arp: ['0...1...2...1...', '0...1...3...2...'],
  k: rep(8, 'x...............'),
  s: [...rep(7, ''), '........x.x.xxXX'],
};
export const STEPPE_FIGHT: Song = {
  bpm: 126, loop: true, loopFrom: 0, bright: 0.65, sections: [HOOVES, TWO_BANNERS, HOLD_BREATH, TWO_BANNERS],
};
