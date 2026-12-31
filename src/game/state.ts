import type { AudioEngine } from '../core/audio';
import type { Viewport } from '../core/canvas';
import type { Input } from '../core/input';
import type { LadderSync } from '../core/ladder-sync';
import type { Music } from '../core/music';
import type { MedalId } from '../data/medals';
import type { MinigameId } from '../data/minigames';
import type { CampaignId, MechId, MissionDef, MissionResult, TakeoffRating } from '../data/types';
import type { AvatarLook } from './avatar-look';
import type { PilotMatch } from './ladder-cloud';
import type { AvatarId, CreateResult, ImportResult, Profile } from './profiles';
import type { SaveData } from './save';
import type { Settings } from './settings';
import type { Kit } from './kit';
import type { BaseLight } from './base-light';
import type { MissionId, WorldNo } from '../data/rts/mission-types';
import type { Difficulty } from '../data/rts/difficulty';
import type { Family } from '../data/rts/families';
import type { MapId } from '../data/rts/match-map';
import type { ReelId } from '../data/rts/reels';
import type { CeremonySet } from './ceremony-stage';

/** NEW PILOT's unfinished form, kept while the avatar builder is open (doc 29): `pick` = chosen card (3 = own look). */
export interface NewPilotDraft { callsign: string; look: AvatarLook | null; pick: number }
/** Whose look the avatar builder edits (doc 29): a pilot being created (starting from `start`; CANCEL returns
 *  the draft unchanged), or an existing pilot. */
export type BuilderTarget = { kind: 'new'; draft: NewPilotDraft; start: AvatarLook } | { kind: 'pilot'; profileId: string };

export type Route =
  | { to: 'title' }
  | { to: 'pilots' }
  /** Back up / restore a pilot as text or a file (doc 08); BACK returns to `from`. */
  | { to: 'pilotCode'; from: 'pilots' | 'newPilot' }
  | { to: 'pilotLoad'; from: 'pilots' | 'newPilot' }
  | { to: 'newPilot'; draft?: NewPilotDraft }
  | { to: 'avatarBuilder'; target: BuilderTarget }
  | { to: 'joystick' }
  | { to: 'ladder' }
  | { to: 'map'; select?: string }
  | { to: 'hangar' }
  /** The ground base on the jungle planet (doc 82) and its lab (doc 83), from the jungle base's crew hut. */
  | { to: 'outpost' }
  | { to: 'lab' }
  /** A mech's camo painted by hand (doc 87); back to the mech bay. */
  | { to: 'paintShop'; mech: MechId }
  /** The home-base hangar (doc 30). */
  | { to: 'base' }
  /** The rec room: the off-duty minigame list behind the hangar's FUN MISSIONS area (doc 11). */
  | { to: 'recRoom' }
  | { to: 'locker' }
  | { to: 'photoWall' }
  /** The shared chalkboard under the ladder (doc 40). */
  | { to: 'chalkboard' }
  | { to: 'offer'; id: MinigameId; isNew: boolean }
  | { to: 'minigame'; id: MinigameId; from: 'recRoom' | 'offer' }
  /** Medal ceremony (doc 25), then on to `then`. */
  /** `stage` picks the set (doc 222: the Ground Command's at Camp Promise); without it the pilot's home base's. */
  | { to: 'ceremony'; medals: MedalId[]; then: Route; stage?: CeremonySet }
  /** A world's celebration after its finale or from the hangar TV (doc 64). */
  | { to: 'celebration'; world: CampaignId; then: Route }
  /** Duke's welcome to a new world (doc 97). */
  | { to: 'intro'; world: CampaignId; then: Route }
  /** The hangar TV's tape shelf (doc 63). */
  | { to: 'tapes' }
  | { to: 'takeoff'; mission: MissionDef }
  | { to: 'mission'; mission: MissionDef; takeoff: TakeoffRating }
  | { to: 'debrief'; mission: MissionDef; result: MissionResult }
  /** The map of one of the Ground Command's worlds (docs 177, 253), a mission `select`ed for its briefing; one of its missions (doc 176); a free
   * skirmish picked there (doc 190). */
  | { to: 'command'; select?: MissionId; world?: WorldNo }
  | { to: 'commandMission'; mission: MissionId }
  | { to: 'commandSkirmish'; map: MapId; family: Family; ally?: Family; level: Difficulty }
  /** A field world's base: Camp Promise or Camp Patience (docs 220, 227), and a Frontier Reel played there or on its own (doc 221). */
  | { to: 'commandBase'; world: WorldNo }
  | { to: 'newsreel'; reel: ReelId; then: Route };

export interface GameContext {
  /** The ACTIVE pilot's progress (doc 08). */
  readonly save: SaveData;
  /** Device-wide settings shared by all pilots. */
  readonly settings: Settings;
  readonly profile: Profile | null;
  /** All pilots, most recently played first. */
  readonly profiles: readonly Profile[];
  readonly input: Input;
  readonly audio: AudioEngine;
  readonly music: Music;
  /** Keeps the active pilot's online ladder entry current (doc 28). */
  readonly ladder: LadderSync;
  /** Where DOM overlays (the callsign field) are placed over the canvas. */
  readonly dom: { host: HTMLElement; viewport: () => Viewport };
  /** Replaces the active pilot's save and persists the profile store. */
  setSave(next: SaveData): void;
  /** Which kit `save` shows (doc 49); the campaign map sets it for the map on show, routes set it otherwise. */
  setKit(kit: Kit): void;
  /** The map the pilot last looked at: the home base wears its look (doc 73). Runtime only. */
  readonly home: CampaignId;
  setHome(c: CampaignId): void;
  /** The carrier base's light (doc 91): day, evening or night, drawn anew after each mission of maps 1–2. Runtime only. */
  readonly baseLight: BaseLight;
  setBaseLight(light: BaseLight): void;
  /** Replaces the device settings, applies them (sound / music switches, volumes, language) and persists. */
  setSettings(next: Settings): void;
  createProfile(callsign: string, avatar: AvatarId): CreateResult;
  /** Adds or replaces a pilot restored from a pilot code (doc 08); it becomes active. */
  importProfile(profile: Profile): ImportResult;
  /** Adds or replaces a pilot loaded from the cloud by callsign (doc 34); it becomes active. */
  loadCloudPilot(match: PilotMatch, save: SaveData): ImportResult;
  selectProfile(id: string): void;
  deleteProfile(id: string): void;
  /** Rookie on or off for one pilot (doc 38); persists like setSave, without selecting the pilot. */
  setRookie(profileId: string, on: boolean): void;
  go(route: Route): void;
  /** Seconds since start, for UI animation. */
  readonly time: number;
}
