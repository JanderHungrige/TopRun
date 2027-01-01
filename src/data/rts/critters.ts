import type { World } from './match-map';

// The small animals and drifting things of the land (doc 244): where each lives, how it moves, how many of them the view
// holds at most. Looks only: nobody can hit them and nothing waits for them.

export type CritterKind =
  | 'lizard' | 'beetle' | 'tumbleweed' | 'dustdevil' | 'raptor' | 'flies'
  | 'hopper' | 'hare' | 'butterfly' | 'midges' | 'firefly' | 'frog' | 'ring' | 'bird' | 'lark'
  | 'snowhare' | 'fox' | 'raven' | 'bunting';

/** Where one may turn up: open ground, in the green, on water, on a bank, over a wreck; `none`: only when startled up. */
export type Haunt = 'open' | 'green' | 'water' | 'bank' | 'wreck' | 'none';

export interface CritterSpec {
  haunt: Haunt;
  /** Cells a second while it moves. */
  speed: number;
  /** Seconds it moves and rests in turn; no rest: it never stops. */
  go: readonly [number, number];
  rest: readonly [number, number];
  /** Seconds it stays. */
  life: readonly [number, number];
  most: number;
  share: number;
  /** It runs from units nearer than this (cells). */
  shy: number;
  /** It keeps to the ground (and to cells it can walk on). */
  walks: boolean;
}

const still = { speed: 0, go: [0, 0], rest: [9, 9], shy: 0, walks: false } as const;

export const CRITTERS: Readonly<Record<CritterKind, CritterSpec>> = {
  lizard: { haunt: 'open', speed: 2.6, go: [0.15, 0.45], rest: [0.8, 4], life: [14, 30], most: 6, share: 6, shy: 1.7, walks: true },
  beetle: { haunt: 'open', speed: 0.22, go: [2, 5], rest: [0.3, 1.2], life: [20, 40], most: 6, share: 4, shy: 0.6, walks: true },
  tumbleweed: { haunt: 'open', speed: 1.5, go: [30, 30], rest: [0, 0], life: [9, 16], most: 2, share: 0.9, shy: 0, walks: true },
  dustdevil: { haunt: 'open', speed: 0.6, go: [1, 3], rest: [0, 0], life: [8, 14], most: 1, share: 0.5, shy: 0, walks: true },
  raptor: { haunt: 'open', speed: 0, go: [0, 0], rest: [0, 0], life: [30, 50], most: 1, share: 0.5, shy: 0, walks: false },
  flies: { ...still, haunt: 'wreck', life: [15, 30], most: 6, share: 5 },
  hopper: { haunt: 'open', speed: 2.4, go: [0.22, 0.3], rest: [0.7, 3], life: [14, 28], most: 8, share: 7, shy: 1.3, walks: true },
  hare: { haunt: 'open', speed: 4.2, go: [0.5, 1.4], rest: [1.5, 6], life: [16, 30], most: 2, share: 1.4, shy: 4.5, walks: true },
  butterfly: { haunt: 'open', speed: 0.8, go: [0.4, 1.1], rest: [0, 0], life: [14, 26], most: 7, share: 6, shy: 1.2, walks: false },
  midges: { ...still, haunt: 'green', life: [16, 30], most: 6, share: 4 },
  firefly: { ...still, haunt: 'green', life: [10, 22], most: 10, share: 5 },
  frog: { haunt: 'bank', speed: 1.9, go: [0.22, 0.34], rest: [1.2, 5], life: [16, 30], most: 4, share: 4, shy: 1.8, walks: true },
  ring: { ...still, haunt: 'water', life: [1.7, 2.2], most: 4, share: 6 },
  bird: { haunt: 'none', speed: 3.6, go: [9, 9], rest: [0, 0], life: [3.2, 4.2], most: 14, share: 0, shy: 0, walks: false },
  lark: { haunt: 'none', speed: 3.1, go: [9, 9], rest: [0, 0], life: [3.4, 4.6], most: 14, share: 0, shy: 0, walks: false },
  snowhare: { haunt: 'open', speed: 4.4, go: [0.5, 1.4], rest: [1.5, 7], life: [18, 34], most: 3, share: 3, shy: 4.5, walks: true },
  fox: { haunt: 'open', speed: 1.7, go: [1.5, 4], rest: [1, 5], life: [22, 40], most: 1, share: 1, shy: 6, walks: true },
  raven: { haunt: 'wreck', speed: 0, go: [0, 0], rest: [0, 0], life: [30, 50], most: 2, share: 2, shy: 0, walks: false },
  bunting: { haunt: 'none', speed: 3.3, go: [9, 9], rest: [0, 0], life: [3.4, 4.6], most: 14, share: 0, shy: 0, walks: false },
};

export const LIVES_IN: Readonly<Record<World, readonly CritterKind[]>> = {
  desert: ['lizard', 'beetle', 'tumbleweed', 'dustdevil', 'raptor', 'flies'],
  jungle: ['butterfly', 'midges', 'firefly', 'frog', 'ring', 'flies'],
  steppe: ['hopper', 'hare', 'beetle', 'butterfly', 'tumbleweed', 'raptor', 'flies', 'ring'],
  winter: ['snowhare', 'fox', 'raven'],
};

/** What bursts out of a world's green when somebody comes through. */
export const BIRD_OF: Readonly<Record<World, CritterKind>> = { desert: 'lark', jungle: 'bird', steppe: 'lark', winter: 'bunting' };

/** The most of all kinds at once. */
export const CRITTERS_MOST = 40;
