import { createRng } from '../../core/rng';
import { builderOf, mainKind, workerOf } from '../../data/rts/families';
import { BUILDINGS, SITE_HP, UNITS, VENT_FUEL, VENT_SIZE, type BuildingKind, type Side, type UnitKind } from '../../data/rts/match-kinds';
import type { MatchMap } from '../../data/rts/match-map';
import { noLevels } from '../../data/rts/research';
import { newReport } from './field-report';
import { makeGrid } from './flow';
import { seedGlow } from './glow';
import { blockGround, terrainOf } from './terrain';
import { startWind } from './wind';
import { openCamps, useCamp } from './allies';
import { startCold, warmthOf } from './cold';
import { stampHeat } from './heat';
import { layNests } from './sleepers';

// One Ground Command match (docs 123, 154): the state and the helpers every part of the simulation shares. stepMatch
// (match-step.ts) advances it by one 20 Hz tick; issue (match-orders.ts) applies the orders of a player or a brain.
// Pure and deterministic: no clock, no Math.random, lists walked in a fixed order.

export const DT = 0.05;

export type {
  GatherPhase, Order, Unit, Building, Patch, Vent, Thing, Target, Refusal, MatchEvent, Group, Match, MatchOptions, Brain,
  Wreck, WreckLook, Flare, Makeable, Mine, Charge,
} from './match-types';
import type { Building, Match, MatchOptions, Patch, Target, Thing, Unit, Vent, Wreck } from './match-types';

export const isUnit = (t: Thing | undefined): t is Unit => t?.cat === 'unit';
export const isBuilding = (t: Thing | undefined): t is Building => t?.cat === 'building';
export const isPatch = (t: Thing | undefined): t is Patch => t?.cat === 'patch';
export const isVent = (t: Thing | undefined): t is Vent => t?.cat === 'vent';
export const isWreck = (t: Thing | undefined): t is Wreck => t?.cat === 'wreck';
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
  m.paths = [];
}

export function addUnit(m: Match, side: Side, kind: UnitKind, x: number, y: number): Unit {
  const hull = side === 0 ? 0 : Math.PI;
  const u: Unit = {
    cat: 'unit', id: m.nextId++, side, kind, x, y, px: x, py: y, hp: UNITS[kind].hp, hull, turret: hull,
    order: { type: 'idle' }, target: 0, chosen: false, cooldown: 0, scan: 0, hitBy: 0, look: 0, breach: false, helping: false, post: null, carry: 0, carryFuel: false,
    sx: x, sy: y, moving: false, back: false, best: Infinity, stuck: 0, home: false, exp: 0, born: m.time, inside: 0,
    held: false, dealt: 0, kills: 0, reinforce: 'off', refill: 0, refillHp: 0, fear: 0, fearX: 0, fearY: 0, shield: UNITS[kind].shield ?? 0, calm: 0,
    charge: 0, heals: 0, still: 0, hidden: false, ambush: 0, cooldown2: 0, snared: 0, snaredBy: 0, warm: m.cold ? warmthOf(kind) : 0, wild: false,
  };
  m.units.push(u);
  m.byId.set(u.id, u);
  return u;
}

export function addBuilding(m: Match, side: Side, kind: BuildingKind, cx: number, cy: number, done: boolean): Building {
  const s = BUILDINGS[kind];
  const b: Building = {
    cat: 'building', id: m.nextId++, side, kind, cx, cy, size: s.size, x: cx + s.size / 2, y: cy + s.size / 2,
    hp: done ? s.hp : s.hp * SITE_HP, done, held: false, progress: done ? 1 : 0, builtAt: -1, queue: [], training: false,
    trainLeft: 0, waiting: false, rally: null, cooldown: 0, target: 0, aim: side === 0 ? 0 : Math.PI, research: null,
    researchLeft: 0, shield: done ? s.shield ?? 0 : 0, calm: 0, life: 0, link: 0, pulled: 0, pods: [], off: false, lit: kind === 'heater', burnt: false,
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

function addHeap(m: Match, x: number, y: number, amount: number): void {
  const w: Wreck = { cat: 'wreck', id: m.nextWreck--, x, y, amount, start: amount, look: 'heap', facing: (x * 7 + y * 3) % 6.28, battle: false };
  m.wrecks.push(w);
  m.byId.set(w.id, w);
}

/** The commander's crawlers haul twice an engineer's load, so it starts with fewer of them, and a pioneer team (doc 167). */
export const startCrawlers = (workers: number): number => Math.ceil(workers * 0.7);

const cellsOf = (n: number): [Uint8Array, Uint8Array] => [new Uint8Array(n * n), new Uint8Array(n * n)];

/** A main building with `n` workers on the side of its patches (the commander's toward the west, the enemy's toward the east). */
function settle(m: Match, side: Side, { cx, cy }: { cx: number; cy: number }, n: number): void {
  const main = addBuilding(m, side, mainKind(m, side), cx, cy, true);
  const worker: UnitKind = workerOf(m, side);
  const toward = side === 0 || cx < m.cells / 3 ? -1 : 1;
  for (let i = 0; i < n; i++) addUnit(m, side, worker, main.x + toward * 2.1, main.y - 1.6 + i * 0.8);
  if (side === 0 && n > 0) addUnit(m, side, builderOf(m, side), main.x, main.y + main.size / 2 + 0.9);
}

/** The match at its start: rocks, patches, vents, each side's main building and workers (side 1's by its family). */
export function makeMatch(map: MatchMap, seed: number, opts: MatchOptions = {}): Match {
  const m: Match = {
    cells: map.cells, grid: makeGrid(map.cells, map.cells), tick: 0, time: 0, rng: createRng(seed), units: [],
    buildings: [], patches: [], vents: [], wrecks: [], byId: new Map(), minerals: [map.minerals, map.minerals], fuel: [0, 0],
    levels: [noLevels(), noLevels()], groups: new Map(),
    fields: new Map(), nextId: 1, nextWreck: -1, nextGroup: 1, events: [], warned: [-99, -99], warnedField: [-99, -99],
    stats: { trained: [0, 0], lost: [0, 0] }, report: newReport(), result: null, cover: new Float32Array(map.cells * map.cells),
    share: [1, 1], lowPower: [false, false], fog: opts.fog ?? true, seen: cellsOf(map.cells),
    explored: cellsOf(map.cells), memory: [new Map(), new Map()], income: [1, 1], paths: [], flares: [],
    family: opts.family ?? map.family ?? 'swarm', camps: [], camp: 0, cry: { level: 0, storm: 0, leaders: [] },
    glow: new Uint8Array(map.cells * map.cells), scorch: new Uint8Array(map.cells * map.cells), lit: 0, map: map.id,
    ground: terrainOf(map), wind: null, smokes: [], cold: null, outpost: null, mines: [], charges: [], calls: [], beats: [],
    allowed: opts.allowed ?? null, doctrine: null,
    fresh: opts.fresh ?? new Set(),
    byGoals: opts.byGoals ?? false,
  };
  for (const [x0, y0, x1, y1] of map.rocks) {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) m.grid.blocked[y * m.cells + x] = 1;
  }
  blockGround(m.ground, m.grid.blocked, m.cells);
  m.cold = startCold(map, m.ground, m.rng);
  for (const p of map.patches) addPatch(m, p.cx, p.cy, p.amount);
  for (const v of map.vents) addVent(m, v.cx, v.cy);
  for (const h of map.heaps ?? []) addHeap(m, h.x, h.y, h.amount);
  settle(m, 0, map.starts[0], startCrawlers(map.workers));
  settle(m, 1, map.starts[1], map.workers);
  if (opts.ally && map.ally) {
    openCamps(m, [m.family, opts.ally]);
    useCamp(m, 1);
    settle(m, 1, map.ally, map.workers);
    useCamp(m, 0);
  }
  if (m.ground.rule.windy) m.wind = startWind(m.rng);
  seedGlow(m);
  layNests(m, map);
  stampHeat(m);
  m.fields.clear();
  return m;
}
