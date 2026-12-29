import type { UiKey } from '../../i18n/ui-en';
import type { Difficulty, HiveParams } from './difficulty';
import type { PackParams } from './difficulty-packs';
import type { StewardParams } from './difficulty-stewards';
import type { MapId } from './match-map';
import type { BuildingKind, UnitKind } from './match-kinds';
import type { ResearchKind } from './research';

// The shape of a COMMAND campaign mission (docs 173, 226): where it is played, what the commander starts with and may
// make, how the enemy is tamed, and the objectives that win it and earn its stars.

export type MissionId =
  | 'c1m1' | 'c1m2' | 'c1m3' | 'c1m4' | 'c1m5' | 'c1m6'
  | 'c2m1' | 'c2m2' | 'c2m3' | 'c2m4' | 'c2m5' | 'c2m6';

/** The campaign's worlds by number: the desert, the jungle (doc 226). */
export type WorldNo = 1 | 2;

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
  | { type: 'noLoss'; what: LossKind }
  | { type: 'within' };

/** An objective and its text (`{min}` is filled in for `hold` and `within`, `{n}` for `burn`). */
export type Objective = ObjectiveRule & { text: UiKey };

/** The family's difficulty table, tuned for the mission (the table of the difficulty picked goes in, and the
 * difficulty, for a tune that eases only the lower ones — doc 179). */
export type EnemyTune =
  | { family: 'warpack'; tune: (p: PackParams, d: Difficulty) => PackParams }
  | { family: 'steward'; tune: (p: StewardParams, d: Difficulty) => StewardParams }
  | { family: 'swarm'; tune: (p: HiveParams, d: Difficulty) => HiveParams };

export interface MissionStart {
  /** The minerals at the start, when not the map's. */
  minerals?: number;
  /** Side-0 buildings already standing (top-left cell). */
  buildings?: readonly { kind: BuildingKind; cx: number; cy: number }[];
  /** Side-0 units already there. */
  units?: readonly { kind: UnitKind; x: number; y: number }[];
}

export interface Mission {
  id: MissionId;
  world: WorldNo;
  number: number;
  map: MapId;
  enemy: EnemyTune;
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
