import { SKIRMISH_MAP, type MapId, type MatchMap } from './match-map';
import { SALTPAN_MAP } from './saltpan-map';

// Every map of the skirmish (doc 165): the dunes (the wave-2 desert map, the Warpacks') and the salt pan (the
// Stewards'). A map names the family that holds it; the campaign's missions will each be one.

export const MAPS: Readonly<Record<MapId, MatchMap>> = { dunes: SKIRMISH_MAP, saltpan: SALTPAN_MAP };
export const MAP_IDS = Object.keys(MAPS) as MapId[];

/** A map id from a URL parameter, the dunes when it is none. */
export const mapFrom = (raw: string | null): MapId => MAP_IDS.find((id) => id === raw) ?? 'dunes';
