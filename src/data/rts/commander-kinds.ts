import { unit, UNARMED } from './kind-helpers';
import type { UnitStats } from './match-kinds';

// The commander's units (docs 123, 124, 130, 135, 152, 167–170, 188, 189, 193–196): the first army, wave 10's new roles
// and waves 14's and 15's. Start values, tuned in the fight lab and by the bot sweeps (docs 172, 192). The pioneer team keeps the engineer's id, so its art and every
// older test still fit (doc 167).

export type CommanderUnit =
  | 'engineer' | 'crawler' | 'rifleman' | 'rocket' | 'medic' | 'sniper' | 'flamer' | 'mortar' | 'commando'
  | 'tank' | 'artillery' | 'buggy' | 'ambulance' | 'carrier' | 'flakTank' | 'minelayer' | 'stomper' | 'gunship' | 'lifter'
  | 'strafer' | 'kitchen';

export const COMMANDER_UNITS: Readonly<Record<CommanderUnit, UnitStats>> = {
  engineer: unit({
    side: 0, cost: 75, time: 18, supply: 1, hp: 135, squad: 3, armour: 0, speed: 2.3, radius: 0.5, sight: 7,
    weapon: { damage: 3, range: 4, cooldown: 1.2, look: 'rifle' }, worker: true, job: 'build', madeBy: 'hq',
  }),
  crawler: unit({
    side: 0, cost: 50, time: 14, supply: 1, hp: 120, armour: 1, speed: 2.2, radius: 0.45, sight: 6, weapon: UNARMED,
    worker: true, job: 'gather', haul: 2, vehicle: true, madeBy: 'hq',
  }),
  rifleman: unit({
    side: 0, cost: 200, time: 30, supply: 4, hp: 225, squad: 5, armour: 0, speed: 2.2, radius: 0.6, sight: 8,
    madeBy: 'barracks', weapon: { damage: 5, range: 5, cooldown: 0.9, hits: 'both', perLevel: 1, look: 'rifle' },
  }),
  rocket: unit({
    side: 0, cost: 160, fuel: 60, time: 32, supply: 3, hp: 150, squad: 3, armour: 0, speed: 2.1, radius: 0.5, sight: 8,
    madeBy: 'barracks', weapon: { damage: 13, range: 7, cooldown: 1.8, vsLarge: 23, hits: 'both', perLevel: 2, look: 'rocket' },
  }),
  medic: unit({
    side: 0, cost: 100, time: 22, supply: 2, hp: 100, squad: 2, armour: 0, speed: 2.3, radius: 0.45, sight: 8,
    weapon: UNARMED, heal: { rate: 6, reach: 3 }, madeBy: 'barracks',
  }),
  sniper: unit({
    side: 0, cost: 125, fuel: 25, time: 30, supply: 2, hp: 110, squad: 2, armour: 0, speed: 2.1, radius: 0.45, sight: 11,
    madeBy: 'barracks', camo: true,
    weapon: { damage: 6, vsInfantry: 34, range: 9, cooldown: 2.8, perLevel: 3, look: 'rifle' },
  }),
  flamer: unit({
    side: 0, cost: 150, fuel: 25, time: 28, supply: 2, hp: 160, squad: 2, armour: 1, speed: 2.1, radius: 0.45, sight: 7,
    madeBy: 'barracks', weapon: { damage: 8, range: 2.5, cooldown: 0.6, splash: 0.9, burns: true, perLevel: 1, look: 'flame' },
  }),
  mortar: unit({
    side: 0, cost: 150, fuel: 50, time: 32, supply: 2, hp: 120, squad: 2, armour: 0, speed: 1.9, radius: 0.45, sight: 8,
    madeBy: 'barracks', smokes: true,
    weapon: { damage: 18, range: 9, minRange: 2.5, cooldown: 3, splash: 1.2, vsBuilding: 6, perLevel: 2, look: 'mortar' },
  }),
  commando: unit({
    side: 0, cost: 150, fuel: 75, time: 35, supply: 2, hp: 140, squad: 2, armour: 1, speed: 2.5, radius: 0.45, sight: 9,
    madeBy: 'barracks', camo: true, sneaks: true, demolishes: true,
    weapon: { damage: 6, range: 4.5, cooldown: 0.5, perLevel: 1, look: 'rifle' },
  }),
  tank: unit({
    side: 0, cost: 150, fuel: 50, time: 30, supply: 3, hp: 200, armour: 2, speed: 1.8, radius: 0.5, sight: 9, madeBy: 'depot',
    weapon: { damage: 30, range: 6.5, cooldown: 1.8, splash: 0.6, perLevel: 3, look: 'cannon' }, vehicle: true, large: true,
  }),
  artillery: unit({
    side: 0, cost: 150, fuel: 100, time: 40, supply: 3, hp: 140, armour: 1, speed: 1.4, radius: 0.55, sight: 8, madeBy: 'depot',
    weapon: { damage: 40, range: 11, minRange: 3, cooldown: 3.5, splash: 1.2, vsBuilding: 20, perLevel: 5, look: 'cannon' },
    vehicle: true, large: true, smokes: true,
  }),
  buggy: unit({
    side: 0, cost: 75, fuel: 25, time: 18, supply: 2, hp: 110, armour: 1, speed: 4.2, radius: 0.45, sight: 12, madeBy: 'depot',
    weapon: { damage: 3, range: 5, cooldown: 0.4, perLevel: 1, look: 'mg' }, vehicle: true, flare: true,
  }),
  ambulance: unit({
    side: 0, cost: 125, fuel: 25, time: 25, supply: 2, hp: 260, armour: 2, speed: 2.6, radius: 0.5, sight: 8,
    weapon: UNARMED, heal: { rate: 10, reach: 4 }, vehicle: true, madeBy: 'depot',
  }),
  /** The winter's field kitchen (doc 267): a stove on wheels. */
  kitchen: unit({
    side: 0, cost: 100, time: 22, supply: 2, hp: 220, armour: 1, speed: 2.4, radius: 0.5, sight: 8, weapon: UNARMED, vehicle: true, madeBy: 'hq',
  }),
  carrier: unit({
    side: 0, cost: 125, fuel: 50, time: 28, supply: 3, hp: 320, armour: 3, speed: 2.8, radius: 0.55, sight: 8, madeBy: 'depot',
    weapon: { damage: 4, range: 5.5, cooldown: 0.35, perLevel: 1, look: 'mg' }, vehicle: true, large: true, holds: 5,
  }),
  flakTank: unit({
    side: 0, cost: 150, fuel: 75, time: 30, supply: 3, hp: 240, armour: 2, speed: 2.3, radius: 0.55, sight: 10, madeBy: 'depot',
    weapon: { damage: 11, range: 8.5, cooldown: 0.45, splash: 0.6, vsLarge: 6, hits: 'air', perLevel: 2, look: 'flak' },
    vehicle: true, large: true,
  }),
  minelayer: unit({
    side: 0, cost: 100, fuel: 50, time: 25, supply: 2, hp: 260, armour: 2, speed: 2.6, radius: 0.55, sight: 8, madeBy: 'depot',
    weapon: UNARMED, vehicle: true, large: true, lays: true,
  }),
  stomper: unit({
    side: 0, cost: 300, fuel: 150, time: 55, supply: 6, hp: 700, armour: 4, speed: 1.5, radius: 0.7, sight: 9, madeBy: 'depot',
    weapon: { damage: 18, vsLarge: 12, range: 6.5, cooldown: 0.8, splash: 0.5, perLevel: 2, look: 'cannon' },
    antiAir: { damage: 16, vsLarge: 10, range: 8, cooldown: 0.8, hits: 'air', perLevel: 2, look: 'rocket' },
    vehicle: true, large: true, stride: true,
  }),
  gunship: unit({
    side: 0, cost: 200, fuel: 125, time: 45, supply: 4, hp: 220, armour: 1, speed: 3, radius: 0.6, sight: 10, madeBy: 'airfield',
    weapon: { damage: 9, range: 5, cooldown: 0.5, perLevel: 1, look: 'mg' }, vehicle: true, air: true, large: true,
  }),
  lifter: unit({
    side: 0, cost: 150, fuel: 100, time: 35, supply: 3, hp: 260, armour: 1, speed: 3.4, radius: 0.7, sight: 9, madeBy: 'airfield',
    weapon: UNARMED, vehicle: true, air: true, large: true, holds: 8,
  }),
  strafer: unit({
    side: 0, cost: 200, fuel: 125, time: 40, supply: 4, hp: 200, armour: 1, speed: 4.2, radius: 0.6, sight: 9, madeBy: 'airfield',
    weapon: { damage: 36, vsLarge: 30, vsBuilding: 20, range: 5, cooldown: 5, perLevel: 4, look: 'salvo' },
    vehicle: true, air: true, large: true,
  }),
};
