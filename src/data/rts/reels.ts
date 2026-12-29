// The Frontier Reel (doc 221): the Ground Command's propaganda newsreels — the welcome before the first visit to Camp
// Promise and the special edition after the desert world is won. Each has four generated key frames
// (src/assets/rts/reels/<reel><a–d>.png, 320 × 180) panned slowly, one line of Chet Holloway's per shot, and a card.

export type ReelId = 'welcome' | 'desert';

export const REEL_IDS: readonly ReelId[] = Object.freeze(['welcome', 'desert'] as const);

/** A pan: the 256 × 144 window's top-left from (x0, y0) to (x1, y1), art px on the 320 × 180 plate. */
export type Pan = readonly [number, number, number, number];

export interface ReelDef {
  id: ReelId;
  /** One pan per shot. */
  pans: readonly [Pan, Pan, Pan, Pan];
  /** The card's issue line and its slogan (UI keys, doc 221). */
  issue: 'reel.issue1' | 'reel.special';
  slogan: 'reel.slogan.welcome' | 'reel.slogan.desert';
}

export const REELS: Readonly<Record<ReelId, ReelDef>> = {
  welcome: {
    id: 'welcome',
    pans: [[32, 0, 32, 36], [0, 18, 64, 18], [60, 24, 8, 14], [0, 30, 56, 10]],
    issue: 'reel.issue1',
    slogan: 'reel.slogan.welcome',
  },
  desert: {
    id: 'desert',
    pans: [[0, 20, 64, 16], [60, 10, 10, 26], [16, 0, 48, 30], [32, 36, 32, 4]],
    issue: 'reel.special',
    slogan: 'reel.slogan.desert',
  },
};

/** Holloway's line keys for a reel's four shots (lines-command-en.ts). */
export const reelLineKey = (reel: ReelId, shot: number): `reel.${ReelId}.${'a' | 'b' | 'c' | 'd'}` =>
  `reel.${reel}.${(['a', 'b', 'c', 'd'] as const)[Math.max(0, Math.min(3, shot))] ?? 'a'}`;
