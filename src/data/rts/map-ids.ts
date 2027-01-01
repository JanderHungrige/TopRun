import type { MapId } from './match-map';

// The maps' ids in the order the panels list them, without the maps themselves: what the game needs before a match is
// opened (the pilot's skirmish records in the save, doc 232) must not pull their terrain into the first download.

const ORDER: Readonly<Record<MapId, number>> = {
  dunes: 0, saltpan: 1, landing: 2, pass: 3, vents: 4, flats: 5, mesas: 6,
  canopy: 7, firebreak: 8, delta: 9, hollow: 10, stilts: 11, heart: 12,
  longgrass: 13, cutoff: 14, granary: 15, deadline: 16, cause: 17, horizon: 18,
  snowfall: 19, firelight: 20, boiler: 21, thinice: 22, hatchery: 23, sunwell: 24, laststove: 25,
};

export const MAP_IDS: readonly MapId[] = (Object.keys(ORDER) as MapId[]).sort((a, b) => ORDER[a] - ORDER[b]);

/** The maps of the free skirmish: all but the last stove, which has nothing to mine (doc 270). */
export const SKIRMISH_MAPS: readonly MapId[] = MAP_IDS.filter((id) => id !== 'laststove');

/** The maps with a second start, for two allied enemies (doc 261); a test keeps the list in step with the maps. */
export const ALLY_MAPS: readonly MapId[] = ['cutoff', 'cause', 'horizon', 'firelight', 'sunwell'];
