import type { DoctrineId } from '../../data/rts/doctrines';
import type { BuildingKind, Side, UnitKind } from '../../data/rts/match-kinds';
import type { Family } from '../../data/rts/families';
import type { MapId } from '../../data/rts/match-map';
import type { Levels, ResearchKind } from '../../data/rts/research';
import type { Rng } from '../../core/rng';
import type { FlowField, Grid } from './flow';
import type { Ground } from './terrain-types';
import type { BurnOrder, Charge, ChargeOrder, Mine, MinesOrder, SmokeOrder } from './raid-types';
import type { Smoke } from './smoke';
import type { Wind } from './wind';
import type { OutpostState } from './outpost';
import type { Cold } from './cold-types';
import type { Patch, Vent, Wreck } from './ground-things';
import type { Beat } from './drums-types';
import type { MatchEvent } from './event-types';
import type { Camp } from './allies';
import type { Call } from './retarget';
import type { FieldReport } from './field-report';

export type { BurnOrder, Charge, ChargeOrder, Mine, MinesOrder, SmokeOrder } from './raid-types';
export type { Patch, Vent, Wreck, WreckLook } from './ground-things';
export type { Beat } from './drums-types';
export type { MatchEvent, Refusal } from './event-types';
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
  | BurnOrder
  | SmokeOrder;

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
  /** One of the cut-off outpost's, not ours to command yet (doc 262). */
  held: boolean;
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
  /** The seconds of warmth it has left in the winter (doc 267). */
  warm: number;
  /** Out of a frozen nest: nobody's to command (doc 269). */
  wild: boolean;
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
  /** Part of our cut-off outpost and not ours to command yet (doc 262). */
  held: boolean;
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
  /** A rift's seconds left open (0 = it does not close by itself), a fire drum's seconds left to burn, the caller that opened it and the units it has
   * pulled through (doc 163). */
  life: number;
  link: number;
  pulled: number;
  /** A renewal gate's fallen, waiting (doc 163). */
  pods: Pod[];
  /** A heat plant (doc 267): switched off by hand, and its fire burning. */
  off: boolean;
  lit: boolean;
  /** Burnt down for its heat, or a fire drum that has burnt out: no loss, and no rubble. */
  burnt: boolean;
}

export type Thing = Unit | Building | Patch | Vent | Wreck;
export type Target = Unit | Building;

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
  /** Side 1's enemy family (doc 154); with two, the camp whose turn it is: its purse is the one above (doc 261). */
  family: Family;
  /** The allied camps, one entry a family, and whose turn it is; empty with one family (doc 261). */
  camps: Camp[];
  camp: number;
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
  /** The steppe's wind and the clouds of smoke drifting in it (doc 260); no wind elsewhere. */
  wind: Wind | null;
  smokes: Smoke[];
  /** The winter's air, heat, ice and frozen nests (docs 267–269); null in every other world. */
  cold: Cold | null;
  /** Our cut-off outpost in a rescue mission (doc 262). */
  outpost: OutpostState | null;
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
