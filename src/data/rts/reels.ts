// The Frontier Reel (docs 221, 227): the Ground Command's propaganda newsreels — the welcome before the first visit to
// Camp Promise and a special edition after each world is won (the desert, the jungle). Each has four key frames
// (src/assets/rts/reels/<reel><a–d>.png, 320 × 180) panned slowly like the world intros (doc 97), something moving in the
// air over each, one line of the announcer's per shot, and a card.

export type ReelId = 'welcome' | 'desert' | 'jungle';

export const REEL_IDS: readonly ReelId[] = Object.freeze(['welcome', 'desert', 'jungle'] as const);

/** A pan: the 256 × 144 window's top-left from (x0, y0) to (x1, y1), art px on the 320 × 180 plate. */
export type Pan = readonly [number, number, number, number];

/** What moves over a shot: something drifting across it, and fires or engines that flicker (x, y, radius on the plate). */
export interface ReelAir {
  drift: 'dust' | 'sand' | 'paper' | 'none';
  fires: readonly (readonly [number, number, number])[];
}
const air = (drift: ReelAir['drift'], ...fires: ReelAir['fires']): ReelAir => ({ drift, fires });

export interface ReelDef {
  id: ReelId;
  /** One pan per shot. */
  pans: readonly [Pan, Pan, Pan, Pan];
  air: readonly [ReelAir, ReelAir, ReelAir, ReelAir];
  /** The card's issue line and its slogan (UI keys, doc 221). */
  issue: 'reel.issue1' | 'reel.special' | 'reel.special2';
  slogan: `reel.slogan.${ReelId}`;
}

export const REELS: Readonly<Record<ReelId, ReelDef>> = {
  welcome: {
    id: 'welcome',
    pans: [[32, 0, 32, 36], [0, 18, 64, 30], [60, 20, 20, 36], [0, 36, 64, 34]],
    air: [air('dust', [126, 114, 22], [220, 115, 22]), air('dust'), air('none', [160, 143, 16]), air('dust')],
    issue: 'reel.issue1',
    slogan: 'reel.slogan.welcome',
  },
  desert: {
    id: 'desert',
    pans: [[64, 8, 0, 30], [0, 26, 64, 14], [4, 12, 60, 36], [32, 0, 32, 34]],
    air: [air('paper'), air('none'), air('sand', [240, 146, 18]), air('sand')],
    issue: 'reel.special',
    slogan: 'reel.slogan.desert',
  },
  jungle: {
    id: 'jungle',
    pans: [[0, 24, 64, 12], [56, 18, 8, 30], [64, 18, 0, 12], [32, 0, 32, 36]],
    air: [air('none'), air('none'), air('none'), air('none')],
    issue: 'reel.special2',
    slogan: 'reel.slogan.jungle',
  },
};

/** The announcer's line keys for a reel's four shots (lines-command-en.ts). */
export const reelLineKey = (reel: ReelId, shot: number): `reel.${ReelId}.${'a' | 'b' | 'c' | 'd'}` =>
  `reel.${reel}.${(['a', 'b', 'c', 'd'] as const)[Math.max(0, Math.min(3, shot))] ?? 'a'}`;
