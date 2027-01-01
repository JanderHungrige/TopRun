import type { Difficulty } from '../../data/rts/difficulty';
import type { Family } from '../../data/rts/families';
import type { MapId } from '../../data/rts/match-map';
import { ALLY_MAPS } from '../../data/rts/map-ids';
import { MAPS } from '../../data/rts/maps';
import type { Route } from '../state';

// The free skirmish's choice (doc 190): a map, an enemy family — two allied ones on a map with a second start (doc 261) —
// and a difficulty, picked on the campaign map.

export interface SkirmishChoice {
  map: MapId;
  family: Family;
  /** A second family allied with the first, only on a map with room for it; the two always in SKIRMISH_FAMILIES' order. */
  ally: Family | null;
  level: Difficulty;
}

export type SkirmishRoute = Extract<Route, { to: 'commandSkirmish' }>;

/** The enemies in the order the panel lists them: the desert's two families first, as the campaign meets them. */
export const SKIRMISH_FAMILIES: readonly Family[] = ['warpack', 'steward', 'swarm', 'hewer'];

/** The enemies a map can bring: the Ice Hewers only where there is winter (doc 274). */
export const familiesOn = (map: MapId): readonly Family[] => SKIRMISH_FAMILIES.filter((f) => f !== 'hewer' || MAPS[map].world === 'winter');

/** The first choice: the dunes and the Warpacks, at the pilot's campaign difficulty. */
export const defaultChoice = (level: Difficulty): SkirmishChoice => ({ map: 'dunes', family: 'warpack', ally: null, level });

/** Whether a map has room for two enemies. */
export const takesTwo = (map: MapId): boolean => ALLY_MAPS.includes(map);

/** The choice with these enemies, in their fixed order: the order of tapping does not matter. */
function against(c: SkirmishChoice, families: readonly Family[]): SkirmishChoice {
  const [family, ally] = SKIRMISH_FAMILIES.filter((f) => families.includes(f));
  return { ...c, family: family ?? c.family, ally: ally ?? null };
}

/** The choice on another map: a second enemy stays only where there is room for it, and each only where it lives. */
export function onMap(c: SkirmishChoice, map: MapId): SkirmishChoice {
  const here = [c.family, c.ally].filter((f): f is Family => f !== null && familiesOn(map).includes(f));
  return { ...c, map, family: here[0] ?? 'warpack', ally: takesTwo(map) ? (here[1] ?? null) : null };
}

/** A tap on an enemy: it takes the other's place, or — where the map has room for two — joins it; a tap on one of two takes
 * it off again, never the last. */
export function tapFamily(c: SkirmishChoice, f: Family): SkirmishChoice {
  if (!familiesOn(c.map).includes(f)) return c;
  if (!takesTwo(c.map)) return { ...c, family: f, ally: null };
  if (c.ally === null) return f === c.family ? c : against(c, [c.family, f]);
  const both = [c.family, c.ally];
  return against(c, both.includes(f) ? both.filter((x) => x !== f) : [c.family, f]);
}

const PAIRS: readonly (readonly [Family, Family])[] = SKIRMISH_FAMILIES.flatMap((a, i) => SKIRMISH_FAMILIES.slice(i + 1).map((b) => [a, b] as const));

/** Every pair of families a map can bring: none without room for two. */
export const pairsOn = (map: MapId): readonly (readonly [Family, Family])[] =>
  (takesTwo(map) ? PAIRS.filter((p) => p.every((f) => familiesOn(map).includes(f))) : []);

/** The route that opens the skirmish. */
export const skirmishRoute = (c: SkirmishChoice): SkirmishRoute =>
  ({ to: 'commandSkirmish', map: c.map, family: c.family, ...(c.ally ? { ally: c.ally } : {}), level: c.level });

/** The next item of a list after `current` (or before it), wrapping round. */
export function cycle<T>(list: readonly T[], current: T, dir: -1 | 1): T {
  const i = list.indexOf(current);
  return list[(i + dir + list.length) % list.length] ?? current;
}
