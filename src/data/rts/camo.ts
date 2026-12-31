import type { UiKey } from '../../i18n/ui-en';
import type { World } from './match-map';

// Camouflage schemes and wear levels for Blender-rendered units (doc 121). A unit is rendered with neutral paint and a
// mask; the game tints it with a scheme. Colours multiply the neutral render (0–255 a channel). Which schemes a player
// may pick, and where, is wave 7's (initiative ground-command); the look test cycles through all of them.

export type Rgb = readonly [number, number, number];
export type CamoPattern = 'solid' | 'blotch' | 'splinter';

export interface CamoScheme {
  id: string;
  label: UiKey;
  pattern: CamoPattern;
  /** The base tone, the middle tone and the third tone of the pattern (a plain scheme uses the first). */
  colors: readonly [Rgb, Rgb, Rgb];
}

const plain = (c: Rgb): readonly [Rgb, Rgb, Rgb] => [c, c, c];

export const CAMO_SCHEMES: readonly CamoScheme[] = [
  { id: 'desert', label: 'rts.camo.desert', pattern: 'blotch', colors: [[214, 176, 120], [232, 204, 150], [150, 112, 72]] },
  { id: 'jungle', label: 'rts.camo.jungle', pattern: 'blotch', colors: [[158, 170, 112], [196, 186, 142], [86, 106, 58]] },
  { id: 'steppe', label: 'rts.camo.steppe', pattern: 'blotch', colors: [[216, 204, 166], [250, 240, 208], [146, 142, 94]] },
  { id: 'winter', label: 'rts.camo.winter', pattern: 'blotch', colors: [[236, 236, 232], [196, 200, 200], [120, 126, 96]] },
  { id: 'urban', label: 'rts.camo.urban', pattern: 'splinter', colors: [[186, 186, 182], [138, 140, 140], [92, 100, 114]] },
  { id: 'olive', label: 'rts.camo.olive', pattern: 'solid', colors: plain([122, 124, 80]) },
  { id: 'sand', label: 'rts.camo.sand', pattern: 'solid', colors: plain([210, 178, 126]) },
];

/** What the army wears in a world as long as the pilot has picked nothing else (doc 175): one camouflage a world. */
export const WORLD_CAMO: Readonly<Record<World, string>> = { desert: 'desert', jungle: 'jungle', steppe: 'steppe' };

export function schemeOf(id: string): CamoScheme {
  const s = CAMO_SCHEMES.find((x) => x.id === id) ?? CAMO_SCHEMES[0];
  if (!s) throw new Error('no camo schemes');
  return s;
}

/** Wear levels: 0 new, 1 seasoned, 2 experienced, 3 veteran, 4 run-down (doc 121). */
export const WEAR_LEVELS = 5;
export type Wear = 0 | 1 | 2 | 3 | 4;
export const WEAR_LABELS: readonly UiKey[] = ['rts.wear.0', 'rts.wear.1', 'rts.wear.2', 'rts.wear.3', 'rts.wear.4'];
/** How far worn paint has faded toward FADE_TO, per level. */
export const WEAR_FADE: readonly number[] = [0, 0.03, 0.07, 0.12, 0.22];
export const FADE_TO: Rgb = [200, 186, 152];

export const wearOf = (n: number): Wear => {
  const w = Math.max(0, Math.min(WEAR_LEVELS - 1, Math.round(n)));
  return w === 0 || w === 1 || w === 2 || w === 3 || w === 4 ? w : 0;
};
