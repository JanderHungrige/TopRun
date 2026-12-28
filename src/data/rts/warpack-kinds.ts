import { melee, theirs, unit } from './kind-helpers';
import type { BuildingStats, UnitStats } from './match-kinds';

// The Warpacks (doc 155, DE "Rotten"): the orc-like enemy family's units and buildings. Their `fuel` prices are paid in
// scrap, looted from wrecks and heaps (doc 157). Start values, tuned in the fight lab (doc 158).

export type WarpackUnit = 'scav' | 'brawler' | 'lobber' | 'sapper' | 'ringleader' | 'kite' | 'walker';
export type WarpackBuilding = 'camp' | 'pit' | 'yard';

/** Warpack squads earn their ranks at this share of doc 152's steps. */
const PACE = 0.6;

export const WARPACK_UNITS: Readonly<Record<WarpackUnit, UnitStats>> = {
  scav: unit({
    side: 1, cost: 50, time: 12, supply: 1, hp: 45, armour: 0, speed: 2.5, radius: 0.3, sight: 7, weapon: melee(4, 1.2),
    worker: true, madeBy: 'camp',
  }),
  brawler: unit({
    side: 1, cost: 200, time: 24, supply: 3, hp: 280, squad: 5, vetPace: PACE, armour: 1, speed: 2.6, radius: 0.6,
    sight: 8, weapon: melee(7, 1), madeBy: 'pit',
  }),
  lobber: unit({
    side: 1, cost: 100, fuel: 25, time: 24, supply: 3, hp: 150, squad: 3, vetPace: PACE, armour: 0, speed: 2.2,
    radius: 0.5, sight: 8, madeBy: 'pit',
    weapon: { damage: 8, range: 5.5, cooldown: 2.4, splash: 0.5, vsLarge: 20, hits: 'both', look: 'charge' },
  }),
  sapper: unit({
    side: 1, cost: 50, fuel: 25, time: 14, supply: 1, hp: 50, armour: 0, speed: 3.3, radius: 0.35, sight: 8, madeBy: 'pit',
    weapon: { damage: 50, range: 0.3, cooldown: 0.5, splash: 1.5, vsBuilding: 600, once: true, look: 'blast' },
  }),
  ringleader: unit({
    side: 1, cost: 175, fuel: 50, time: 35, supply: 4, hp: 450, armour: 2, speed: 2.4, radius: 0.45, sight: 9,
    weapon: melee(24, 1.2), madeBy: 'pit', large: true,
  }),
  kite: unit({
    side: 1, cost: 100, fuel: 40, time: 24, supply: 2, hp: 100, armour: 0, speed: 3.4, radius: 0.4, sight: 9, madeBy: 'yard',
    weapon: { damage: 8, range: 3, cooldown: 0.9, vsBuilding: 6, hits: 'both', look: 'mg' }, air: true, metal: true,
  }),
  walker: unit({
    side: 1, cost: 200, fuel: 150, time: 45, supply: 6, hp: 600, armour: 3, speed: 1.5, radius: 0.75, sight: 9, madeBy: 'yard',
    weapon: { damage: 32, range: 8.5, cooldown: 2.5, splash: 0.8, vsBuilding: 30, look: 'cannon' }, large: true, metal: true,
  }),
};

export const WARPACK_BUILDINGS: Readonly<Record<WarpackBuilding, BuildingStats>> = {
  camp: theirs({ cost: 400, time: 90, supply: 10, hp: 2000, armour: 2, size: 3, trains: ['scav'], dropOff: true, sight: 10 }),
  pit: theirs({
    cost: 150, time: 35, supply: 8, hp: 900, armour: 1, size: 2, sight: 7, trains: ['brawler', 'lobber', 'sapper', 'ringleader'],
  }),
  yard: theirs({ cost: 150, fuel: 50, time: 40, hp: 1000, armour: 2, size: 3, sight: 7, trains: ['kite', 'walker'], dropOff: true,
    presses: 1.25 }),
};
