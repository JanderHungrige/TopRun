import type { World } from '../../data/rts/match-map';
import { crewOfBuilding, crewOfUnit, type CrewId } from '../../data/rts/field-crew';
import { BUILDINGS, UNITS, type BuildingKind, type UnitKind } from '../../data/rts/match-kinds';
import { BARKS, type BarkText } from '../../i18n/barks';
import { isBuilding, isUnit, type Building, type Match, type Unit } from './match';

// Who answers when something is picked or sent, and what (docs 233, 245), pure: a person for each unit type and for the
// base; every third answer is the world's, the others the topic's own lines in turn.

export type BarkKey = BarkText;
/** Seconds before the same person writes again, and before another one may break in; the radio's babble comes every time. */
export const BARK_EVERY = 8;
export const HANDOVER = 0.8;
/** Below this share of its health a unit says so now and then. */
export const HURT = 0.4;

export interface Topic {
  who: CrewId;
  /** Its own lines, said in turn. */
  lines: readonly BarkKey[];
  /** The world's lines that come in between: the troops' or the staff's. */
  staff: boolean;
}

const WORLD_LINES: Readonly<Record<World, { troops: readonly BarkKey[]; staff: readonly BarkKey[] }>> = {
  desert: { troops: lines('desert'), staff: lines('staffDesert') },
  jungle: { troops: lines('jungle'), staff: lines('staffJungle') },
  steppe: { troops: lines('steppe'), staff: lines('staffSteppe') },
  winter: { troops: lines('winter'), staff: lines('staffWinter') },
};

/** Every line of a name with a number behind it: hq1, hq2, … */
function lines(name: string): readonly BarkKey[] {
  return (Object.keys(BARKS.en) as BarkKey[]).filter((k) => k.replace(/\d+$/, '') === name);
}

/** Fences, walls, gates, sandbags, trenches and nets share their lines. */
const lineName = (kind: BuildingKind): string => (lines(kind).length > 0 ? kind : 'line');

export function unitTopic(kind: UnitKind, hurt = false): Topic | null {
  const who = crewOfUnit(kind);
  return who && { who, lines: hurt ? [...lines(kind), ...lines('hurt')] : lines(kind), staff: false };
}

export function buildingTopic(kind: BuildingKind, state: 'fine' | 'site' | 'dark' = 'fine'): Topic | null {
  const who = crewOfBuilding(kind);
  return who && { who, lines: lines(state === 'fine' ? lineName(kind) : state), staff: true };
}

function ofBuilding(m: Match, b: Building): Topic | null {
  if (!b.done) return buildingTopic(b.kind, 'site');
  return buildingTopic(b.kind, BUILDINGS[b.kind].powered && m.share[0] < 1 ? 'dark' : 'fine');
}

function ofUnits(units: readonly Unit[]): Topic | null {
  const one = units[0];
  if (!one) return null;
  if (units.some((u) => u.kind !== one.kind)) return { who: 'jonas', lines: lines('mixed'), staff: false };
  return unitTopic(one.kind, one.hp < UNITS[one.kind].hp * HURT);
}

/** Who answers for this selection, and about what; null when nobody of ours is picked. */
export function topicOf(m: Match, ids: readonly number[]): Topic | null {
  const things = ids.map((id) => m.byId.get(id)).filter((x) => x !== undefined && 'side' in x && x.side === 0);
  const units = things.filter(isUnit);
  if (units.length > 0) return ofUnits(units);
  const b = things.find(isBuilding);
  return b ? ofBuilding(m, b) : null;
}

/** Where somebody's count of answers may begin: with any of the first four own lines. */
export const FIRST_ANSWERS = [0, 1, 3, 4] as const;

/** Somebody's `n`th answer; `all`: how many everybody has given, so no two people say the same line of the world's. */
export function lineFor(topic: Topic, world: World, n: number, all: number): BarkKey | null {
  const pool = WORLD_LINES[world][topic.staff ? 'staff' : 'troops'];
  if (n % 3 === 2) return pool[all % pool.length] ?? null;
  return topic.lines[(n - Math.floor(n / 3)) % topic.lines.length] ?? null;
}

/** Whether `who` may write an answer now: somebody new almost at once, the same person after a while. */
export const mayWrite = (last: { who: CrewId; at: number } | null, who: CrewId, now: number): boolean =>
  !last || now - last.at >= (last.who === who ? BARK_EVERY : HANDOVER);
