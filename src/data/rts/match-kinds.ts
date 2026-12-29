import { COMMANDER_UNITS, type CommanderUnit } from './commander-kinds';
import { lineOf, melee, ours, theirs, unit } from './kind-helpers';
import { STEWARD_BUILDINGS, STEWARD_UNITS, type StewardBuilding, type StewardUnit } from './steward-kinds';
import { WARPACK_BUILDINGS, WARPACK_UNITS, type WarpackBuilding, type WarpackUnit } from './warpack-kinds';

// What every unit and building of a Ground Command match costs and can do (docs 123, 124, 128–130, 133–136, 139, 140,
// 155, 160, 167–170). The commander's units are in commander-kinds.ts. Side 1 is one enemy family a match (doc 154): the
// Swarm's rows are here, the Warpacks' in warpack-kinds.ts, the Stewards' in steward-kinds.ts.
// Distances in cells, speeds in cells a second, times in seconds; weapon range is from edge to edge. Prices: `cost`
// minerals and `fuel` fuel (the Warpacks pay it in scrap, doc 157, the Stewards in light, doc 162).

export type Side = 0 | 1; // 0 = the commander (the player), 1 = the enemy family
export const SIDES: readonly Side[] = [0, 1];

export type UnitKind =
  | CommanderUnit
  | 'drone' | 'warrior' | 'spitter' | 'glider' | 'brute' | 'bombard'
  | WarpackUnit
  | StewardUnit;
export type BuildingKind =
  | 'hq' | 'generator' | 'quarters' | 'pump' | 'barracks' | 'depot' | 'armoury' | 'lab' | 'airfield'
  | 'fence' | 'wall' | 'gate' | 'sandbags' | 'trench' | 'net' | 'mg' | 'bunker' | 'tower' | 'flak'
  | 'hive' | 'nest' | 'tap'
  | WarpackBuilding
  | StewardBuilding;

export interface Weapon {
  damage: number;
  range: number;
  cooldown: number;
  /** Cells round the target that take half the damage too. */
  splash?: number;
  /** Extra damage against large units (doc 135), and against buildings. */
  vsLarge?: number;
  vsBuilding?: number;
  /** It cannot fire at anything this close (edge to edge, doc 135). */
  minRange?: number;
  /** Damage each weapons research level adds (doc 134). */
  perLevel?: number;
  /** What it can shoot at (doc 130); ground when not given; nothing for an unarmed unit (doc 168). */
  hits?: 'ground' | 'air' | 'both' | 'none';
  /** Extra damage against infantry: units that are not vehicles, fliers or large (the sniper's, doc 169). */
  vsInfantry?: number;
  /** It fires once and its bearer dies in the blast (a barrel runner, doc 155). */
  once?: boolean;
  /** Fire: cover gives its targets nothing (the flame team, doc 188). */
  burns?: boolean;
  /** Seconds a hit holds a vehicle or a large unit at half speed (the harpooners, doc 199). */
  snare?: number;
  /** Enemy units a hit leaps on to, each the nearest to the last one hit, for half the damage (the luminary, doc 205). */
  chain?: number;
  /** For the scene's shot effects. */
  look: 'rifle' | 'cannon' | 'acid' | 'melee' | 'mg' | 'flak' | 'rocket' | 'charge' | 'blast' | 'beam' | 'orb' | 'flame' | 'mortar' | 'salvo'
    | 'slug' | 'harpoon' | 'bomb' | 'hurl' | 'blade' | 'lance' | 'bind' | 'sear' | 'chain';
}

export interface UnitStats {
  side: Side;
  cost: number;
  fuel: number;
  time: number;
  /** Supply it draws (doc 128). */
  supply: number;
  hp: number;
  armour: number;
  speed: number;
  radius: number;
  sight: number;
  weapon: Weapon;
  worker: boolean;
  /** Turns its hull and aims a turret (else it faces where it goes). */
  vehicle: boolean;
  /** Flies over everything (doc 130). */
  air: boolean;
  /** Big and armoured: weapons with `vsLarge` hit it harder (doc 135). */
  large: boolean;
  madeBy: BuildingKind;
  /** A squad's figures (doc 152): `hp` is the whole squad's, the weapon one figure's. */
  squad?: number;
  /** A squad's rank steps are doc 152's times this (the Warpacks' 0.6, doc 155). */
  vetPace?: number;
  /** Not a vehicle but metal: it leaves a wreck (doc 157). */
  metal?: boolean;
  /** Its shield pool on top of `hp` (doc 161). */
  shield?: number;
  /** A worker that only gathers or only builds (the commander's crawler and pioneers, doc 167); both when not given. */
  job?: 'gather' | 'build';
  /** A gatherer's load and mining time are CARRY, MINE_TIME (and their fuel twins) times this (doc 167). */
  haul?: number;
  /** It heals own infantry near it: hp a second and cells edge to edge (doc 168). */
  heal?: { rate: number; reach: number };
  /** It can fire flares that light the fog (the scout buggy, doc 169). */
  flare?: boolean;
  /** Hidden while it stands still and holds its fire (the sniper team, doc 169). */
  camo?: boolean;
  /** A second gun that aims on its own, at fliers first (the Stomper's rocket pods, doc 170). */
  antiAir?: Weapon;
  /** Walks over low cover (doc 170). */
  stride?: boolean;
  /** Figures of infantry it carries (the infantry carrier, doc 189; the transport helicopter, doc 193). */
  holds?: number;
  /** Lays minefields (the minelayer, doc 195). */
  lays?: boolean;
  /** Its camouflage holds while it moves, and only enemy units close by give it away (the commando team, doc 196). */
  sneaks?: boolean;
  /** Plants demolition charges on enemy buildings (the commando team, doc 196). */
  demolishes?: boolean;
  /** Beats a war drum: own units near it fire faster (the drummer, doc 199). */
  drums?: boolean;
  /** Cells round it in which own shields come back under fire (the weaver, doc 204). */
  weave?: number;
  /** Cells round it in which own ground units may hide as under a camo net (the shroud, doc 204). */
  veil?: number;
  /** Cells round it in which hidden enemy units are given away (the glimmer, doc 205). */
  detects?: number;
}

export interface BuildingStats {
  side: Side;
  cost: number;
  fuel: number;
  time: number;
  /** Supply it gives when finished. */
  supply: number;
  /** Power it makes (+) or draws (−) when finished (doc 128). */
  power: number;
  hp: number;
  armour: number;
  size: number;
  trains: readonly UnitKind[];
  /** Workers bring minerals here. */
  dropOff: boolean;
  /** Blocks its cells (a trench does not). */
  solid: boolean;
  /** Can be shot at (a trench cannot). */
  targetable: boolean;
  /** An armed building's gun (doc 129). */
  weapon?: Weapon;
  /** Its gun needs full power. */
  powered?: boolean;
  /** Infantry this close (cells from its middle; 0.5 = in it) takes this share of ranged damage. */
  cover?: { reach: number; share: number };
  /** Figures of infantry it holds (a bunker, doc 152). */
  holds?: number;
  /** Placed as a line of cells. */
  line?: boolean;
  /** Stands on a fuel vent and pumps it (doc 133). */
  onVent?: boolean;
  /** How far it sees beyond its edge when finished (doc 139). */
  sight: number;
  /** Open for its own side's units, a wall to the enemy (doc 140). */
  gate?: boolean;
  /** Scrap (fuel) it makes a second while finished: the scrapyard's own salvage (doc 157). */
  presses?: number;
  /** Its shield pool on top of `hp` (doc 161). */
  shield?: number;
  /** Cells round its middle it spreads its side's glow over when finished (doc 162). */
  glow?: number;
  /** Cells round it in which its side's shields come back under fire (doc 161). */
  field?: number;
  /** Fallen units it holds for renewal (doc 163). */
  pods?: number;
  /** Low cover a striding unit walks over (doc 170). */
  low?: boolean;
}

export const UNITS: Readonly<Record<UnitKind, UnitStats>> = {
  ...COMMANDER_UNITS,
  drone: unit({
    side: 1, cost: 50, time: 12, supply: 1, hp: 40, armour: 0, speed: 2.4, radius: 0.3, sight: 7, weapon: melee(4, 1.2),
    worker: true, madeBy: 'hive',
  }),
  warrior: unit({
    side: 1, cost: 50, time: 16, supply: 1, hp: 70, armour: 1, speed: 2.9, radius: 0.35, sight: 8, weapon: melee(8, 0.8),
    madeBy: 'nest',
  }),
  spitter: unit({
    side: 1, cost: 75, fuel: 25, time: 20, supply: 2, hp: 85, armour: 0, speed: 2.3, radius: 0.35, sight: 9, madeBy: 'nest',
    weapon: { damage: 11, range: 7, cooldown: 1.6, vsLarge: 24, hits: 'both', look: 'acid' },
  }),
  glider: unit({
    side: 1, cost: 100, fuel: 50, time: 24, supply: 2, hp: 90, armour: 0, speed: 3.4, radius: 0.35, sight: 9, madeBy: 'nest',
    weapon: { damage: 10, range: 1.5, cooldown: 1.1, vsBuilding: 10, look: 'acid' }, air: true,
  }),
  brute: unit({
    side: 1, cost: 150, fuel: 75, time: 30, supply: 4, hp: 400, armour: 3, speed: 2, radius: 0.55, sight: 8, madeBy: 'nest',
    weapon: { ...melee(30, 1.5), vsBuilding: 10 }, large: true,
  }),
  bombard: unit({
    side: 1, cost: 175, fuel: 125, time: 35, supply: 4, hp: 160, armour: 1, speed: 1.6, radius: 0.5, sight: 9, madeBy: 'nest',
    weapon: { damage: 30, range: 10, minRange: 3, cooldown: 4, splash: 1, vsBuilding: 30, look: 'acid' }, large: true,
  }),
  ...WARPACK_UNITS,
  ...STEWARD_UNITS,
};

export const BUILDINGS: Readonly<Record<BuildingKind, BuildingStats>> = {
  hq: ours({
    cost: 400, time: 90, supply: 10, power: 5, hp: 1500, armour: 1, size: 3, trains: ['crawler', 'engineer'], dropOff: true, sight: 10,
  }),
  generator: ours({ cost: 100, time: 20, power: 10, hp: 400, armour: 1, size: 2 }),
  quarters: ours({ cost: 100, time: 20, supply: 8, power: -1, hp: 500, armour: 1, size: 2 }),
  pump: ours({ cost: 75, time: 20, hp: 550, armour: 1, size: 2, onVent: true }),
  barracks: ours({ cost: 150, time: 40, power: -2, hp: 1000, armour: 1, size: 3, trains: ['rifleman', 'rocket', 'medic', 'sniper', 'flamer', 'mortar', 'commando'], sight: 7 }),
  depot: ours({ cost: 200, time: 45, power: -3, hp: 1100, armour: 1, size: 3, trains: ['tank', 'artillery', 'buggy', 'ambulance', 'carrier', 'flakTank', 'minelayer', 'stomper'], sight: 7 }),
  armoury: ours({ cost: 150, time: 40, power: -2, hp: 900, armour: 1, size: 2 }),
  lab: ours({ cost: 150, fuel: 100, time: 50, power: -3, hp: 800, armour: 1, size: 2, sight: 7 }),
  airfield: ours({ cost: 200, fuel: 150, time: 55, power: -3, hp: 1100, armour: 1, size: 3, trains: ['gunship', 'lifter', 'strafer'], sight: 8 }),
  fence: ours(lineOf(10, 4, 120, 0)),
  wall: ours(lineOf(30, 8, 600, 4)),
  gate: ours({ ...lineOf(40, 10, 600, 4), gate: true }),
  sandbags: ours({ ...lineOf(15, 5, 250, 2), cover: { reach: 1.5, share: 0.5 }, low: true }),
  trench: ours({ ...lineOf(20, 8, 400, 0), solid: false, targetable: false, cover: { reach: 0.5, share: 0.5 } }),
  /** A camouflage net on poles (doc 183): hides the commander's ground units standing still under it. */
  net: ours({ cost: 40, time: 15, hp: 200, armour: 0, size: 3, solid: false, targetable: false, sight: 0 }),
  mg: ours({
    cost: 100, time: 25, hp: 500, armour: 2, size: 2, sight: 7, weapon: { damage: 4, range: 6, cooldown: 0.2, look: 'mg' },
  }),
  bunker: ours({ cost: 150, time: 30, hp: 1200, armour: 4, size: 2, holds: 8, sight: 7 }),
  tower: ours({
    cost: 175, time: 35, power: -3, hp: 900, armour: 3, size: 2, powered: true, sight: 9,
    weapon: { damage: 35, range: 8, cooldown: 2.4, splash: 0.7, look: 'cannon' },
  }),
  flak: ours({
    cost: 125, time: 25, power: -2, hp: 600, armour: 2, size: 2, powered: true, sight: 10,
    weapon: { damage: 12, range: 9, cooldown: 0.5, splash: 0.6, hits: 'air', look: 'flak' },
  }),
  hive: theirs({ cost: 400, time: 90, supply: 10, hp: 2000, armour: 1, size: 3, trains: ['drone'], dropOff: true, sight: 10 }),
  nest: theirs({
    cost: 150, time: 35, supply: 8, hp: 800, armour: 1, size: 2, sight: 7,
    trains: ['warrior', 'spitter', 'glider', 'brute', 'bombard'],
  }),
  tap: theirs({ cost: 50, time: 20, hp: 450, armour: 1, size: 2, onVent: true }),
  ...WARPACK_BUILDINGS,
  ...STEWARD_BUILDINGS,
};

/** What the commander's engineers can build: the base and the defences of doc 129 (an enemy family's: families.ts). */
export const COMMANDER_BUILDS: readonly BuildingKind[] = [
  'generator', 'quarters', 'pump', 'barracks', 'depot', 'armoury', 'lab', 'airfield', 'hq',
  'fence', 'wall', 'gate', 'sandbags', 'trench', 'net', 'mg', 'bunker', 'tower', 'flak',
];
export const BASE_KINDS: readonly BuildingKind[] = ['generator', 'quarters', 'pump', 'barracks', 'depot', 'armoury', 'lab', 'airfield', 'hq'];
export const DEFENCE_KINDS: readonly BuildingKind[] = [
  'fence', 'wall', 'gate', 'sandbags', 'trench', 'net', 'mg', 'bunker', 'tower', 'flak',
];

/** Which weapons can hit which targets (doc 130). */
export function canHit(w: Weapon, air: boolean): boolean {
  const h = w.hits ?? 'ground';
  if (h === 'none') return false;
  return h === 'both' || (h === 'air') === air;
}

/** Workers that mine, pump and loot, and workers that build and repair (doc 167): enemy workers do both. */
export const gathers = (kind: UnitKind): boolean => UNITS[kind].worker && UNITS[kind].job !== 'build';
export const builds = (kind: UnitKind): boolean => UNITS[kind].worker && UNITS[kind].job !== 'gather';

/** Not a vehicle, not a flier, not large: what medics heal and snipers aim for (docs 168, 169). */
/** A gatherer's load and mining time over an engineer's (doc 167). */
export const haulOf = (kind: UnitKind): number => UNITS[kind].haul ?? 1;

export const infantry = (kind: UnitKind): boolean => !UNITS[kind].vehicle && !UNITS[kind].air && !UNITS[kind].large;

export const SUPPLY_MAX = 100;
export const MINE_TIME = 2.5;
export const CARRY = 5;
/** Fuel (doc 133): a vent's size and fill, a worker's turn at a pump and what it carries. */
export const VENT_SIZE = 2;
export const VENT_FUEL = 2500;
export const PUMP_TIME = 2.4;
export const FUEL_CARRY = 4;
export const PUMP_CREW = 3;
export const QUEUE_MAX = 5;
/** A site starts with this share of its hit points. */
export const SITE_HP = 0.1;
