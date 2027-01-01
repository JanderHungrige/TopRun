import { melee, theirs, unit } from './kind-helpers';
import type { BuildingStats, UnitStats, Weapon } from './match-kinds';

// The Ice Hewers (doc 274, DE "Eishauer"): the winter's own people. Their `fuel` prices are paid in blue ice, which grows on
// their halls in the cold (`presses`, ice-coat.ts), and their `shield` is a coat of ice that the cold mends and a fire melts.

export type HewerUnit =
  | 'cutter' | 'axer' | 'icethrower' | 'damper' | 'driftstalker' | 'stormcaller' | 'sledge' | 'stormbird' | 'shagback' | 'glacier';
export type HewerBuilding = 'icehall' | 'lodge' | 'sledyard' | 'icesling' | 'spearmast';

/** Their squads earn their ranks like everybody's but the Warpacks. */
const hewn = (w: Omit<Weapon, 'look'>): Weapon => ({ ...w, look: 'iceblock' });

const SQUADS: Readonly<Record<'axer' | 'icethrower' | 'damper' | 'driftstalker', UnitStats>> = {
  axer: unit({
    side: 1, cost: 175, time: 24, supply: 3, hp: 170, shield: 100, squad: 4, armour: 1, speed: 2.5, radius: 0.6, sight: 8,
    weapon: melee(7, 1.1), madeBy: 'lodge',
  }),
  icethrower: unit({
    side: 1, cost: 100, fuel: 25, time: 24, supply: 3, hp: 105, shield: 55, squad: 3, armour: 0, speed: 2.2, radius: 0.5, sight: 8,
    madeBy: 'lodge', weapon: hewn({ damage: 8, vsLarge: 14, range: 5.5, cooldown: 2.4, splash: 0.4, hits: 'both', chills: 6 }),
  }),
  damper: unit({
    side: 1, cost: 75, fuel: 25, time: 18, supply: 2, hp: 85, shield: 55, squad: 2, armour: 0, speed: 3, radius: 0.45, sight: 9,
    madeBy: 'lodge', weapon: { damage: 4, range: 3.5, cooldown: 1.2, chills: 10, douses: true, look: 'snow' },
  }),
  driftstalker: unit({
    side: 1, cost: 125, fuel: 25, time: 24, supply: 2, hp: 110, shield: 65, squad: 3, armour: 0, speed: 2.7, radius: 0.5, sight: 9,
    madeBy: 'lodge', camo: true, weapon: melee(10, 1.1),
  }),
};

export const HEWER_UNITS: Readonly<Record<HewerUnit, UnitStats>> = {
  cutter: unit({
    side: 1, cost: 50, time: 12, supply: 1, hp: 40, shield: 10, armour: 0, speed: 2.5, radius: 0.3, sight: 7, weapon: melee(4, 1.2),
    worker: true, madeBy: 'icehall',
  }),
  ...SQUADS,
  stormcaller: unit({
    side: 1, cost: 175, fuel: 75, time: 36, supply: 4, hp: 400, shield: 220, armour: 2, speed: 2.2, radius: 0.45, sight: 9,
    weapon: melee(18, 1.3), madeBy: 'lodge', large: true, callsSnow: true,
  }),
  sledge: unit({
    side: 1, cost: 100, fuel: 40, time: 22, supply: 2, hp: 135, shield: 80, armour: 1, speed: 3.6, radius: 0.55, sight: 10, madeBy: 'sledyard',
    weapon: { damage: 9, vsLarge: 26, range: 5.5, cooldown: 2.2, snare: 2, look: 'harpoon' }, vehicle: true,
  }),
  stormbird: unit({
    side: 1, cost: 100, fuel: 40, time: 24, supply: 2, hp: 75, shield: 35, armour: 0, speed: 3.4, radius: 0.45, sight: 9, madeBy: 'sledyard',
    weapon: { damage: 8, vsBuilding: 4, range: 3, cooldown: 0.9, hits: 'both', look: 'icicle' }, air: true,
  }),
  shagback: unit({
    side: 1, cost: 225, fuel: 125, time: 45, supply: 6, hp: 560, shield: 280, armour: 2, speed: 1.8, radius: 0.8, sight: 8, madeBy: 'sledyard',
    weapon: { damage: 30, vsBuilding: 40, range: 0.4, cooldown: 1.7, splash: 0.8, look: 'melee' }, large: true,
  }),
  glacier: unit({
    side: 1, cost: 175, fuel: 100, time: 40, supply: 4, hp: 140, shield: 85, armour: 1, speed: 1.3, radius: 0.65, sight: 8, madeBy: 'sledyard',
    weapon: hewn({ damage: 32, vsBuilding: 30, range: 11, minRange: 3, cooldown: 4, splash: 1.2, chills: 12 }), vehicle: true, large: true,
  }),
};

export const HEWER_BUILDINGS: Readonly<Record<HewerBuilding, BuildingStats>> = {
  icehall: theirs({
    cost: 400, time: 90, supply: 10, hp: 1600, shield: 400, armour: 2, size: 3, trains: ['cutter'], dropOff: true, sight: 10, presses: 0.5,
  }),
  lodge: theirs({
    cost: 150, time: 35, supply: 8, hp: 750, shield: 150, armour: 1, size: 2, sight: 7,
    trains: ['axer', 'icethrower', 'damper', 'driftstalker', 'stormcaller'],
  }),
  sledyard: theirs({
    cost: 150, fuel: 50, time: 40, hp: 850, shield: 150, armour: 2, size: 3, sight: 7, dropOff: true, presses: 0.9,
    trains: ['sledge', 'stormbird', 'shagback', 'glacier'],
  }),
  // its two defences: a ring of blocks round a bent bow-arm, a mast with a bundle of spears of ice
  icesling: theirs({
    cost: 125, time: 30, hp: 560, shield: 140, armour: 1, size: 2, sight: 8,
    weapon: hewn({ damage: 18, vsLarge: 10, range: 6, cooldown: 2, splash: 0.5, chills: 5 }),
  }),
  spearmast: theirs({
    cost: 100, time: 25, hp: 440, shield: 110, armour: 1, size: 2, sight: 10,
    weapon: { damage: 10, range: 9, cooldown: 0.5, splash: 0.5, hits: 'air', look: 'icicle' },
  }),
};
