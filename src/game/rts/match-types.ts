import type { DoctrineId } from '../../data/rts/doctrines';
import type { BuildingKind, Side, UnitKind, Weapon } from '../../data/rts/match-kinds';
import type { Family } from '../../data/rts/families';
import type { MapId } from '../../data/rts/match-map';
import type { Levels, ResearchKind } from '../../data/rts/research';
import type { Rng } from '../../core/rng';
import type { FlowField, Grid } from './flow';
import type { Ground } from './terrain-types';
import type { BurnOrder, Charge, ChargeOrder, Mine, MinesOrder } from './raid-types';
import type { Patch, Vent, Wreck } from './ground-things';
import type { Beat } from './drums-types';
import type { Call } from './retarget';
import type { FieldReport } from './field-report';

export type { BurnOrder, Charge, ChargeOrder, Mine, MinesOrder } from './raid-types';
export type { Patch, Vent, Wreck, WreckLook } from './ground-things';
export type { Beat } from './drums-types';
export type { Brain, MatchOptions } from './match-options';

// The state of a Ground Command match (docs 123, 154, 161–170, 183, 195, 196): its things, orders, events and the match.
// match.ts changes it.

export type GatherPhase = 'go' | 'mine' | 'back';

/** What a side can make: a building, a unit or a research (the campaign's unlocks, doc 173). */
export type Makeable = BuildingKind | UnitKind | ResearchKind;

export type Order =
  | { type: 'idle' }
  | { type: 'stop' }
  | { type: 'move'; group: number; attack: boolean }
  | { type: 'attack'; target: number }
  | { type: 'gather'; patch: number; phase: GatherPhase; t: number }
  | { type: 'build'; kind: BuildingKind; cx: number; cy: number; site: number; paid: boolean }
  | { type: 'enter'; bunker: number }
  /** Holds a trench cell, or walks to it (doc 252). */
  | { type: 'man'; trench: number }
  | { type: 'repair'; target: number }
  | { type: 'retreat'; group: number; to: number }
  | { type: 'bridge'; bridge: number }
  | MinesOrder
  | ChargeOrder
  | BurnOrder;

/** A fallen Steward waiting in a renewal gate (doc 163): its kind and the seconds until it steps out. */
export interface Pod {
  kind: UnitKind;
  left: number;
}

export interface Unit {
  cat: 'unit';
  id: number;
  side: Side;
  kind: UnitKind;
  x: number;
  y: number;
  /** Where it was at the start of the tick (the scene draws between). */
  px: number;
  py: number;
  hp: number;
  hull: number;
  turret: number;
  order: Order;
  /** What it is fighting (0 = nothing), and whether that was ordered (else it found it). */
  target: number;
  chosen: boolean;
  cooldown: number;
  scan: number;
  hitBy: number;
  /** Seconds to its next look for a better target; it breaks a wall that shuts it out; it answers a call for help
   * (doc 230). */
  look: number;
  breach: boolean;
  helping: boolean;
  /** Where an idle unit stood before it went after something it found; it walks back there (doc 230). */
  post: { x: number; y: number } | null;
  /** What a worker carries home, and whether it is fuel (doc 133). */
  carry: number;
  carryFuel: boolean;
  /** Its slot in a group move, and the look test's arrival bookkeeping (doc 122). */
  sx: number;
  sy: number;
  /** It moved this tick (a moving unit takes most of a push). */
  moving: boolean;
  /** Driving back to its slot after being shoved off it. */
  back: boolean;
  best: number;
  stuck: number;
  home: boolean;
  /** Shots fired: the seed of its wear level (doc 121), with `born`, the match time it appeared (doc 132). */
  exp: number;
  born: number;
  /** The bunker it sits in (0 = outside, doc 129). */
  inside: number;
  /** A squad's damage dealt (its rank), and its reinforcing (doc 152): off, wanted, or waiting for money (warned
   * once); the piece being refilled, its seconds left and its health. */
  dealt: number;
  /** Enemies it finished off (doc 232). */
  kills: number;
  reinforce: 'off' | 'want' | 'broke';
  refill: number;
  refillHp: number;
  /** A broken squad's seconds of running, and the spot it runs from (doc 156). */
  fear: number;
  fearX: number;
  fearY: number;
  /** What is left of its shield, and the seconds since it was last hit (doc 161). */
  shield: number;
  calm: number;
  /** A caller's seconds until it can open the next rift (doc 163), a buggy's until its next flare (doc 169). */
  charge: number;
  /** What a healer heals now (0 = nothing, doc 168). */
  heals: number;
  /** Seconds it has stood still and held its fire, whether that hides it (doc 169), the ambush left (doc 183). */
  still: number;
  hidden: boolean;
  ambush: number;
  /** A second gun's time to its next shot (the Stomper's rocket pods, doc 170). */
  cooldown2: number;
  /** Seconds a harpoon's snare still holds it, and the harpooner that hit it last (doc 199). */
  snared: number;
  snaredBy: number;
}

/** A flare's light (doc 169): where it burns, for whom, and the seconds it has left. */
export interface Flare { side: Side; x: number; y: number; left: number }

export interface Building {
  cat: 'building';
  id: number;
  side: Side;
  kind: BuildingKind;
  /** Top-left cell and size in cells; x, y is the middle. */
  cx: number;
  cy: number;
  size: number;
  x: number;
  y: number;
  hp: number;
  done: boolean;
  progress: number;
  /** The tick an engineer last built on it (one engineer's worth a tick). */
  builtAt: number;
  queue: UnitKind[];
  training: boolean;
  trainLeft: number;
  /** Raised a supply event for the unit it waits for. */
  waiting: boolean;
  rally: { x: number; y: number; patch: number } | null;
  /** An armed building's gun (doc 129): time to the next shot, what it aims at, where its barrel points. */
  cooldown: number;
  target: number;
  aim: number;
  /** The research it runs (doc 134) and the time left. */
  research: ResearchKind | null;
  researchLeft: number;
  /** What is left of its shield, and the seconds since it was last hit (doc 161). */
  shield: number;
  calm: number;
  /** A rift's seconds left open (0 = it does not close by itself), the caller that opened it and the units it has
   * pulled through (doc 163). */
  life: number;
  link: number;
  pulled: number;
  /** A renewal gate's fallen, waiting (doc 163). */
  pods: Pod[];
}

export type Thing = Unit | Building | Patch | Vent | Wreck;
export type Target = Unit | Building;

export type Refusal = 'cost' | 'fuel' | 'locked' | 'place' | 'queue' | 'kind' | 'wait' | 'land';

export type MatchEvent =
  | { type: 'shot'; side: Side; look: Weapon['look']; x0: number; y0: number; x1: number; y1: number; n: number }
  | { type: 'death'; side: Side; kind: UnitKind | BuildingKind; x: number; y: number; building: boolean; size: number }
  | { type: 'built'; side: Side; kind: BuildingKind; id: number }
  | { type: 'trained'; side: Side; kind: UnitKind; id: number }
  | { type: 'researched'; side: Side; kind: ResearchKind; level: number }
  | { type: 'supply'; side: Side }
  | { type: 'lowPower'; side: Side }
  | { type: 'refused'; side: Side; reason: Refusal }
  /** Hit at home (a building, a worker, near its main building) or only troops in the field (doc 231). */
  | { type: 'attacked'; side: Side; x: number; y: number; base: boolean }
  /** A squad reached a rank (doc 232). */
  | { type: 'ranked'; side: Side; kind: UnitKind; x: number; y: number; rank: number }
  | { type: 'storm'; side: Side }
  | { type: 'broke'; side: Side; x: number; y: number; n: number }
  | { type: 'shield'; side: Side; x: number; y: number; broke: boolean }
  | { type: 'rift'; side: Side; x: number; y: number }
  | { type: 'riftClosed'; side: Side; x: number; y: number }
  | { type: 'stepped'; side: Side; x: number; y: number }
  | { type: 'renewed'; side: Side; kind: UnitKind; x: number; y: number }
  | { type: 'podsLost'; side: Side; x: number; y: number; n: number }
  | { type: 'healed'; side: Side; x: number; y: number }
  | { type: 'flare'; side: Side; x0: number; y0: number; x: number; y: number }
  | { type: 'bridge'; side: Side; x: number; y: number; up: boolean }
  | { type: 'mine'; side: Side; x: number; y: number }
  | { type: 'charge'; side: Side; x: number; y: number; blast: boolean }
  /** A cell of green catches fire, and burns out (doc 223); the side whose fire it is. */
  | { type: 'fire'; side: Side; x: number; y: number }
  | { type: 'burnt'; side: Side; x: number; y: number };

export interface Group {
  x: number;
  y: number;
  field: FlowField;
  /** The slowest member's speed: a group moves together. */
  speed: number;
}

export interface Match {
  cells: number;
  grid: Grid;
  tick: number;
  time: number;
  rng: Rng;
  units: Unit[];
  buildings: Building[];
  patches: Patch[];
  vents: Vent[];
  wrecks: Wreck[];
  byId: Map<number, Thing>;
  minerals: [number, number];
  fuel: [number, number];
  /** Each side's research levels (doc 134). */
  levels: [Levels, Levels];
  groups: Map<number, Group>;
  /** Flow fields by goal cell, oldest first; emptied whenever the grid changes. */
  fields: Map<number, FlowField>;
  nextId: number;
  /** Wrecks count down from −1 (doc 157), so they never shift the ids of units and buildings. */
  nextWreck: number;
  nextGroup: number;
  events: MatchEvent[];
  /** When each side was last told its base, and its troops in the field, are under attack. */
  warned: [number, number];
  warnedField: [number, number];
  stats: { trained: [number, number]; lost: [number, number] };
  /** The battle's record for the end screens (doc 232). */
  report: FieldReport;
  result: 'won' | 'lost' | null;
  /** Cells where the commander's infantry has cover: the share of ranged damage it takes (doc 129; 0 = none). */
  cover: Float32Array;
  /** Each side's power share this tick, and whether it was short at the last (doc 128). */
  share: [number, number];
  lowPower: [boolean, boolean];
  /** Fog of war (doc 139): on or off, each side's cells seen now and explored, and its remembered enemy buildings. */
  fog: boolean;
  seen: [Uint8Array, Uint8Array];
  explored: [Uint8Array, Uint8Array];
  memory: [Map<number, Building>, Map<number, Building>];
  /** Each side's mining factor (doc 141: the Brutal hive mines a quarter more). */
  income: [number, number];
  /** Path grids by lane (side, and side + 2 for striding units), made when first asked for after the grid changed
   * (docs 140, 170). */
  paths: (Grid | null)[];
  /** Side 1's enemy family (doc 154). */
  family: Family;
  /** The Warpacks' war cry (doc 156): the meter, the storm's seconds left, where the ringleaders stand this tick. */
  cry: { level: number; storm: number; leaders: { x: number; y: number }[] };
  /** The Stewards' glowing ground (doc 162): each cell's glow (lit at 128), the seconds a burnt cell stays dark, and
   * the lit cells at the last glow step. */
  glow: Uint8Array;
  scorch: Uint8Array;
  lit: number;
  /** The map it is played on (doc 165). */
  map: MapId;
  /** Flares burning (doc 169); the ground's height, water and bridges (docs 184, 185). */
  flares: Flare[];
  ground: Ground;
  /** Mines laid and charges burning (docs 195, 196). */
  mines: Mine[];
  charges: Charge[];
  /** Who is being hurt, for idle friends to help (doc 230). */
  calls: Call[];
  /** Where the drummers beat this tick (doc 199). */
  beats: Beat[];
  /** What side 0 may make in a campaign mission (doc 173); null in the skirmish. */
  allowed: ReadonlySet<Makeable> | null;
  /** What a mission brings in, tagged NEW in the panel (doc 176); empty in the skirmish. */
  fresh: ReadonlySet<Makeable>;
  /** The commander's doctrine in a mission (doc 234); null in the skirmish. */
  doctrine: DoctrineId | null;
  /** A campaign mission is won by its goals (doc 173), not by the enemy main falling; losing the HQ still loses. */
  byGoals: boolean;
}
