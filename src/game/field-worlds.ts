import type { World } from '../data/rts/match-map';
import type { MissionId, WorldNo } from '../data/rts/mission-types';
import { MISSIONS as FIELD_MISSIONS, missionOf } from '../data/rts/missions';
import { ALL_MISSIONS } from '../data/missions';
import { CAMPAIGN_IDS, type CampaignId } from '../data/types';
import { commandWorldWon, type CommandSave } from './command-save';
import { mapOpen } from './progress';
import type { SaveData } from './save';

// The Ground Command's worlds as the campaign's next maps (doc 253), pure: the desert is world 8, the jungle world 9, the
// steppe world 10 (doc 264), the winter world 11 (doc 271), each opened by the world before and numbered on from its last mission. Inside COMMAND they
// keep their own count (1, 2, 3, 4).

export type FieldWorld = 8 | 9 | 10 | 11;
/** Every world on the globe, in order. */
export type WorldId = CampaignId | FieldWorld;
export const FIELD_WORLDS: readonly FieldWorld[] = Object.freeze([8, 9, 10, 11] as const);
export const WORLD_IDS: readonly WorldId[] = Object.freeze([...CAMPAIGN_IDS, ...FIELD_WORLDS]);

const FIELD_NO: Readonly<Record<FieldWorld, WorldNo>> = { 8: 1, 9: 2, 10: 3, 11: 4 };
const WORLD_OF: Readonly<Record<WorldNo, FieldWorld>> = { 1: 8, 2: 9, 3: 10, 4: 11 };
const LAND_OF: Readonly<Record<WorldNo, World>> = { 1: 'desert', 2: 'jungle', 3: 'steppe', 4: 'winter' };
export const isFieldWorld = (w: WorldId): w is FieldWorld => w === 8 || w === 9 || w === 10 || w === 11;
/** COMMAND's own number of a field world, and back. */
export const fieldNo = (w: FieldWorld): WorldNo => FIELD_NO[w];
export const worldIdOf = (no: WorldNo): FieldWorld => WORLD_OF[no];
/** The land a field world is fought on: its maps', its art's and its camouflage's name. */
export const landOf = (no: WorldNo): World => LAND_OF[no];

const numberedBefore = (world: WorldNo): number => FIELD_MISSIONS.filter((m) => m.world < world && !m.extra).length;
/** A field mission's number in the whole campaign: 211 is the desert's first. */
export const missionNumber = (id: MissionId): number => ALL_MISSIONS.length + numberedBefore(missionOf(id).world) + missionOf(id).number;
/** How it is shown: its number, or E for one that nobody has to play (doc 271). */
export const missionLabel = (id: MissionId): string => (missionOf(id).extra ? 'E' : String(missionNumber(id)));

/** The mission that opens a field world: the last one of the world before. */
export const opensAfter = (w: FieldWorld): number => ALL_MISSIONS.length + numberedBefore(fieldNo(w));

const lastFlown = ALL_MISSIONS[ALL_MISSIONS.length - 1];
/** The steppe's finale is won. */
const flownOut = (save: SaveData): boolean => lastFlown !== undefined && lastFlown.id in save.progress;
/** A pilot who had begun the Ground Command while it stood apart keeps it. */
const begun = (c: CommandSave): boolean => c.opened || Object.keys(c.stars).length > 0;

/** Whether a world is open: the flown ones as ever, the desert after the steppe's finale, the jungle after the desert. */
export function worldOpen(save: SaveData, w: WorldId): boolean {
  if (!isFieldWorld(w)) return mapOpen(save, w);
  if (save.admin) return true;
  return w === 8 ? flownOut(save) || begun(save.command) : commandWorldWon(save.command, fieldNo(w) - 1);
}

/** The newest open world is a field world: the campaign map opens there. A pilot who only keeps it early still flies; the
 * admin starts at the first mission not yet cleared. */
export const onFieldNow = (save: SaveData): boolean =>
  (save.admin ? ALL_MISSIONS.every((m) => m.id in save.progress) : flownOut(save));
