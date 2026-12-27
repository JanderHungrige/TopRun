// What every unit and building of a Ground Command match costs and can do (docs 123, 124). Working names; the
// faction's real names and looks come with the art pass (initiative ground-command, wave 6). Distances in cells,
// speeds in cells a second, times in seconds; weapon range is from edge to edge.

export type Side = 0 | 1; // 0 = the commander (the player), 1 = the hive
export const SIDES: readonly Side[] = [0, 1];

export type UnitKind = 'engineer' | 'rifleman' | 'tank' | 'drone' | 'warrior' | 'spitter';
export type BuildingKind = 'hq' | 'generator' | 'barracks' | 'depot' | 'hive' | 'nest';

export interface Weapon {
  damage: number;
  range: number;
  cooldown: number;
  /** Cells round the target that take half the damage too. */
  splash?: number;
  /** Extra damage against vehicles. */
  vsVehicle?: number;
  /** For the scene's shot effects. */
  look: 'rifle' | 'cannon' | 'acid' | 'melee';
}

export interface UnitStats {
  side: Side;
  cost: number;
  time: number;
  power: number;
  hp: number;
  armour: number;
  speed: number;
  radius: number;
  sight: number;
  weapon: Weapon;
  worker: boolean;
  /** Turns its hull and aims a turret (else it faces where it goes). */
  vehicle: boolean;
  madeBy: BuildingKind;
}

export interface BuildingStats {
  side: Side;
  cost: number;
  time: number;
  /** Power it gives when finished. */
  power: number;
  hp: number;
  armour: number;
  size: number;
  trains: readonly UnitKind[];
  /** Workers bring minerals here. */
  dropOff: boolean;
}

const melee = (damage: number, cooldown: number): Weapon => ({ damage, range: 0.3, cooldown, look: 'melee' });

export const UNITS: Readonly<Record<UnitKind, UnitStats>> = {
  engineer: {
    side: 0, cost: 50, time: 12, power: 1, hp: 40, armour: 0, speed: 2.4, radius: 0.3, sight: 7,
    weapon: melee(4, 1.2), worker: true, vehicle: false, madeBy: 'hq',
  },
  rifleman: {
    side: 0, cost: 50, time: 18, power: 1, hp: 45, armour: 0, speed: 2.2, radius: 0.3, sight: 8,
    weapon: { damage: 6, range: 5, cooldown: 0.9, look: 'rifle' }, worker: false, vehicle: false, madeBy: 'barracks',
  },
  tank: {
    side: 0, cost: 150, time: 30, power: 3, hp: 200, armour: 2, speed: 1.8, radius: 0.5, sight: 9,
    weapon: { damage: 30, range: 6.5, cooldown: 1.8, splash: 0.6, look: 'cannon' }, worker: false, vehicle: true,
    madeBy: 'depot',
  },
  drone: {
    side: 1, cost: 50, time: 12, power: 1, hp: 40, armour: 0, speed: 2.4, radius: 0.3, sight: 7,
    weapon: melee(4, 1.2), worker: true, vehicle: false, madeBy: 'hive',
  },
  warrior: {
    side: 1, cost: 50, time: 16, power: 1, hp: 70, armour: 1, speed: 2.9, radius: 0.35, sight: 8,
    weapon: melee(8, 0.8), worker: false, vehicle: false, madeBy: 'nest',
  },
  spitter: {
    side: 1, cost: 75, time: 20, power: 2, hp: 70, armour: 0, speed: 2.3, radius: 0.35, sight: 9,
    weapon: { damage: 9, range: 7, cooldown: 1.6, vsVehicle: 24, look: 'acid' }, worker: false, vehicle: false,
    madeBy: 'nest',
  },
};

export const BUILDINGS: Readonly<Record<BuildingKind, BuildingStats>> = {
  hq: { side: 0, cost: 400, time: 90, power: 10, hp: 1500, armour: 1, size: 3, trains: ['engineer'], dropOff: true },
  generator: { side: 0, cost: 100, time: 20, power: 8, hp: 400, armour: 1, size: 2, trains: [], dropOff: false },
  barracks: { side: 0, cost: 150, time: 40, power: 0, hp: 1000, armour: 1, size: 3, trains: ['rifleman'], dropOff: false },
  depot: { side: 0, cost: 200, time: 45, power: 0, hp: 1100, armour: 1, size: 3, trains: ['tank'], dropOff: false },
  hive: { side: 1, cost: 400, time: 90, power: 10, hp: 2000, armour: 1, size: 3, trains: ['drone'], dropOff: true },
  nest: { side: 1, cost: 150, time: 35, power: 8, hp: 800, armour: 1, size: 2, trains: ['warrior', 'spitter'], dropOff: false },
};

/** What a side's workers can build. */
export const BUILDS: Readonly<Record<Side, readonly BuildingKind[]>> = {
  0: ['generator', 'barracks', 'depot', 'hq'],
  1: ['nest', 'hive'],
};

/** The building whose loss ends the match for a side. */
export const MAIN: Readonly<Record<Side, BuildingKind>> = { 0: 'hq', 1: 'hive' };

export const POWER_MAX = 100;
export const MINE_TIME = 2.5;
export const CARRY = 5;
export const QUEUE_MAX = 5;
/** A site starts with this share of its hit points. */
export const SITE_HP = 0.1;
