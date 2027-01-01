import { melee, theirs, UNARMED, unit } from './kind-helpers';
import type { BuildingStats, UnitStats } from './match-kinds';

// The Swarm (docs 125, 136, 150, DE "der Schwarm"): the beetle aliens' creatures and growths — many, cheap and fast,
// grown at the nest from the hive's drones, the bigger ones after the hive's evolutions. Wave 18 brings them from six
// kinds to seventeen (docs 209, 210). None is metal. Start values, tuned in the fight lab (doc 213).

export type SwarmUnit =
  | 'drone' | 'warrior' | 'spitter' | 'glider' | 'brute' | 'bombard'
  | 'burster' | 'quill' | 'delver' | 'spinner' | 'nurse' | 'borer' | 'maw'
  | 'feeler' | 'thorn' | 'bearer' | 'drifter';
export type SwarmBuilding = 'hive' | 'nest' | 'tap' | 'lasher' | 'stalk' | 'cocoon';

/** The first six (docs 125, 136). */
const BROOD_ONE: Readonly<Record<'drone' | 'warrior' | 'spitter' | 'glider' | 'brute' | 'bombard', UnitStats>> = {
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
};

/** Wave 18's seven on the ground (doc 209). */
const BROOD_TWO: Readonly<Record<'burster' | 'quill' | 'delver' | 'spinner' | 'nurse' | 'borer' | 'maw', UnitStats>> = {
  burster: unit({
    side: 1, cost: 50, fuel: 25, time: 14, supply: 1, hp: 55, armour: 0, speed: 4, radius: 0.3, sight: 7, madeBy: 'nest',
    weapon: { damage: 30, vsInfantry: 45, range: 0.3, cooldown: 1, splash: 1.5, once: true, look: 'burst' },
  }),
  quill: unit({
    side: 1, cost: 75, fuel: 25, time: 20, supply: 2, hp: 80, armour: 0, speed: 2.6, radius: 0.35, sight: 9, madeBy: 'nest',
    weapon: { damage: 9, vsLarge: 6, range: 7, cooldown: 0.6, hits: 'air', look: 'spine' },
  }),
  delver: unit({
    side: 1, cost: 125, fuel: 50, time: 26, supply: 2, hp: 140, armour: 1, speed: 2.4, radius: 0.4, sight: 8, madeBy: 'nest',
    camo: true, weapon: { damage: 20, range: 4, cooldown: 1.4, splash: 0.8, look: 'spine' },
  }),
  spinner: unit({
    side: 1, cost: 100, fuel: 50, time: 24, supply: 2, hp: 90, armour: 0, speed: 2.4, radius: 0.35, sight: 8, madeBy: 'nest',
    weapon: { damage: 5, range: 6, cooldown: 1.4, snare: 2, look: 'web' },
  }),
  nurse: unit({
    side: 1, cost: 100, fuel: 25, time: 22, supply: 2, hp: 90, armour: 0, speed: 2.4, radius: 0.4, sight: 8, madeBy: 'nest',
    weapon: UNARMED, heal: { rate: 6, reach: 3 },
  }),
  borer: unit({
    side: 1, cost: 150, fuel: 75, time: 30, supply: 3, hp: 200, armour: 1, speed: 2, radius: 0.45, sight: 8, madeBy: 'nest',
    weapon: { damage: 8, vsLarge: 75, range: 5, cooldown: 1.5, look: 'bore' },
  }),
  maw: unit({
    side: 1, cost: 300, fuel: 200, time: 55, supply: 8, hp: 1100, armour: 3, speed: 1.4, radius: 0.85, sight: 9,
    madeBy: 'nest', weapon: { ...melee(45, 1.6), range: 0.6, splash: 0.8, vsBuilding: 20, feeds: 0.3 }, large: true,
  }),
};

/** Wave 18's four fliers (doc 210). */
const WINGS_TWO: Readonly<Record<'feeler' | 'thorn' | 'bearer' | 'drifter', UnitStats>> = {
  feeler: unit({
    side: 1, cost: 75, fuel: 25, time: 20, supply: 1, hp: 60, armour: 0, speed: 3.6, radius: 0.35, sight: 12, madeBy: 'nest',
    weapon: UNARMED, detects: 7, air: true,
  }),
  thorn: unit({
    side: 1, cost: 125, fuel: 50, time: 24, supply: 2, hp: 90, armour: 0, speed: 4.2, radius: 0.4, sight: 9, madeBy: 'nest',
    weapon: { damage: 9, vsLarge: 5, range: 4.5, cooldown: 0.7, hits: 'air', look: 'spine' }, air: true,
  }),
  bearer: unit({
    side: 1, cost: 125, fuel: 50, time: 30, supply: 2, hp: 200, armour: 1, speed: 2.8, radius: 0.7, sight: 9, madeBy: 'nest',
    weapon: UNARMED, holds: 6, air: true, large: true,
  }),
  drifter: unit({
    side: 1, cost: 200, fuel: 100, time: 40, supply: 4, hp: 260, armour: 1, speed: 1.6, radius: 0.75, sight: 9, madeBy: 'nest',
    weapon: { damage: 22, vsBuilding: 18, range: 4, cooldown: 2, splash: 0.8, look: 'drip' }, air: true, large: true,
  }),
};

export const SWARM_UNITS: Readonly<Record<SwarmUnit, UnitStats>> = { ...BROOD_ONE, ...BROOD_TWO, ...WINGS_TWO };

export const SWARM_BUILDINGS: Readonly<Record<SwarmBuilding, BuildingStats>> = {
  hive: theirs({ cost: 400, time: 90, supply: 10, hp: 2000, armour: 1, size: 3, trains: ['drone'], dropOff: true, sight: 10 }),
  nest: theirs({
    cost: 150, time: 35, supply: 8, hp: 800, armour: 1, size: 2, sight: 7,
    trains: [
      'warrior', 'spitter', 'glider', 'brute', 'bombard', 'burster', 'quill', 'delver', 'spinner', 'nurse', 'borer', 'maw',
      'feeler', 'thorn', 'bearer', 'drifter',
    ],
  }),
  tap: theirs({ cost: 50, time: 20, hp: 450, armour: 1, size: 2, onVent: true }),
  /** A frozen nest (doc 269): nobody grows it, it sees nothing. */
  cocoon: theirs({ cost: 0, time: 1, hp: 260, armour: 0, size: 2, sight: 0 }),
  // its two defences (doc 218): a barbed mound for the ground, an acid stalk for the air
  lasher: theirs({
    cost: 100, time: 30, hp: 700, armour: 2, size: 2, sight: 7,
    weapon: { damage: 18, range: 3, cooldown: 1.1, splash: 0.4, look: 'spine' },
  }),
  stalk: theirs({
    cost: 75, time: 25, hp: 450, armour: 1, size: 2, sight: 9,
    weapon: { damage: 11, range: 8, cooldown: 0.7, splash: 0.5, hits: 'air', look: 'acid' },
  }),
};
