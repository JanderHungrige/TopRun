import type { UiKey } from '../../i18n/ui-en';
import type { Difficulty, HiveParams } from './difficulty';
import type { PackParams } from './difficulty-packs';
import type { HewerParams } from './difficulty-hewers';
import type { StewardParams } from './difficulty-stewards';
import type { MapId } from './match-map';
import type { BuildingKind, UnitKind } from './match-kinds';
import type { ResearchKind } from './research';

// The shape of a COMMAND campaign mission (docs 173, 226): where it is played, what the commander starts with and may
// make, how the enemy is tamed, and the objectives that win it and earn its stars.

export type MissionId =
  | 'c1m1' | 'c1m2' | 'c1m3' | 'c1m4' | 'c1m5' | 'c1m6'
  | 'c2m1' | 'c2m2' | 'c2m3' | 'c2m4' | 'c2m5' | 'c2m6'
  | 'c3m1' | 'c3m2' | 'c3m3' | 'c3m4' | 'c3m5' | 'c3m6'
  | 'c4m1' | 'c4m2' | 'c4m3' | 'c4m4' | 'c4m5' | 'c4m6' | 'c4x1';

/** The campaign's worlds by number: the desert, the jungle (doc 226), the steppe (doc 264), the winter (doc 271). */
export type WorldNo = 1 | 2 | 3 | 4;

/** A kind the campaign unlocks: a building, a unit or a research. */
export type Unlock = BuildingKind | UnitKind | ResearchKind;

/** What side 0 must not lose for a `noLoss` bonus. */
export type LossKind = 'squads' | 'buildings' | 'vehicles';

export type ObjectiveRule =
  | { type: 'build'; kind: BuildingKind; count: number }
  | { type: 'train'; kind: UnitKind; count: number }
  | { type: 'destroy'; kind: BuildingKind | 'main'; count: number }
  | { type: 'kill'; kind: UnitKind; count: number }
  | { type: 'hold'; seconds: number }
  | { type: 'burn'; count: number }
  /** Our cut-off outpost is reached (doc 262). */
  | { type: 'reach' }
  /** The outpost's core still stands; losing it loses the mission. */
  | { type: 'keep' }
  /** A heat plant of ours burns; out for too long loses the mission (doc 271). */
  | { type: 'stove' }
  /** The Stewards' sources of light put out: spires and beacons. */
  | { type: 'lights'; count: number }
  /** At most this many frozen nests woken, and own buildings burnt for heat. */
  | { type: 'letSleep'; most: number }
  | { type: 'burnt'; most: number }
  | { type: 'noLoss'; what: LossKind; most?: number }
  | { type: 'within' };

/** An objective and its text (`{min}` is filled in for `hold` and `within`, `{n}` for a count or a limit). */
export type Objective = ObjectiveRule & { text: UiKey };

/** The family's difficulty table, tuned for the mission (the table of the difficulty picked goes in, and the
 * difficulty, for a tune that eases only the lower ones — doc 179). */
export type EnemyTune =
  | { family: 'warpack'; tune: (p: PackParams, d: Difficulty) => PackParams }
  | { family: 'steward'; tune: (p: StewardParams, d: Difficulty) => StewardParams }
  | { family: 'swarm'; tune: (p: HiveParams, d: Difficulty) => HiveParams }
  | { family: 'hewer'; tune: (p: HewerParams, d: Difficulty) => HewerParams };

export interface MissionStart {
  /** The minerals and the fuel at the start, when not the map's. */
  minerals?: number;
  fuel?: number;
  /** Side-0 buildings already standing (top-left cell). */
  buildings?: readonly { kind: BuildingKind; cx: number; cy: number }[];
  /** Side-0 units already there. */
  units?: readonly { kind: UnitKind; x: number; y: number }[];
}

/** A base of ours that is cut off (doc 262): its core and what stands and holds out round it, and what it has saved up. */
export interface Outpost {
  core: { kind: BuildingKind; cx: number; cy: number };
  buildings: readonly { kind: BuildingKind; cx: number; cy: number }[];
  units: readonly { kind: UnitKind; x: number; y: number }[];
  minerals: number;
  fuel: number;
  /** Who has to come to its gate, when not anybody armed (doc 271), and that the enemy leaves it alone. */
  by?: UnitKind;
  quiet?: boolean;
}

/** A winter mission's own air (doc 271): its degrees, when not the map's, what it loses a minute, and a command post whose boiler is out. */
export interface ColdStart {
  degrees?: number;
  fall?: number;
  boilerOut?: boolean;
}

export interface Mission {
  id: MissionId;
  world: WorldNo;
  number: number;
  map: MapId;
  enemy: EnemyTune;
  /** A second family allied with the first, at the map's second start (doc 261). */
  ally?: EnemyTune;
  outpost?: Outpost;
  cold?: ColdStart;
  /** Nobody has to play it (doc 271): open once mission `after` has a star, counted in no number, with its own kit only. */
  extra?: { after: number };
  /** What the enemy has standing already, besides its main building and workers (doc 264): its guard and pickets. A unit that
   * `stays` is no wave's and nobody's to command: it fights what comes near it (doc 271). */
  guard?: { minerals?: number; buildings?: readonly { kind: BuildingKind; cx: number; cy: number }[]; units?: readonly { kind: UnitKind; x: number; y: number; stays?: true }[] };
  start: MissionStart;
  /** What this mission adds to what the missions before it unlocked. */
  unlocks: readonly Unlock[];
  goals: readonly Objective[];
  bonus: readonly [Objective, Objective];
  /** Seconds for a `within` bonus on Normal. */
  par: number;
  name: UiKey;
  brief: UiKey;
}
