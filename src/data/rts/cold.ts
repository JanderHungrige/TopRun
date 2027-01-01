import type { Family } from './families';
import type { BuildingKind, UnitKind } from './match-kinds';

// The winter's numbers (doc 267): how long everybody's warmth lasts, how slow the cold makes them, and how far each source
// of heat reaches. Start values, tuned by playtests (doc 271).

/** How a people bears the cold: the seconds its warmth lasts on foot, and on wheels, tracks or in a large body; its pace once cold. */
export interface Hardiness {
  foot: number;
  ride: number;
  pace: number;
}

/** The commander's troops and each enemy family; the Stewards are never cold. */
export const HARDY: Readonly<Record<'ours' | Family, Hardiness | null>> = {
  ours: { foot: 40, ride: 80, pace: 0.65 },
  swarm: { foot: 60, ride: 90, pace: 0.75 },
  warpack: { foot: 120, ride: 120, pace: 0.85 },
  steward: null,
  hewer: null,
};

/** Seconds in which a cold unit is warm again beside a fire. */
export const WARM_UP = 4;
/** A cold building of the commander's trains and researches at this pace. */
export const COLD_WORK = 0.6;

/** What a building that stands finished warms, in cells round its middle; the heat plant only while it burns. */
export const WARMS: Readonly<Partial<Record<BuildingKind, number>>> = {
  hq: 6, generator: 3, heater: 10, brazier: 3, camp: 5, pit: 5, hive: 4, nest: 4,
};
/** What a unit warms round it: the field kitchen parked or on the move, a flame team. */
export const KITCHEN = { parked: 5, moving: 2.5, after: 2 } as const;
export const TORCHES: Readonly<Partial<Record<UnitKind, number>>> = { flamer: 2, torch: 2 };
/** Burning green warms the cells round it this far. */
export const BRUSH_FIRE = 1.5;
/** What has just fallen burns on and warms: a building, a vehicle (cells and seconds). */
export const EMBERS = { building: { r: 3, t: 40 }, vehicle: { r: 2, t: 20 } } as const;

/** The heat plant: fuel a second, and how much must be there before one that went out is lit again. */
export const HEATER_BURNS = 0.25;
export const RELIGHT = 5;
/** Seconds a fire drum burns. */
export const BRAZIER_LIFE = 180;
/** The share of its minerals one of our own buildings gives as fuel when it is burnt down for heat. */
export const BURN_DOWN = 0.3;

/** The air without a word from the map, and the degrees from which it bites harder than the table says. */
export const DEGREES = -15;
export const BITE = { from: -10, per: 40, storm: 2, sheltered: 0.5 } as const;
/** How much milder it is on the Stewards' ground, and what the fall of each of their sources of light costs the whole map. */
export const MILD = 8;
export const LIGHTS: Readonly<Partial<Record<BuildingKind, number>>> = { beacon: 6, spire: 2 };
export const LESSER_LIGHT = 1;

/** Blizzards: when the first comes, the gap after each, how long it blows and how long before it is announced. */
export const BLIZZARD = { first: [240, 330], every: [200, 320], lasts: 35, told: 20 } as const;

/** What can be made only where it is cold. */
export const WINTER_KINDS: ReadonlySet<BuildingKind | UnitKind> = new Set<BuildingKind | UnitKind>(['heater', 'brazier', 'kitchen']);

/** The Ice Hewers (doc 274): their coat of ice, a second, as a share of the whole (the calm in seconds before it grows, what a flame
 * takes more of it); their pace on warm ground without it
 * (and how much longer a stroke takes them there), in a blizzard, a sled's on a lake; their blue ice in a blizzard. */
export const COAT = { calm: 3, grows: 0.1, melts: 0.25, flame: 2 } as const;
export const FROSTY = { warm: 0.7, faint: 1.3, storm: 1.25, slide: 1.4, yield: 2 } as const;
/** Seconds a heat plant and a field kitchen stay out once their snuffers have been there. */
export const DOUSE = { heater: 20, kitchen: 15 } as const;
/** The storm caller's horn: how long it blows, the gap after one that brought the snow, and after one that was stopped. */
export const HORN = { blows: 6, every: 120, failed: 45 } as const;

/** Ice (doc 268): strength 0 to 100; what each weight takes from the cell it is on and what an empty one gains, a second. */
export const ICE = {
  full: 100, heavy: 45, stomper: 90, light: 8, heat: 4, heals: 4, near: 15, warns: 35, refrozen: 50, hole: 75, soaked: 0.4,
  blast: { base: 20, share: 0.5 },
} as const;

/** Frozen nests (doc 269): the seconds of warmth and the damage that wake one, and who is in it. */
export const NEST_WAKES = { warmth: 8, noise: 30, fades: 0.25 } as const;
export type Brood = 'pack' | 'mixed' | 'brute';
export const BROODS: Readonly<Record<Brood, readonly UnitKind[]>> = {
  pack: ['warrior', 'warrior', 'warrior', 'warrior', 'warrior'],
  mixed: ['warrior', 'warrior', 'warrior', 'spitter', 'spitter'],
  brute: ['brute', 'warrior', 'warrior'],
};
