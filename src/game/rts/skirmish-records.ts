import { DIFFICULTIES, type Difficulty } from '../../data/rts/difficulty';
import type { Family } from '../../data/rts/families';
import { SKIRMISH_MAPS } from '../../data/rts/map-ids';
import type { MapId } from '../../data/rts/match-map';
import { PAIRS, SKIRMISH_FAMILIES, takesTwo, type SkirmishChoice } from './skirmish';

// The skirmish's records (doc 232), pure: the best winning time for each map, family and difficulty, the hardest
// difficulty a pair was beaten on (its medal), and how many pairs are beaten. Kept in the pilot's COMMAND save.

/** `map:family:difficulty` → seconds (`map:family+ally:difficulty` against two). */
export type SkirmishRecords = Readonly<Record<string, number>>;

const keyOf = (c: SkirmishChoice): string => `${c.map}:${c.family}${c.ally ? `+${c.ally}` : ''}:${c.level}`;

/** Every enemy a map can bring: the families alone, and the allied pairs where there is room for two (doc 261). */
const foesOf = (map: MapId): { family: Family; ally: Family | null }[] => [
  ...SKIRMISH_FAMILIES.map((family) => ({ family, ally: null })), ...(takesTwo(map) ? PAIRS.map(([family, ally]) => ({ family, ally })) : []),
];

export const recordOf = (r: SkirmishRecords, c: SkirmishChoice): number | null => r[keyOf(c)] ?? null;

/** The records after a win in `seconds`, and whether it is a new best (a first win is one). */
export function noteWin(r: SkirmishRecords, c: SkirmishChoice, seconds: number): { records: SkirmishRecords; best: boolean } {
  const t = Math.max(1, Math.round(seconds));
  const old = recordOf(r, c);
  if (old !== null && old <= t) return { records: r, best: false };
  return { records: { ...r, [keyOf(c)]: t }, best: true };
}

/** The hardest difficulty this map and family were beaten on. */
export function medalOf(r: SkirmishRecords, map: MapId, family: Family, ally: Family | null = null): Difficulty | null {
  const won = DIFFICULTIES.filter((level) => recordOf(r, { map, family, ally, level }) !== null);
  return won[won.length - 1] ?? null;
}

/** The pairs of map and family beaten on any difficulty, of all of them. */
export function beaten(r: SkirmishRecords): { n: number; of: number } {
  const pairs = SKIRMISH_MAPS.flatMap((map) => foesOf(map).map((f) => medalOf(r, map, f.family, f.ally)));
  return { n: pairs.filter((x) => x !== null).length, of: pairs.length };
}

/** Reads saved records: only known pairs with a whole, positive time. */
export function parseRecords(v: unknown): SkirmishRecords {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return {};
  const out: Record<string, number> = {};
  for (const map of SKIRMISH_MAPS) {
    for (const foes of foesOf(map)) {
      for (const level of DIFFICULTIES) {
        const k = keyOf({ map, ...foes, level });
        const n = (v as Record<string, unknown>)[k];
        if (typeof n === 'number' && Number.isInteger(n) && n > 0) out[k] = n;
      }
    }
  }
  return out;
}
