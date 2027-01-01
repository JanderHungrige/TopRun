import { MAP_IDS } from './map-ids';
import { FLATS_MAP, LANDING_MAP, PASS_MAP, VENTS_MAP } from './campaign-maps';
import { CANOPY_MAP, DELTA_MAP, FIREBREAK_MAP } from './jungle-maps';
import { HEART_MAP, HOLLOW_MAP, STILTS_MAP } from './jungle-maps-2';
import { SKIRMISH_MAP, type MapId, type MatchMap } from './match-map';
import { MESAS_MAP } from './mesas-map';
import { SALTPAN_MAP } from './saltpan-map';
import { CUTOFF_MAP, GRANARY_MAP, LONGGRASS_MAP } from './steppe-maps';
import { CAUSE_MAP, DEADLINE_MAP, HORIZON_MAP } from './steppe-maps-2';
import { BOILER_MAP, FIRELIGHT_MAP, LASTSTOVE_MAP, SNOWFALL_MAP } from './winter-maps';
import { HATCHERY_MAP, SUNWELL_MAP, THINICE_MAP } from './winter-maps-2';

// Every map (docs 165, 174, 187): the dunes (the wave-2 desert map, the Warpacks'), the salt pan (the Stewards') and the
// mesas (the Swarm's) of the skirmish, the desert campaign's own four, the jungle's six (doc 225), the steppe's six (doc 263) and the winter's seven (doc 270). A map names the
// family that holds it and its world; each mission is played on one.

/** A map whose plateaus, canyons, rivers and green wander (doc 240), each by its own seed. */
const wild = (map: MatchMap, seed: number): MatchMap => (map.terrain ? { ...map, terrain: { ...map.terrain, wild: seed } } : map);

export const MAPS: Readonly<Record<MapId, MatchMap>> = {
  dunes: wild(SKIRMISH_MAP, 65), saltpan: wild(SALTPAN_MAP, 225), landing: wild(LANDING_MAP, 180), pass: wild(PASS_MAP, 97),
  vents: wild(VENTS_MAP, 144), flats: wild(FLATS_MAP, 97), mesas: wild(MESAS_MAP, 119),
  canopy: wild(CANOPY_MAP, 201), firebreak: wild(FIREBREAK_MAP, 65), delta: wild(DELTA_MAP, 226), hollow: wild(HOLLOW_MAP, 226),
  stilts: wild(STILTS_MAP, 85), heart: wild(HEART_MAP, 170),
  longgrass: wild(LONGGRASS_MAP, 11), cutoff: wild(CUTOFF_MAP, 11), granary: wild(GRANARY_MAP, 11),
  deadline: wild(DEADLINE_MAP, 11), cause: wild(CAUSE_MAP, 11), horizon: wild(HORIZON_MAP, 11),
  snowfall: wild(SNOWFALL_MAP, 11), firelight: wild(FIRELIGHT_MAP, 11), boiler: wild(BOILER_MAP, 11), thinice: wild(THINICE_MAP, 11),
  hatchery: wild(HATCHERY_MAP, 11), sunwell: wild(SUNWELL_MAP, 11), laststove: wild(LASTSTOVE_MAP, 11),
};

export { MAP_IDS, SKIRMISH_MAPS } from './map-ids';

/** A map id from a URL parameter, the dunes when it is none. */
export const mapFrom = (raw: string | null): MapId => MAP_IDS.find((id) => id === raw) ?? 'dunes';
