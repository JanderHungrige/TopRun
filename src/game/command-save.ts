import { CAMO_SCHEMES, WORLD_CAMO } from '../data/rts/camo';
import { DIFFICULTIES, type Difficulty } from '../data/rts/difficulty';
import type { World } from '../data/rts/match-map';
import type { MissionId } from '../data/rts/mission-types';
import { MISSION_IDS, MISSIONS, missionOf } from '../data/rts/missions';
import { RULES_VERSION } from '../data/rts/rules-version';
import { REEL_IDS, type ReelId } from '../data/rts/reels';
import { doctrineIdOf, DOCTRINES, type DoctrineId } from '../data/rts/doctrines';
import type { Command } from './rts/match-orders';
import { parseRecords, type SkirmishRecords } from './rts/skirmish-records';
import type { SaveData } from './save';

// The pilot's COMMAND campaign (doc 175): the difficulty picked at the world's start, the camo scheme, the best stars
// per mission, the opening seen, and a mission left half-way (a seed and a command log, replayed to continue). Pure.

/** A player command or a difficulty change, with the tick it came at. */
export type PlayEntry = { t: number; c: Command } | { t: number; d: Difficulty };

export interface MissionPlay {
  /** The rules it was played under (doc 231): a play from other rules is dropped. */
  rules: number;
  mission: MissionId;
  seed: number;
  difficulty: Difficulty;
  /** The doctrine it was started with (doc 234). */
  doctrine: DoctrineId | null;
  log: PlayEntry[];
  /** How far it was played, and a checksum of the match there (`matchCheck`). */
  tick: number;
  check: number;
}

export interface CommandSave {
  difficulty: Difficulty | null;
  /** The scheme the pilot picked; it counts once `camoPicked` is true, else the troops wear their world's own (`wornCamo`). */
  camo: string;
  camoPicked: boolean;
  /** The doctrine that goes on the next mission (doc 234). */
  doctrine: DoctrineId | null;
  stars: Partial<Record<MissionId, number>>;
  opened: boolean;
  play: MissionPlay | null;
  /** The Frontier Reels seen (doc 221): each plays once by itself, then from Camp Promise's billboard. */
  reels: ReelId[];
  /** The skirmish's best times (doc 232). */
  records: SkirmishRecords;
  /** The admin pilot's view (doc 47): every mission and camo open. Runtime only — never parsed, never stored. */
  admin?: boolean;
}

export const freshCommand = (): CommandSave => ({
  difficulty: null, camo: 'desert', camoPicked: false, doctrine: null, stars: {}, opened: false, play: null, reels: [], records: {},
});

/** The star total that opens each camo scheme (owner: three open, four by stars). */
export const CAMO_AT: Readonly<Record<string, number>> = { desert: 0, sand: 0, olive: 0, steppe: 3, jungle: 6, urban: 10, winter: 14 };

export const commandStars = (c: CommandSave): number => MISSION_IDS.reduce((n, id) => n + (c.stars[id] ?? 0), 0);

export const camoOpen = (c: CommandSave, id: string): boolean =>
  Object.hasOwn(CAMO_AT, id) && (c.admin === true || commandStars(c) >= (CAMO_AT[id] ?? Infinity));

/** The camo schemes the stars between two saves opened (the debrief names them, doc 176). */
export const camoOpened = (before: CommandSave, after: CommandSave): string[] =>
  CAMO_SCHEMES.map((s) => s.id).filter((id) => camoOpen(after, id) && !camoOpen(before, id));

/** The scheme picked, when it is open; otherwise nothing changes. */
export const pickCamo = (c: CommandSave, id: string): CommandSave => (camoOpen(c, id) ? { ...c, camo: id, camoPicked: true } : c);

/** Back to the world's own cloth: nothing picked. */
export const unpickCamo = (c: CommandSave): CommandSave => ({ ...c, camo: 'desert', camoPicked: false });

/** The scheme the troops wear in a world: the pilot's pick, else the world's own. */
export const wornCamo = (c: CommandSave, world: World): string => (c.camoPicked ? c.camo : WORLD_CAMO[world]);

/** Whether the stars so far have opened a doctrine (doc 234). */
export const doctrineOpen = (c: CommandSave, id: DoctrineId): boolean =>
  c.admin === true || commandStars(c) >= (DOCTRINES.find((d) => d.id === id)?.stars ?? Infinity);

/** The doctrines the stars between two saves opened (the debrief names them). */
export const doctrinesOpened = (before: CommandSave, after: CommandSave): DoctrineId[] =>
  DOCTRINES.map((d) => d.id).filter((id) => doctrineOpen(after, id) && !doctrineOpen(before, id));

/** The doctrine picked, when it is open (null: none); otherwise nothing changes. */
export const pickDoctrine = (c: CommandSave, id: DoctrineId | null): CommandSave =>
  (id === null || doctrineOpen(c, id) ? { ...c, doctrine: id } : c);

/** The desert's mission 1 is always open; a later world's first once the world before is won (doc 226); every other
 * one once the one before it has a star; every one for the admin. */
export function missionOpen(c: CommandSave, id: MissionId): boolean {
  if (c.admin) return true;
  const m = missionOf(id);
  if (m.number === 1) return m.world === 1 || commandWorldWon(c, m.world - 1);
  const before = MISSIONS.find((x) => x.world === m.world && x.number === m.number - 1);
  return !before || (c.stars[before.id] ?? 0) >= 1;
}

/** The first open mission without stars, else the last open one. */
export function nextMission(c: CommandSave): MissionId {
  const open = MISSION_IDS.filter((id) => missionOpen(c, id));
  return open.find((id) => !c.stars[id]) ?? open[open.length - 1] ?? 'c1m1';
}

/** Every mission of the Ground Command's world `world` has a star: the world is won (docs 221, 222). */
export const commandWorldWon = (c: CommandSave, world: number): boolean => {
  const list = MISSIONS.filter((m) => m.world === world);
  return list.length > 0 && list.every((m) => (c.stars[m.id] ?? 0) >= 1);
};

/** A finished mission: the best stars are kept, the play is over. */
export function recordResult(c: CommandSave, id: MissionId, stars: number): CommandSave {
  const best = Math.max(c.stars[id] ?? 0, Math.min(3, Math.max(0, Math.round(stars))));
  return { ...c, stars: best > 0 ? { ...c.stars, [id]: best } : c.stars, play: null };
}

/** The cloud copy leaves a mission in progress out: its log may outgrow the cloud's 40 KB (doc 34). */
export const cloudCopy = (save: SaveData): SaveData => (save.command.play ? { ...save, command: { ...save.command, play: null } } : save);

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isTick = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;
const difficultyOf = (v: unknown): Difficulty | null => DIFFICULTIES.find((d) => d === v) ?? null;
const missionIdOf = (v: unknown): MissionId | null => MISSION_IDS.find((id) => id === v) ?? null;

function parseEntry(v: unknown): PlayEntry | null {
  if (!isRecord(v) || !isTick(v.t)) return null;
  const d = difficultyOf(v.d);
  if (d) return { t: v.t, d };
  return isRecord(v.c) && typeof v.c.type === 'string' ? { t: v.t, c: v.c as unknown as Command } : null;
}

/** A saved play; any bad part drops it (the mission then starts again). */
export function parsePlay(v: unknown): MissionPlay | null {
  if (!isRecord(v) || !Array.isArray(v.log) || v.rules !== RULES_VERSION) return null;
  const mission = missionIdOf(v.mission);
  const difficulty = difficultyOf(v.difficulty);
  if (!mission || !difficulty || !isTick(v.seed) || !isTick(v.tick) || typeof v.check !== 'number') return null;
  const log = v.log.map(parseEntry);
  if (log.some((e) => e === null)) return null;
  const doctrine = doctrineIdOf(v.doctrine);
  return { rules: RULES_VERSION, mission, seed: v.seed, difficulty, doctrine, log: log as PlayEntry[], tick: v.tick, check: v.check };
}

function parseStars(v: unknown): Partial<Record<MissionId, number>> {
  const out: Partial<Record<MissionId, number>> = {};
  if (!isRecord(v)) return out;
  for (const id of MISSION_IDS) {
    const n = v[id];
    if (typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 3) out[id] = n;
  }
  return out;
}

/** A saved scheme. Saves from before `camoPicked` hold `desert` for a pilot who never picked: that one is no pick. */
function parseCamo(c: CommandSave, v: Record<string, unknown>): CommandSave {
  const scheme = CAMO_SCHEMES.find((s) => s.id === v.camo);
  return scheme && (v.camoPicked === true || (v.camoPicked === undefined && scheme.id !== 'desert')) ? pickCamo(c, scheme.id) : c;
}

export function parseCommand(v: unknown): CommandSave {
  if (!isRecord(v)) return freshCommand();
  const stars = parseStars(v.stars);
  const reels = Array.isArray(v.reels) ? REEL_IDS.filter((r) => (v.reels as unknown[]).includes(r)) : [];
  const base: CommandSave = {
    ...freshCommand(), difficulty: difficultyOf(v.difficulty), stars, opened: v.opened === true, play: parsePlay(v.play), reels,
    records: parseRecords(v.records),
  };
  return pickDoctrine(parseCamo(base, v), doctrineIdOf(v.doctrine));
}
