import { CALIBRES, type Calibre } from './calibres';
import type { World } from './match-map';

// The bursts' sheets (doc 277), one for each look of a calibre on each world's ground, on water and on ice, and one with
// all of a ground's craters. A burst's frames are named by their number, counted at BURST_FPS; a crater's
// `<calibre><look>`, with `_bare` the same one before its clods have come down.

/** How many looks every calibre has. */
export const LOOKS = 3;

/** What a shell falls into that leaves no crater. */
export type Wet = 'water' | 'ice';

const GROUND: Readonly<Record<World, string>> = { desert: 'sand', jungle: 'jungle', steppe: 'steppe', winter: 'snow' };
/** A river throws up its own water: clear, the jungle's mud, the desert's green brine. */
const WET: Readonly<Record<Wet, Readonly<Record<World, string>>>> = {
  water: { desert: 'brine', jungle: 'mud', steppe: 'water', winter: 'water' },
  ice: { desert: 'ice', jungle: 'ice', steppe: 'ice', winter: 'ice' },
};
/** Nobody lays a mine in a river: water has four calibres, the others borrow one. */
const WET_CALIBRE: Readonly<Record<Calibre, Calibre>> = { grenade: 'grenade', tank: 'tank', mine: 'mortar', mortar: 'mortar', gun155: 'gun155', charge: 'gun155' };

export const burstSheet = (world: World, c: Calibre, wet: Wet | null, look: number): string => `bursts/${wet ? WET[wet][world] : GROUND[world]}_${wet ? WET_CALIBRE[c] : c}_${look}`;
export const craterSheet = (world: World): string => `bursts/${GROUND[world]}_craters`;

/** The sheets a world fetches when a match opens, those for the water or ice on its map too: every calibre's first look. The
 * others come the first time they are asked for. */
export const burstSheets = (world: World, wet: readonly Wet[]): string[] => [
  craterSheet(world), ...new Set([null, ...wet].flatMap((w) => CALIBRES.map((c) => burstSheet(world, c, w, 0)))),
];
