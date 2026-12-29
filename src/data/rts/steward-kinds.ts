import { theirs, UNARMED, unit } from './kind-helpers';
import type { BuildingStats, UnitStats, Weapon } from './match-kinds';

// The Stewards (doc 160, DE "Aufseher"): the high-tech enemy family's units and buildings — few, dear beings with
// shields (doc 161) on a glowing ground (doc 162), rifts and a renewal gate (doc 163). Their `fuel` prices are paid in
// light, which their ground gives. Start values, tuned in the fight lab (doc 164).

export type StewardUnit =
  | 'gleaner' | 'lancer' | 'seer' | 'caller' | 'skimmer' | 'bulwark'
  | 'duelist' | 'glint' | 'piercer' | 'binder' | 'weaver' | 'shroud'
  | 'glimmer' | 'dart' | 'ferry' | 'sail' | 'luminary';
export type StewardBuilding = 'beacon' | 'chamber' | 'spire' | 'cradle' | 'renewal' | 'rift' | 'ward' | 'corona';

const beam = (damage: number, range: number, cooldown: number, more: Partial<Weapon> = {}): Weapon => ({
  damage, range, cooldown, look: 'beam', ...more,
});

/** The light chamber's six of wave 17 (doc 204): each one being, none metal. */
const CHAMBER_TWO: Readonly<Record<'duelist' | 'glint' | 'piercer' | 'binder' | 'weaver' | 'shroud', UnitStats>> = {
  duelist: unit({
    side: 1, cost: 100, time: 22, supply: 2, hp: 60, shield: 80, armour: 1, speed: 3, radius: 0.45, sight: 8,
    weapon: { damage: 14, range: 0.4, cooldown: 1, look: 'blade' }, madeBy: 'chamber',
  }),
  glint: unit({
    side: 1, cost: 125, fuel: 25, time: 26, supply: 2, hp: 70, shield: 60, armour: 1, speed: 2.4, radius: 0.45, sight: 9,
    weapon: beam(8, 8, 0.5, { vsLarge: 6, hits: 'air' }), madeBy: 'chamber',
  }),
  piercer: unit({
    side: 1, cost: 150, fuel: 50, time: 32, supply: 3, hp: 100, shield: 90, armour: 1, speed: 2, radius: 0.45, sight: 8,
    weapon: { damage: 10, vsLarge: 44, range: 6, cooldown: 1.6, look: 'lance' }, madeBy: 'chamber',
  }),
  binder: unit({
    side: 1, cost: 125, fuel: 50, time: 28, supply: 2, hp: 70, shield: 70, armour: 0, speed: 2.2, radius: 0.45, sight: 8,
    weapon: { damage: 6, range: 7, cooldown: 1.4, snare: 2, look: 'bind' }, madeBy: 'chamber',
  }),
  weaver: unit({
    side: 1, cost: 100, fuel: 25, time: 26, supply: 2, hp: 60, shield: 80, armour: 0, speed: 2.4, radius: 0.45, sight: 8,
    weapon: UNARMED, weave: 4, madeBy: 'chamber',
  }),
  shroud: unit({
    side: 1, cost: 150, fuel: 75, time: 34, supply: 3, hp: 80, shield: 100, armour: 0, speed: 2, radius: 0.5, sight: 8,
    weapon: UNARMED, veil: 3, madeBy: 'chamber',
  }),
};

/** The cradle's five of wave 17 (doc 205). */
const CRADLE_TWO: Readonly<Record<'glimmer' | 'dart' | 'ferry' | 'sail' | 'luminary', UnitStats>> = {
  glimmer: unit({
    side: 1, cost: 75, fuel: 25, time: 20, supply: 1, hp: 40, shield: 40, armour: 0, speed: 4, radius: 0.35, sight: 13,
    weapon: UNARMED, detects: 7, madeBy: 'cradle', air: true,
  }),
  dart: unit({
    side: 1, cost: 125, fuel: 50, time: 26, supply: 2, hp: 70, shield: 60, armour: 0, speed: 4.4, radius: 0.4, sight: 9,
    weapon: beam(9, 5, 0.6, { vsLarge: 4, hits: 'air' }), madeBy: 'cradle', air: true,
  }),
  ferry: unit({
    side: 1, cost: 150, fuel: 50, time: 34, supply: 2, hp: 120, shield: 120, armour: 1, speed: 3, radius: 0.7, sight: 9,
    weapon: UNARMED, holds: 6, madeBy: 'cradle', air: true, large: true,
  }),
  sail: unit({
    side: 1, cost: 200, fuel: 100, time: 44, supply: 4, hp: 160, shield: 200, armour: 1, speed: 1.8, radius: 0.75, sight: 9,
    weapon: { damage: 20, vsBuilding: 15, range: 5, cooldown: 1.8, splash: 0.6, look: 'sear' }, madeBy: 'cradle', air: true,
    large: true,
  }),
  luminary: unit({
    side: 1, cost: 300, fuel: 200, time: 60, supply: 8, hp: 350, shield: 500, armour: 2, speed: 1.3, radius: 0.8, sight: 10,
    weapon: beam(24, 8, 1.6, { hits: 'both', chain: 2, look: 'chain' }), madeBy: 'cradle', large: true,
  }),
};

export const STEWARD_UNITS: Readonly<Record<StewardUnit, UnitStats>> = {
  gleaner: unit({
    side: 1, cost: 50, time: 12, supply: 1, hp: 30, shield: 20, armour: 0, speed: 2.6, radius: 0.3, sight: 7,
    weapon: { ...beam(4, 0.3, 1.2), look: 'melee' }, worker: true, madeBy: 'beacon',
  }),
  lancer: unit({
    side: 1, cost: 125, time: 26, supply: 2, hp: 70, shield: 60, armour: 1, speed: 2.3, radius: 0.45, sight: 8,
    weapon: beam(14, 6, 1.5, { hits: 'both' }), madeBy: 'chamber',
  }),
  seer: unit({
    side: 1, cost: 150, fuel: 75, time: 36, supply: 3, hp: 80, shield: 60, armour: 0, speed: 1.8, radius: 0.45, sight: 11,
    weapon: { damage: 20, range: 9, minRange: 3, cooldown: 3.2, splash: 1, vsLarge: 25, vsBuilding: 20, look: 'orb' },
    madeBy: 'chamber',
  }),
  caller: unit({
    side: 1, cost: 150, fuel: 100, time: 40, supply: 4, hp: 150, shield: 150, armour: 1, speed: 2.2, radius: 0.5, sight: 9,
    weapon: beam(10, 5, 1.2, { hits: 'both' }), madeBy: 'chamber', large: true,
  }),
  skimmer: unit({
    side: 1, cost: 125, fuel: 50, time: 28, supply: 2, hp: 80, shield: 60, armour: 0, speed: 3.6, radius: 0.4, sight: 9,
    weapon: beam(10, 4, 1, { hits: 'both', vsBuilding: 4 }), madeBy: 'cradle', air: true,
  }),
  bulwark: unit({
    side: 1, cost: 200, fuel: 125, time: 50, supply: 6, hp: 250, shield: 300, armour: 3, speed: 1.4, radius: 0.8, sight: 9,
    weapon: beam(30, 7, 2.2, { splash: 0.5, vsLarge: 20, vsBuilding: 20 }), madeBy: 'cradle', large: true,
  }),
  ...CHAMBER_TWO,
  ...CRADLE_TWO,
};

export const STEWARD_BUILDINGS: Readonly<Record<StewardBuilding, BuildingStats>> = {
  beacon: theirs({
    cost: 400, time: 90, supply: 10, hp: 1200, shield: 800, armour: 1, size: 3, trains: ['gleaner'], dropOff: true, sight: 10,
    glow: 9,
  }),
  chamber: theirs({
    cost: 150, time: 35, supply: 8, hp: 700, shield: 400, armour: 1, size: 2, sight: 7, trains: ['lancer', 'seer', 'caller', 'duelist', 'glint', 'piercer', 'binder', 'weaver', 'shroud'],
  }),
  spire: theirs({ cost: 100, time: 25, hp: 300, shield: 300, armour: 1, size: 1, sight: 7, glow: 5, field: 6 }),
  cradle: theirs({ cost: 150, fuel: 75, time: 40, hp: 800, shield: 400, armour: 1, size: 3, sight: 7, trains: ['skimmer', 'bulwark', 'glimmer', 'dart', 'ferry', 'sail', 'luminary'] }),
  renewal: theirs({ cost: 200, fuel: 100, time: 50, hp: 900, shield: 500, armour: 1, size: 2, sight: 7, pods: 4 }),
  rift: theirs({ cost: 0, fuel: 50, time: 3, hp: 250, armour: 0, size: 2, sight: 6, solid: false }),
  // its two defences (doc 218): a floating crystal that burns the ground, a ring of light that lashes fliers
  ward: theirs({ cost: 125, time: 30, hp: 400, shield: 400, armour: 1, size: 2, sight: 8, weapon: beam(20, 7, 1.5) }),
  corona: theirs({
    cost: 100, time: 25, hp: 350, shield: 350, armour: 1, size: 2, sight: 10, weapon: beam(9, 9, 0.45, { hits: 'air', look: 'chain' }),
  }),
};
