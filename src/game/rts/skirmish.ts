import type { Difficulty } from '../../data/rts/difficulty';
import type { Family } from '../../data/rts/families';
import type { MapId } from '../../data/rts/match-map';
import type { Route } from '../state';

// The free skirmish's choice (doc 190): a map, an enemy family and a difficulty, picked on the campaign map.

export interface SkirmishChoice {
  map: MapId;
  family: Family;
  level: Difficulty;
}

export type SkirmishRoute = Extract<Route, { to: 'commandSkirmish' }>;

/** The enemies in the order the panel lists them: the desert's two families first, as the campaign meets them. */
export const SKIRMISH_FAMILIES: readonly Family[] = ['warpack', 'steward', 'swarm'];

/** The first choice: the dunes and the Warpacks, at the pilot's campaign difficulty. */
export const defaultChoice = (level: Difficulty): SkirmishChoice => ({ map: 'dunes', family: 'warpack', level });

/** The route that opens the skirmish. */
export const skirmishRoute = (c: SkirmishChoice): SkirmishRoute => ({ to: 'commandSkirmish', map: c.map, family: c.family, level: c.level });

/** The next item of a list after `current` (or before it), wrapping round. */
export function cycle<T>(list: readonly T[], current: T, dir: -1 | 1): T {
  const i = list.indexOf(current);
  return list[(i + dir + list.length) % list.length] ?? current;
}
