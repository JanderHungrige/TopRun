import type { Section, Song } from './music-patterns';

// The Ground Command's music (doc 233), two songs a world: a calm one for building and marching, a hard one for the
// fight. The desert's is a propaganda march that means every note of it; the jungle's is the same tune after months of
// rain — minor, slower, with bars left unplayed. Later worlds step on down from there. Notation: music-patterns.ts.

const rep = (n: number, ...bars: string[]): string[] => Array.from({ length: n }, () => bars).flat();
const whole = (c: string): string => c + '-'.repeat(15);
const halves = (c: string): string => `${c}-------${c}-------`;
const one = (c: string): string => c + '.'.repeat(15);

// ── desert, calm: "Sunny Side Patrol", G major, 100 BPM ─────────────────────────────────────
const PATROL = [
  'D4 - G4 - B4 - - A4', 'G4 - - - D4 - - -', 'E4 - A4 - C5 - - B4', 'A4 - - - - - . .',
  'B4 - - C5 D5 - B4 -', 'G4 - E4 - C5 - - -', 'B4 - A4 - F#4 - A4 -', 'G4 - - - - - . .',
];
const SNARE_MARCH = 'g.ggg.g.g.ggx.g.';
const PATROL_WALK: Section = {
  chords: ['G', 'G', 'C', 'D', 'G', 'C', 'D', 'G'],
  mix: { bass: 0.45, s: 0.4, h: 0.35, stab: 0.3, k: 0.5 },
  bass: rep(8, 'r...f...r...f...'),
  stab: rep(8, '....x.......x...'),
  s: rep(8, SNARE_MARCH),
  k: rep(8, 'x.......x.......'),
};
const PATROL_TUNE: Section = {
  ...PATROL_WALK,
  mix: { bass: 0.45, s: 0.4, h: 0.35, stab: 0.3, k: 0.5, lead: 0.42, brass: 0.28 },
  lead: PATROL,
  brass: rep(8, whole('x')),
};
const PATROL_REST: Section = {
  chords: ['Em', 'C', 'G', 'D', 'Em', 'C', 'Asus', 'D'],
  mix: { arp: 0.55, drone: 0.5, bass: 0.5, t: 0.45 },
  arp: rep(8, '0.2.1.2.3.2.1.2.'),
  bass: rep(8, whole('r')),
  t: [...rep(7, ''), '........3.3.4.4.'],
};
export const DESERT_FIELD: Song = { bpm: 100, loop: true, loopFrom: 0, bright: 0.8, sections: [PATROL_WALK, PATROL_TUNE, PATROL_REST, PATROL_TUNE] };

// ── desert, fight: "Hold That Dune", E minor, 132 BPM ───────────────────────────────────────
const DUNE_RIFF = ['E2 - _E2 _E2 G2 - _E2 _E2 A2 - _E2 _E2 G2 - F#2 -', 'E2 - _E2 _E2 G2 - _E2 _E2 D2 - _D2 _D2 F#2 - A2 -'];
const DUNE_KICK = 'x...x..xx...x...';
const DUNE_SNARE = '....X..g....X.gg';
const DUNE_VERSE: Section = {
  chords: ['Em', 'D', 'Em', 'D', 'C', 'G', 'Am', 'B'],
  mix: { gtr: 0.6, bass: 0.7, stab: 0.55, s: 0.75, h: 0.5, k: 0.8 },
  gtr: DUNE_RIFF,
  bass: rep(8, 'r.r.r.r.r.r.o.r.'),
  stab: ['', '......X...X.....', '', 'X.......X..X....'],
  k: rep(8, DUNE_KICK),
  s: [...rep(7, DUNE_SNARE), '....X...x.x.XXXX'],
  h: ['c.x.x.x.x.x.x.x.', ...rep(3, 'x.x.x.x.x.x.x.x.')],
  t: [...rep(7, ''), '........1.2.3.4.'],
};
const DUNE_CALL: Section = {
  ...DUNE_VERSE,
  mix: { gtr: 0.6, bass: 0.7, brass: 0.45, lead: 0.55, s: 0.75, h: 0.5, k: 0.8 },
  lead: [
    'B4 - - E5 - - G5 -', 'F#5 - - D5 - - A4 -', 'B4 - - E5 - - B5 -', 'A5 - - - F#5 - D5 -',
    'E5 - G5 - C6 - - B5', 'B5 - - G5 D5 - - -', 'C5 - E5 - A5 - G5 -', 'F#5 - - - - - . .',
  ],
  brass: rep(8, halves('x')),
};
/** A breath: half the drums, toms under a held chord, then in again. */
const DUNE_BREAK: Section = {
  chords: ['Am', 'Am', 'C', 'C', 'G', 'D', 'B', 'B'],
  mix: { bass: 0.65, t: 0.7, k: 0.7, brass: 0.35, arp: 0.35, s: 0.7, gtr: 0.5 },
  bass: rep(8, 'r...r...r...r.r.'),
  arp: rep(8, '0.1.2.1.0.1.2.3.'),
  t: rep(4, '1..1..2.3..3..4.', '1..1..2.4.4.4.4.'),
  k: rep(8, 'x.......x.......'),
  brass: rep(8, whole('x')),
  gtr: [...rep(6, ''), whole('x'), 'x-------x-x-x-x-'],
  s: [...rep(7, ''), '....x.x.xxxxXXXX'],
};
export const DESERT_FIGHT: Song = { bpm: 132, loop: true, loopFrom: 0, sections: [DUNE_VERSE, DUNE_CALL, DUNE_BREAK, DUNE_CALL] };

// ── jungle, calm: the patrol's tune after the rain, G minor, 72 BPM ─────────────────────────
const RAIN_TUNE = [
  'D4 - G4 - Bb4 - - A4', 'G4 - - - - - . .', '. . . . . . . .', 'D4 - - - - - . .',
  'Bb4 - - C5 D5 - Bb4 -', 'G4 - - - - - . .', 'A4 - - - F4 - - -', '. . . . . . . .',
];
const RAIN_WAIT: Section = {
  chords: ['Gm', 'Gm', 'Eb', 'Dsus', 'Gm', 'Cm', 'Dsus', 'Dm'],
  mix: { drone: 0.65, t: 0.55, arp: 0.3, bass: 0.45 },
  drone: rep(4, whole('r'), '-'.repeat(16)),
  t: [one('4'), '', '..........4.....', '', one('4'), '', '........4..4....', ''],
  arp: ['', '....3.......1...', '', '..........4.....', '', '......2.........', '', ''],
  bass: rep(4, whole('r'), ''),
};
const RAIN_SONG: Section = {
  ...RAIN_WAIT,
  mix: { drone: 0.65, t: 0.55, arp: 0.3, bass: 0.45, lead: 0.46, s: 0.3 },
  lead: RAIN_TUNE,
  s: ['', '', '........g.ggg.g.', '', '', '', '', ''],
};
/** The desert's bright tune comes to mind, an octave down and in its old major — and is not finished. */
const RAIN_MEMORY: Section = {
  chords: ['G', 'G', 'C', 'D', 'Gm', 'Gm', 'Eb', 'Dsus'],
  mix: { drone: 0.55, lead: 0.42, arp: 0.26, t: 0.5, bass: 0.42 },
  drone: rep(4, whole('r'), '-'.repeat(16)),
  lead: ['D4 - G4 - B4 - - A4', 'G4 - - - D4 - - -', 'E4 - A4 - C5 - - .', '. . . . . . . .', ...rep(4, '')],
  arp: ['', '', '', '', '....0.2.1.......', '', '....2.....1.....', ''],
  t: [...rep(4, ''), one('4'), '..........4.....', one('4'), ''],
  bass: rep(4, whole('r'), ''),
};
export const JUNGLE_FIELD: Song = {
  bpm: 72, loop: true, loopFrom: 0, bright: 0.55, sections: [RAIN_WAIT, RAIN_SONG, RAIN_WAIT, RAIN_MEMORY],
};

// ── jungle, fight: "Out of the Green", D phrygian, 116 BPM ──────────────────────────────────
const GREEN_TOMS = ['4..44..34..44.2.', '4..44..34..4321.'];
const GREEN_PUSH: Section = {
  chords: ['D5', 'D5', 'Eb', 'D5', 'D5', 'F', 'Eb', 'D5'],
  mix: { t: 0.85, bass: 0.75, gtr: 0.5, k: 0.8, h: 0.35, drone: 0.4 },
  t: GREEN_TOMS,
  k: rep(8, 'x.....x.x.......'),
  bass: rep(8, 'r..r..r.r..r..r.'),
  gtr: ['', '', 'x-------x-------', '', '', 'x-------x-------', 'x-------x-------', whole('X')],
  h: rep(8, '..x...x...x...x.'),
  drone: rep(4, whole('r'), '-'.repeat(16)),
};
const GREEN_CRY: Section = {
  ...GREEN_PUSH,
  mix: { t: 0.85, bass: 0.75, gtr: 0.5, k: 0.8, s: 0.6, h: 0.35, lead: 0.45, brass: 0.4 },
  s: rep(8, '....x.......x...'),
  brass: rep(8, whole('x')),
  lead: [
    'D5 - - Eb5 D5 - - -', 'A4 - - - - - . .', 'Bb4 - - G4 Eb5 - - -', '~D5 - - - - - . .',
    'D5 - - Eb5 F5 - - -', 'F5 - Eb5 - C5 - - -', 'Bb4 - - C5 Bb4 - G4 -', '~A4 - - - - - . .',
  ],
};
/** Only toms and a low pulse: something moves, nobody sees it. */
const GREEN_HUSH: Section = {
  chords: ['D5', 'D5', 'D5', 'Eb', 'D5', 'D5', 'F', 'Eb'],
  mix: { t: 0.9, bass: 0.8, drone: 0.65, arp: 0.35, s: 0.55 },
  t: ['4.......4...3...', '4.......4.4.....', '4.......4...3...', '4...4...4.4.3.2.'],
  bass: rep(8, 'r.......r.......'),
  drone: rep(4, whole('r'), '-'.repeat(16)),
  arp: ['', '......2...3.....', '', '....3.....2.....', '', '......2...3.....', '', '....4...3...2...'],
  s: [...rep(7, ''), '........x.x.xxXX'],
};
export const JUNGLE_FIGHT: Song = {
  bpm: 116, loop: true, loopFrom: 0, bright: 0.7, sections: [GREEN_PUSH, GREEN_CRY, GREEN_HUSH, GREEN_CRY],
};
