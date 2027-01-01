// The Frontier Reel (docs 221, 227, 265): the Ground Command's propaganda newsreels — a welcome before the first visit to
// each world's camp and a special edition after the world is won (the desert, the jungle, the steppe, the winter). Each has four key frames
// (src/assets/rts/reels/<reel><a–d>.png, 320 × 180) panned slowly like the world intros (doc 97), something moving in the
// air over each, one line of the announcer's per shot, and a card.

export type ReelId = 'welcome' | 'desert' | 'jwelcome' | 'jungle' | 'steppew' | 'steppe' | 'winterw' | 'winter';

export const REEL_IDS: readonly ReelId[] = Object.freeze(['welcome', 'desert', 'jwelcome', 'jungle', 'steppew', 'steppe', 'winterw', 'winter'] as const);

/** A pan: the 256 × 144 window's top-left from (x0, y0) to (x1, y1), art px on the 320 × 180 plate. */
export type Pan = readonly [number, number, number, number];

/** What moves over a shot: something drifting across it, and fires or engines that flicker (x, y, radius on the plate). */
export interface ReelAir {
  drift: 'dust' | 'sand' | 'paper' | 'rain' | 'chaff' | 'snow' | 'none';
  fires: readonly (readonly [number, number, number])[];
}
const air = (drift: ReelAir['drift'], ...fires: ReelAir['fires']): ReelAir => ({ drift, fires });

export interface ReelDef {
  id: ReelId;
  /** One pan per shot. */
  pans: readonly [Pan, Pan, Pan, Pan];
  air: readonly [ReelAir, ReelAir, ReelAir, ReelAir];
  /** The card's issue line and its slogan (UI keys, doc 221). */
  issue: 'reel.issue1' | 'reel.special' | 'reel.issue2' | 'reel.special2' | 'reel.issue3' | 'reel.special3' | 'reel.issue4' | 'reel.special4';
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
  jwelcome: {
    id: 'jwelcome',
    pans: [[32, 0, 32, 36], [0, 30, 64, 24], [0, 28, 64, 34], [60, 0, 20, 36]],
    air: [air('rain', [106, 88, 14], [180, 87, 14]), air('rain'), air('none'), air('rain')],
    issue: 'reel.issue2',
    slogan: 'reel.slogan.jwelcome',
  },
  jungle: {
    id: 'jungle',
    pans: [[0, 24, 64, 12], [0, 32, 64, 20], [64, 10, 0, 30], [44, 0, 44, 36]],
    air: [air('rain', [35, 112, 12]), air('rain'), air('none', [40, 87, 26], [105, 105, 14]), air('none', [230, 100, 12], [272, 99, 10])],
    issue: 'reel.special2',
    slogan: 'reel.slogan.jungle',
  },
  steppew: {
    id: 'steppew',
    pans: [[0, 20, 64, 20], [10, 30, 54, 16], [32, 36, 32, 6], [0, 24, 64, 18]],
    air: [air('chaff'), air('chaff'), air('dust'), air('none')],
    issue: 'reel.issue3',
    slogan: 'reel.slogan.steppew',
  },
  steppe: {
    id: 'steppe',
    pans: [[0, 28, 64, 16], [0, 30, 64, 24], [64, 20, 0, 32], [32, 0, 32, 34]],
    air: [air('chaff'), air('none'), air('chaff'), air('dust')],
    issue: 'reel.special3',
    slogan: 'reel.slogan.steppe',
  },
  winterw: {
    id: 'winterw',
    pans: [[0, 20, 64, 20], [32, 36, 32, 4], [0, 30, 64, 20], [64, 24, 0, 24]],
    air: [air('snow'), air('snow'), air('snow'), air('none')],
    issue: 'reel.issue4',
    slogan: 'reel.slogan.winterw',
  },
  winter: {
    id: 'winter',
    pans: [[0, 24, 64, 16], [32, 0, 32, 34], [0, 30, 64, 24], [64, 24, 0, 30]],
    air: [air('none'), air('none'), air('none'), air('snow')],
    issue: 'reel.special4',
    slogan: 'reel.slogan.winter',
  },
};

/** The announcer's line keys for a reel's four shots (lines-command-en.ts). */
export const reelLineKey = (reel: ReelId, shot: number): `reel.${ReelId}.${'a' | 'b' | 'c' | 'd'}` =>
  `reel.${reel}.${(['a', 'b', 'c', 'd'] as const)[Math.max(0, Math.min(3, shot))] ?? 'a'}`;
