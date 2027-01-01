import { CALIBRES, type Calibre } from './calibres';
import type { World } from './match-map';

// The bursts' sheets (doc 277), one a calibre for each world's ground, for water and for ice, and one with all of a ground's
// craters. A burst's frames are named `<look>_<number>`, the number counted at BURST_FPS: every calibre has three looks.
// A crater's are named `<calibre><look>`, with `_bare` the same one before its clods have come down.

/** What a shell falls into that leaves no crater. */
export type Wet = 'water' | 'ice';

const GROUND: Readonly<Record<World, string>> = { desert: 'sand', jungle: 'jungle', steppe: 'steppe', winter: 'snow' };
/** Nobody lays a mine in a river: water has four calibres, the others borrow one. */
const WET_CALIBRE: Readonly<Record<Calibre, Calibre>> = { grenade: 'grenade', tank: 'tank', mine: 'mortar', mortar: 'mortar', gun155: 'gun155', charge: 'gun155' };

export const burstSheet = (world: World, c: Calibre, wet: Wet | null): string => `bursts/${wet ?? GROUND[world]}_${wet ? WET_CALIBRE[c] : c}`;
export const craterSheet = (world: World): string => `bursts/${GROUND[world]}_craters`;

/** Every burst sheet a world draws from, and those for the water or ice on its map. */
export const burstSheets = (world: World, wet: readonly Wet[]): string[] => [
  craterSheet(world), ...new Set([null, ...wet].flatMap((w) => CALIBRES.map((c) => burstSheet(world, c, w)))),
];
