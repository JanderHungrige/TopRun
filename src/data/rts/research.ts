import type { BuildingKind, Side, UnitKind } from './match-kinds';

// The tech tree of a Ground Command match (docs 134, 136, 155, 169, 170, 188, 189): what each building, unit and research level needs, and
// what research costs (the Warpacks pay `fuel` in scrap). The effects are applied in src/game/rts/match-tech.ts.

export type ResearchKind =
  | 'infantryWeapons' | 'infantryArmour' | 'vehicleWeapons' | 'vehicleArmour' | 'ballistics' | 'fusion' | 'evolution'
  | 'renown' | 'ascension' | 'deepfrost' | 'incendiary' | 'smoke';

export type Need = { building: BuildingKind } | { research: ResearchKind; level: number };

export interface Level {
  cost: number;
  fuel: number;
  time: number;
  needs?: Need;
}

export interface ResearchStats {
  side: Side;
  /** The building it is researched at. */
  at: BuildingKind;
  levels: readonly Level[];
}

const LAB: Need = { building: 'lab' };
const infantry: readonly Level[] = [
  { cost: 100, fuel: 75, time: 50 },
  { cost: 175, fuel: 125, time: 65, needs: LAB },
  { cost: 250, fuel: 175, time: 80, needs: LAB },
];
const vehicles: readonly Level[] = [
  { cost: 125, fuel: 100, time: 55 },
  { cost: 200, fuel: 150, time: 70, needs: LAB },
  { cost: 275, fuel: 200, time: 85, needs: LAB },
];

export const RESEARCH: Readonly<Record<ResearchKind, ResearchStats>> = {
  infantryWeapons: { side: 0, at: 'armoury', levels: infantry },
  infantryArmour: { side: 0, at: 'armoury', levels: infantry },
  vehicleWeapons: { side: 0, at: 'armoury', levels: vehicles },
  vehicleArmour: { side: 0, at: 'armoury', levels: vehicles },
  ballistics: { side: 0, at: 'lab', levels: [{ cost: 150, fuel: 150, time: 70 }] },
  fusion: { side: 0, at: 'lab', levels: [{ cost: 100, fuel: 100, time: 50 }] },
  // The commander's explosives set the jungle's green alight (doc 223).
  incendiary: { side: 0, at: 'lab', levels: [{ cost: 125, fuel: 100, time: 50 }] },
  // Mortars and artillery lay clouds that hide (doc 260).
  smoke: { side: 0, at: 'lab', levels: [{ cost: 150, fuel: 75, time: 60 }] },
  evolution: {
    side: 1, at: 'hive', levels: [{ cost: 150, fuel: 100, time: 60 }, { cost: 200, fuel: 150, time: 90 }],
  },
  renown: {
    side: 1, at: 'camp', levels: [{ cost: 150, fuel: 75, time: 60 }, { cost: 200, fuel: 125, time: 90 }],
  },
  ascension: {
    side: 1, at: 'beacon', levels: [{ cost: 150, fuel: 75, time: 60 }, { cost: 200, fuel: 125, time: 90 }],
  },
  deepfrost: {
    side: 1, at: 'icehall', levels: [{ cost: 150, fuel: 75, time: 60 }, { cost: 200, fuel: 125, time: 90 }],
  },
};

export const RESEARCH_KINDS = Object.keys(RESEARCH) as ResearchKind[];

/** A side's research levels: 0 = not researched. */
export type Levels = Record<ResearchKind, number>;
export const noLevels = (): Levels => ({
  infantryWeapons: 0, infantryArmour: 0, vehicleWeapons: 0, vehicleArmour: 0, ballistics: 0, fusion: 0, evolution: 0,
  renown: 0, ascension: 0, deepfrost: 0, incendiary: 0, smoke: 0,
});

/** What a building or unit needs before it can be built or trained (doc 134); missing means nothing. */
export const NEEDS: Readonly<Partial<Record<BuildingKind | UnitKind, Need>>> = {
  depot: { building: 'barracks' },
  armoury: { building: 'barracks' },
  mg: { building: 'barracks' },
  bunker: { building: 'barracks' },
  lab: { building: 'depot' },
  airfield: { building: 'lab' },
  tower: { building: 'armoury' },
  flak: { building: 'armoury' },
  rocket: { building: 'armoury' },
  artillery: { building: 'lab' },
  sniper: { building: 'armoury' },
  stomper: { building: 'lab' },
  mortar: { building: 'armoury' },
  flakTank: { building: 'armoury' },
  minelayer: { building: 'armoury' },
  commando: { building: 'lab' },
  strafer: { building: 'lab' },
  glider: { research: 'evolution', level: 1 },
  brute: { research: 'evolution', level: 1 },
  bombard: { research: 'evolution', level: 2 },
  spinner: { research: 'evolution', level: 1 },
  nurse: { research: 'evolution', level: 1 },
  borer: { research: 'evolution', level: 1 },
  feeler: { research: 'evolution', level: 1 },
  thorn: { research: 'evolution', level: 1 },
  bearer: { research: 'evolution', level: 1 },
  delver: { research: 'evolution', level: 2 },
  drifter: { research: 'evolution', level: 2 },
  maw: { research: 'evolution', level: 2 },
  yard: { research: 'renown', level: 1 },
  ringleader: { research: 'renown', level: 1 },
  sapper: { research: 'renown', level: 1 },
  walker: { research: 'renown', level: 2 },
  torch: { research: 'renown', level: 1 },
  harpooner: { research: 'renown', level: 1 },
  skulker: { research: 'renown', level: 1 },
  patcher: { research: 'renown', level: 1 },
  drummer: { research: 'renown', level: 1 },
  blimp: { research: 'renown', level: 2 },
  hurler: { research: 'renown', level: 2 },
  // the Ice Hewers (doc 274)
  sledyard: { research: 'deepfrost', level: 1 },
  damper: { research: 'deepfrost', level: 1 },
  driftstalker: { research: 'deepfrost', level: 1 },
  stormcaller: { research: 'deepfrost', level: 1 },
  shagback: { research: 'deepfrost', level: 2 },
  glacier: { research: 'deepfrost', level: 2 },
  seer: { research: 'ascension', level: 1 },
  caller: { research: 'ascension', level: 1 },
  cradle: { research: 'ascension', level: 1 },
  renewal: { research: 'ascension', level: 1 },
  bulwark: { research: 'ascension', level: 2 },
  piercer: { research: 'ascension', level: 1 },
  binder: { research: 'ascension', level: 1 },
  weaver: { research: 'ascension', level: 1 },
  shroud: { research: 'ascension', level: 2 },
  ferry: { research: 'ascension', level: 1 },
  sail: { research: 'ascension', level: 2 },
  luminary: { research: 'ascension', level: 2 },
};

/** Extra power a generator makes with fusion cells (doc 134). */
export const FUSION_POWER = 5;
/** Extra range cannons get with ballistics. */
export const BALLISTICS_RANGE = 1;
