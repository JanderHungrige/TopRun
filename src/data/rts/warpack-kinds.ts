import { melee, theirs, unit, UNARMED } from './kind-helpers';
import type { BuildingStats, UnitStats } from './match-kinds';

// The Warpacks (doc 155, DE "Rotten"): the orc-like enemy family's units and buildings. Their `fuel` prices are paid in
// scrap, looted from wrecks and heaps (doc 157). Start values, tuned in the fight lab (docs 158, 203). Wave 16's eleven
// are the pit's six (doc 199) and the scrapyard's five (doc 200).

export type WarpackUnit =
  | 'scav' | 'brawler' | 'lobber' | 'sapper' | 'ringleader' | 'kite' | 'walker'
  | 'gunner' | 'torch' | 'harpooner' | 'skulker' | 'patcher' | 'drummer'
  | 'racer' | 'rattler' | 'hauler' | 'blimp' | 'hurler';
export type WarpackBuilding = 'camp' | 'pit' | 'yard' | 'redoubt' | 'skyhook';

/** Warpack squads earn their ranks at this share of doc 152's steps. */
const PACE = 0.6;

/** The pit's six of wave 16 (doc 199). */
const PIT_TWO: Readonly<Record<'gunner' | 'torch' | 'harpooner' | 'skulker' | 'patcher' | 'drummer', UnitStats>> = {
  gunner: unit({
    side: 1, cost: 150, time: 24, supply: 3, hp: 170, squad: 4, vetPace: PACE, armour: 0, speed: 2.3, radius: 0.55,
    sight: 8, madeBy: 'pit', weapon: { damage: 5, range: 4.5, cooldown: 1, hits: 'both', look: 'slug' },
  }),
  torch: unit({
    side: 1, cost: 125, fuel: 25, time: 26, supply: 2, hp: 170, squad: 2, vetPace: PACE, armour: 1, speed: 2.2,
    radius: 0.45, sight: 7, madeBy: 'pit', weapon: { damage: 8, range: 2.5, cooldown: 0.6, splash: 0.9, burns: true, look: 'flame' },
  }),
  harpooner: unit({
    side: 1, cost: 125, fuel: 50, time: 28, supply: 3, hp: 190, squad: 3, vetPace: PACE, armour: 0, speed: 2.2,
    radius: 0.5, sight: 8, madeBy: 'pit', weapon: { damage: 9, vsLarge: 32, range: 6, cooldown: 2.2, snare: 2.5, look: 'harpoon' },
  }),
  skulker: unit({
    side: 1, cost: 125, fuel: 25, time: 24, supply: 2, hp: 150, squad: 3, vetPace: PACE, armour: 1, speed: 2.4,
    radius: 0.5, sight: 8, madeBy: 'pit', camo: true, weapon: { damage: 9, range: 3, cooldown: 1.3, splash: 0.4, look: 'slug' },
  }),
  patcher: unit({
    side: 1, cost: 100, time: 22, supply: 2, hp: 120, squad: 2, armour: 0, speed: 2.3, radius: 0.45, sight: 8,
    weapon: UNARMED, heal: { rate: 5, reach: 3 }, madeBy: 'pit',
  }),
  drummer: unit({
    side: 1, cost: 125, fuel: 50, time: 30, supply: 2, hp: 260, armour: 1, speed: 2.3, radius: 0.45, sight: 9,
    weapon: UNARMED, drums: true, madeBy: 'pit',
  }),
};

/** The scrapyard's five of wave 16 (doc 200): all welded from wrecks, all leave one. */
const YARD_TWO: Readonly<Record<'racer' | 'rattler' | 'hauler' | 'blimp' | 'hurler', UnitStats>> = {
  racer: unit({
    side: 1, cost: 75, fuel: 25, time: 18, supply: 2, hp: 130, armour: 1, speed: 4.4, radius: 0.45, sight: 11, madeBy: 'yard',
    weapon: { damage: 4, range: 4, cooldown: 0.4, look: 'slug' }, vehicle: true, metal: true,
  }),
  rattler: unit({
    side: 1, cost: 125, fuel: 50, time: 26, supply: 3, hp: 240, armour: 2, speed: 2.2, radius: 0.55, sight: 10, madeBy: 'yard',
    weapon: { damage: 10, vsLarge: 6, range: 8, cooldown: 0.45, splash: 0.5, hits: 'air', look: 'flak' },
    vehicle: true, large: true, metal: true,
  }),
  hauler: unit({
    side: 1, cost: 150, fuel: 50, time: 30, supply: 3, hp: 420, armour: 3, speed: 2.6, radius: 0.65, sight: 8, madeBy: 'yard',
    weapon: { damage: 4, range: 5, cooldown: 0.35, look: 'slug' }, holds: 10, vehicle: true, large: true, metal: true,
  }),
  blimp: unit({
    side: 1, cost: 175, fuel: 100, time: 40, supply: 4, hp: 380, armour: 1, speed: 1.6, radius: 0.7, sight: 9, madeBy: 'yard',
    weapon: { damage: 28, vsBuilding: 40, range: 0.8, cooldown: 3, splash: 1.1, look: 'bomb' }, air: true, large: true, metal: true,
  }),
  hurler: unit({
    side: 1, cost: 175, fuel: 100, time: 40, supply: 4, hp: 180, armour: 1, speed: 1.3, radius: 0.6, sight: 8, madeBy: 'yard',
    weapon: { damage: 38, vsBuilding: 30, range: 11, minRange: 3, cooldown: 4, splash: 1.2, look: 'hurl' },
    vehicle: true, large: true, metal: true,
  }),
};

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
  ...PIT_TWO,
  ...YARD_TWO,
};

export const WARPACK_BUILDINGS: Readonly<Record<WarpackBuilding, BuildingStats>> = {
  camp: theirs({ cost: 400, time: 90, supply: 10, hp: 2000, armour: 2, size: 3, trains: ['scav'], dropOff: true, sight: 10 }),
  pit: theirs({
    cost: 150, time: 35, supply: 8, hp: 900, armour: 1, size: 2, sight: 7,
    trains: ['brawler', 'lobber', 'sapper', 'ringleader', 'gunner', 'torch', 'harpooner', 'skulker', 'patcher', 'drummer'],
  }),
  yard: theirs({ cost: 150, fuel: 50, time: 40, hp: 1000, armour: 2, size: 3, sight: 7, dropOff: true,
    trains: ['kite', 'walker', 'racer', 'rattler', 'hauler', 'blimp', 'hurler'],
    presses: 1.25 }),
  // its two defences (doc 218): a scrap redoubt round a slug gun, a crane mast with a twin flak gun
  redoubt: theirs({
    cost: 125, time: 30, hp: 700, armour: 2, size: 2, sight: 8,
    weapon: { damage: 20, vsLarge: 8, range: 6, cooldown: 2, splash: 0.5, look: 'slug' },
  }),
  skyhook: theirs({
    cost: 100, time: 25, hp: 550, armour: 2, size: 2, sight: 10,
    weapon: { damage: 10, range: 9, cooldown: 0.5, splash: 0.6, hits: 'air', look: 'flak' },
  }),
};
