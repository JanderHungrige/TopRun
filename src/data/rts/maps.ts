import { FLATS_MAP, LANDING_MAP, PASS_MAP, VENTS_MAP } from './campaign-maps';
import { SKIRMISH_MAP, type MapId, type MatchMap } from './match-map';
import { MESAS_MAP } from './mesas-map';
import { SALTPAN_MAP } from './saltpan-map';

// Every map (docs 165, 174, 187): the dunes (the wave-2 desert map, the Warpacks'), the salt pan (the Stewards') and the
// mesas (the Swarm's) of the skirmish, and the campaign's own four. A map names the family that holds it; each mission
// is played on one.

export const MAPS: Readonly<Record<MapId, MatchMap>> = {
  dunes: SKIRMISH_MAP, saltpan: SALTPAN_MAP, landing: LANDING_MAP, pass: PASS_MAP, vents: VENTS_MAP, flats: FLATS_MAP,
  mesas: MESAS_MAP,
};
export const MAP_IDS = Object.keys(MAPS) as MapId[];

/** A map id from a URL parameter, the dunes when it is none. */
export const mapFrom = (raw: string | null): MapId => MAP_IDS.find((id) => id === raw) ?? 'dunes';
