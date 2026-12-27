import { createRng, type Rng } from '../../core/rng';
import {
  BUILDINGS, MAIN, SITE_HP, UNITS, VENT_FUEL, VENT_SIZE, type BuildingKind, type Side, type UnitKind, type Weapon,
} from '../../data/rts/match-kinds';
import type { MatchMap } from '../../data/rts/match-map';
import { noLevels, type Levels, type ResearchKind } from '../../data/rts/research';
import { makeGrid, type FlowField, type Grid } from './flow';

// One Ground Command match (doc 123): the state and the helpers every part of the simulation shares. stepMatch
// (match-step.ts) advances it by one 20 Hz tick; issue (match-orders.ts) applies the orders of a player or a brain.
// Pure and deterministic: no clock, no Math.random, lists walked in a fixed order.

export const DT = 0.05;

export type GatherPhase = 'go' | 'mine' | 'back';

export type Order =
  | { type: 'idle' }
  | { type: 'stop' }
  | { type: 'move'; group: number; attack: boolean }
  | { type: 'attack'; target: number }
  | { type: 'gather'; patch: number; phase: GatherPhase; t: number }
  | { type: 'build'; kind: BuildingKind; cx: number; cy: number; site: number; paid: boolean }
  | { type: 'enter'; bunker: number }
  | { type: 'repair'; target: number }
  | { type: 'retreat'; group: number; to: number };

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
  reinforce: 'off' | 'want' | 'broke';
  refill: number;
  refillHp: number;
}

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
}

export interface Patch {
  cat: 'patch';
  id: number;
  cx: number;
  cy: number;
  x: number;
  y: number;
  amount: number;
  /** What it held at the start (its art shows how much is left, doc 148). */
  start: number;
  /** The worker mining it now (0 = free). */
  miner: number;
}

/** A fuel vent (doc 133): 2 × 2 cells, pumped through the extractor standing on it. */
export interface Vent {
  cat: 'vent';
  id: number;
  cx: number;
  cy: number;
  x: number;
  y: number;
  size: number;
  amount: number;
  /** The worker at its pump now (0 = free). */
  miner: number;
}

export type Thing = Unit | Building | Patch | Vent;
export type Target = Unit | Building;

export type Refusal = 'cost' | 'fuel' | 'locked' | 'place' | 'queue' | 'kind';

export type MatchEvent =
  | { type: 'shot'; side: Side; look: Weapon['look']; x0: number; y0: number; x1: number; y1: number; n: number }
  | { type: 'death'; side: Side; kind: UnitKind | BuildingKind; x: number; y: number; building: boolean; size: number }
  | { type: 'built'; side: Side; kind: BuildingKind; id: number }
  | { type: 'trained'; side: Side; kind: UnitKind; id: number }
  | { type: 'researched'; side: Side; kind: ResearchKind; level: number }
  | { type: 'supply'; side: Side }
  | { type: 'lowPower'; side: Side }
  | { type: 'refused'; side: Side; reason: Refusal }
  | { type: 'attacked'; side: Side; x: number; y: number };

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
  byId: Map<number, Thing>;
  minerals: [number, number];
  fuel: [number, number];
  /** Each side's research levels (doc 134). */
  levels: [Levels, Levels];
  groups: Map<number, Group>;
  /** Flow fields by goal cell, oldest first; emptied whenever the grid changes. */
  fields: Map<number, FlowField>;
  nextId: number;
  nextGroup: number;
  events: MatchEvent[];
  /** When each side was last told it is under attack. */
  warned: [number, number];
  stats: { trained: [number, number]; lost: [number, number] };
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
  /** Each side's path grid, made when first asked for after the grid changed (doc 140). */
  paths: [Grid | null, Grid | null];
}

export interface MatchOptions {
  /** Fog of war (default on). */
  fog?: boolean;
}

/** A brain gives orders before each tick (doc 125, doc 126). */
export type Brain = (m: Match) => void;

export const isUnit = (t: Thing | undefined): t is Unit => t?.cat === 'unit';
export const isBuilding = (t: Thing | undefined): t is Building => t?.cat === 'building';
export const isPatch = (t: Thing | undefined): t is Patch => t?.cat === 'patch';
export const isVent = (t: Thing | undefined): t is Vent => t?.cat === 'vent';
export const other = (s: Side): Side => (s === 0 ? 1 : 0);

/** A live unit or building that can be shot at (not a patch, not dead, not in a bunker, not a trench). */
export function targetOf(m: Match, id: number): Target | null {
  const t = m.byId.get(id);
  if (isUnit(t)) return t.hp > 0 && t.inside === 0 ? t : null;
  return isBuilding(t) && t.hp > 0 && BUILDINGS[t.kind].targetable ? t : null;
}

export function setCells(m: Match, cx: number, cy: number, size: number, blocked: boolean): void {
  for (let y = cy; y < cy + size; y++) for (let x = cx; x < cx + size; x++) m.grid.blocked[y * m.cells + x] = blocked ? 1 : 0;
  m.fields.clear();
  m.paths = [null, null];
}

export function addUnit(m: Match, side: Side, kind: UnitKind, x: number, y: number): Unit {
  const hull = side === 0 ? 0 : Math.PI;
  const u: Unit = {
    cat: 'unit', id: m.nextId++, side, kind, x, y, px: x, py: y, hp: UNITS[kind].hp, hull, turret: hull,
    order: { type: 'idle' }, target: 0, chosen: false, cooldown: 0, scan: 0, hitBy: 0, carry: 0, carryFuel: false,
    sx: x, sy: y, moving: false, back: false, best: Infinity, stuck: 0, home: false, exp: 0, born: m.time, inside: 0,
    dealt: 0, reinforce: 'off', refill: 0, refillHp: 0,
  };
  m.units.push(u);
  m.byId.set(u.id, u);
  return u;
}

export function addBuilding(m: Match, side: Side, kind: BuildingKind, cx: number, cy: number, done: boolean): Building {
  const s = BUILDINGS[kind];
  const b: Building = {
    cat: 'building', id: m.nextId++, side, kind, cx, cy, size: s.size, x: cx + s.size / 2, y: cy + s.size / 2,
    hp: done ? s.hp : s.hp * SITE_HP, done, progress: done ? 1 : 0, builtAt: -1, queue: [], training: false,
    trainLeft: 0, waiting: false, rally: null, cooldown: 0, target: 0, aim: side === 0 ? 0 : Math.PI, research: null,
    researchLeft: 0,
  };
  m.buildings.push(b);
  m.byId.set(b.id, b);
  if (s.solid) setCells(m, cx, cy, s.size, true);
  return b;
}

function addPatch(m: Match, cx: number, cy: number, amount: number): void {
  const p: Patch = { cat: 'patch', id: m.nextId++, cx, cy, x: cx + 0.5, y: cy + 0.5, amount, start: amount, miner: 0 };
  m.patches.push(p);
  m.byId.set(p.id, p);
  setCells(m, cx, cy, 1, true);
}

function addVent(m: Match, cx: number, cy: number): void {
  const h = VENT_SIZE / 2;
  const v: Vent = { cat: 'vent', id: m.nextId++, cx, cy, x: cx + h, y: cy + h, size: VENT_SIZE, amount: VENT_FUEL, miner: 0 };
  m.vents.push(v);
  m.byId.set(v.id, v);
  setCells(m, cx, cy, VENT_SIZE, true);
}

const cellsOf = (n: number): [Uint8Array, Uint8Array] => [new Uint8Array(n * n), new Uint8Array(n * n)];

/** The match at its start: rocks, patches, vents, each side's main building and workers. */
export function makeMatch(map: MatchMap, seed: number, opts: MatchOptions = {}): Match {
  const m: Match = {
    cells: map.cells, grid: makeGrid(map.cells, map.cells), tick: 0, time: 0, rng: createRng(seed), units: [],
    buildings: [], patches: [], vents: [], byId: new Map(), minerals: [map.minerals, map.minerals], fuel: [0, 0],
    levels: [noLevels(), noLevels()], groups: new Map(),
    fields: new Map(), nextId: 1, nextGroup: 1, events: [], warned: [-99, -99],
    stats: { trained: [0, 0], lost: [0, 0] }, result: null, cover: new Float32Array(map.cells * map.cells),
    share: [1, 1], lowPower: [false, false], fog: opts.fog ?? true, seen: cellsOf(map.cells),
    explored: cellsOf(map.cells), memory: [new Map(), new Map()], income: [1, 1], paths: [null, null],
  };
  for (const [x0, y0, x1, y1] of map.rocks) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) m.grid.blocked[y * m.cells + x] = 1;
  }
  for (const p of map.patches) addPatch(m, p.cx, p.cy, p.amount);
  for (const v of map.vents) addVent(m, v.cx, v.cy);
  for (const side of [0, 1] as const) {
    const { cx, cy } = map.starts[side];
    const main = addBuilding(m, side, MAIN[side], cx, cy, true);
    const worker: UnitKind = side === 0 ? 'engineer' : 'drone';
    const toward = side === 0 ? -1 : 1; // workers stand on the side of the patches
    for (let i = 0; i < map.workers; i++) addUnit(m, side, worker, main.x + toward * 2.1, main.y - 1.6 + i * 0.8);
  }
  m.fields.clear();
  return m;
}
