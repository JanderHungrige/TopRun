// What every unit and building of a Ground Command match costs and can do (docs 123, 124, 128–130). Working names; the
// faction's real names and looks come with the art pass (initiative ground-command, wave 6). Distances in cells,
// speeds in cells a second, times in seconds; weapon range is from edge to edge.

export type Side = 0 | 1; // 0 = the commander (the player), 1 = the hive
export const SIDES: readonly Side[] = [0, 1];

export type UnitKind = 'engineer' | 'rifleman' | 'tank' | 'drone' | 'warrior' | 'spitter' | 'glider';
export type BuildingKind =
  | 'hq' | 'generator' | 'quarters' | 'barracks' | 'depot'
  | 'fence' | 'wall' | 'sandbags' | 'trench' | 'mg' | 'bunker' | 'tower' | 'flak'
  | 'hive' | 'nest';

export interface Weapon {
  damage: number;
  range: number;
  cooldown: number;
  /** Cells round the target that take half the damage too. */
  splash?: number;
  /** Extra damage against vehicles, and against buildings. */
  vsVehicle?: number;
  vsBuilding?: number;
  /** What it can shoot at (doc 130); ground when not given. */
  hits?: 'ground' | 'air' | 'both';
  /** For the scene's shot effects. */
  look: 'rifle' | 'cannon' | 'acid' | 'melee' | 'mg' | 'flak';
}

export interface UnitStats {
  side: Side;
  cost: number;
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
  madeBy: BuildingKind;
}

export interface BuildingStats {
  side: Side;
  cost: number;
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
  /** Infantry it holds (a bunker). */
  holds?: number;
  /** Placed as a line of cells. */
  line?: boolean;
}

const melee = (damage: number, cooldown: number): Weapon => ({ damage, range: 0.3, cooldown, look: 'melee' });

export const UNITS: Readonly<Record<UnitKind, UnitStats>> = {
  engineer: {
    side: 0, cost: 50, time: 12, supply: 1, hp: 40, armour: 0, speed: 2.4, radius: 0.3, sight: 7,
    weapon: melee(4, 1.2), worker: true, vehicle: false, air: false, madeBy: 'hq',
  },
  rifleman: {
    side: 0, cost: 50, time: 18, supply: 1, hp: 45, armour: 0, speed: 2.2, radius: 0.3, sight: 8,
    weapon: { damage: 6, range: 5, cooldown: 0.9, hits: 'both', look: 'rifle' }, worker: false, vehicle: false, air: false,
    madeBy: 'barracks',
  },
  tank: {
    side: 0, cost: 150, time: 30, supply: 3, hp: 200, armour: 2, speed: 1.8, radius: 0.5, sight: 9,
    weapon: { damage: 30, range: 6.5, cooldown: 1.8, splash: 0.6, look: 'cannon' }, worker: false, vehicle: true, air: false,
    madeBy: 'depot',
  },
  drone: {
    side: 1, cost: 50, time: 12, supply: 1, hp: 40, armour: 0, speed: 2.4, radius: 0.3, sight: 7,
    weapon: melee(4, 1.2), worker: true, vehicle: false, air: false, madeBy: 'hive',
  },
  warrior: {
    side: 1, cost: 50, time: 16, supply: 1, hp: 70, armour: 1, speed: 2.9, radius: 0.35, sight: 8,
    weapon: melee(8, 0.8), worker: false, vehicle: false, air: false, madeBy: 'nest',
  },
  spitter: {
    side: 1, cost: 75, time: 20, supply: 2, hp: 70, armour: 0, speed: 2.3, radius: 0.35, sight: 9,
    weapon: { damage: 9, range: 7, cooldown: 1.6, vsVehicle: 24, hits: 'both', look: 'acid' }, worker: false,
    vehicle: false, air: false, madeBy: 'nest',
  },
  glider: {
    side: 1, cost: 100, time: 24, supply: 2, hp: 90, armour: 0, speed: 3.4, radius: 0.35, sight: 9,
    weapon: { damage: 10, range: 1.5, cooldown: 1.1, vsBuilding: 10, look: 'acid' }, worker: false, vehicle: false,
    air: true, madeBy: 'nest',
  },
};

type Plain = Omit<BuildingStats, 'side' | 'solid' | 'targetable' | 'trains' | 'dropOff' | 'supply' | 'power'> &
  Partial<Pick<BuildingStats, 'solid' | 'targetable' | 'trains' | 'dropOff' | 'supply' | 'power'>>;

const ours = (b: Plain): BuildingStats => ({ side: 0, solid: true, targetable: true, trains: [], dropOff: false, supply: 0, power: 0, ...b });
const theirs = (b: Plain): BuildingStats => ({ ...ours(b), side: 1 });
const lineOf = (cost: number, time: number, hp: number, armour: number): Plain => ({ cost, time, hp, armour, size: 1, line: true });

export const BUILDINGS: Readonly<Record<BuildingKind, BuildingStats>> = {
  hq: ours({ cost: 400, time: 90, supply: 10, power: 5, hp: 1500, armour: 1, size: 3, trains: ['engineer'], dropOff: true }),
  generator: ours({ cost: 100, time: 20, power: 10, hp: 400, armour: 1, size: 2 }),
  quarters: ours({ cost: 100, time: 20, supply: 8, power: -1, hp: 500, armour: 1, size: 2 }),
  barracks: ours({ cost: 150, time: 40, power: -2, hp: 1000, armour: 1, size: 3, trains: ['rifleman'] }),
  depot: ours({ cost: 200, time: 45, power: -3, hp: 1100, armour: 1, size: 3, trains: ['tank'] }),
  fence: ours(lineOf(10, 4, 120, 0)),
  wall: ours(lineOf(30, 8, 600, 4)),
  sandbags: ours({ ...lineOf(15, 5, 250, 2), cover: { reach: 1.5, share: 0.5 } }),
  trench: ours({ ...lineOf(20, 8, 400, 0), solid: false, targetable: false, cover: { reach: 0.5, share: 0.5 } }),
  mg: ours({
    cost: 100, time: 25, hp: 500, armour: 2, size: 2, weapon: { damage: 4, range: 6, cooldown: 0.2, look: 'mg' },
  }),
  bunker: ours({ cost: 150, time: 30, hp: 1200, armour: 4, size: 2, holds: 4 }),
  tower: ours({
    cost: 175, time: 35, power: -3, hp: 900, armour: 3, size: 2, powered: true,
    weapon: { damage: 35, range: 8, cooldown: 2.4, splash: 0.7, look: 'cannon' },
  }),
  flak: ours({
    cost: 125, time: 25, power: -2, hp: 600, armour: 2, size: 2, powered: true,
    weapon: { damage: 12, range: 9, cooldown: 0.5, splash: 0.6, hits: 'air', look: 'flak' },
  }),
  hive: theirs({ cost: 400, time: 90, supply: 10, hp: 2000, armour: 1, size: 3, trains: ['drone'], dropOff: true }),
  nest: theirs({ cost: 150, time: 35, supply: 8, hp: 800, armour: 1, size: 2, trains: ['warrior', 'spitter', 'glider'] }),
};

/** What a side's workers can build: the base, and (the commander) the defences of doc 129. */
export const BUILDS: Readonly<Record<Side, readonly BuildingKind[]>> = {
  0: ['generator', 'quarters', 'barracks', 'depot', 'hq', 'fence', 'wall', 'sandbags', 'trench', 'mg', 'bunker', 'tower', 'flak'],
  1: ['nest', 'hive'],
};
export const BASE_KINDS: readonly BuildingKind[] = ['generator', 'quarters', 'barracks', 'depot', 'hq'];
export const DEFENCE_KINDS: readonly BuildingKind[] = ['fence', 'wall', 'sandbags', 'trench', 'mg', 'bunker', 'tower', 'flak'];

/** Which weapons can hit which targets (doc 130). */
export function canHit(w: Weapon, air: boolean): boolean {
  const h = w.hits ?? 'ground';
  return h === 'both' || (h === 'air') === air;
}

export const MAIN: Readonly<Record<Side, BuildingKind>> = { 0: 'hq', 1: 'hive' };

export const SUPPLY_MAX = 100;
export const MINE_TIME = 2.5;
export const CARRY = 5;
export const QUEUE_MAX = 5;
/** A site starts with this share of its hit points. */
export const SITE_HP = 0.1;
