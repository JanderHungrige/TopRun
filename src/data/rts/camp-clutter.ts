import type { BuildingKind } from './match-kinds';

// What gathers round the commander's buildings (doc 239): the pieces of the clutter sheet (tools/blender/rts/assets/
// clutter.py), how much room each takes, and which of them a building's people leave about. Looks only.

export const CLUTTER_SHEET = 'army/clutter';

/** Each piece's half width on the ground, in cells. */
export const CLUTTER = {
  crate: 0.17, crate2: 0.17, crates: 0.34, crates2: 0.36, shells: 0.24, parcels: 0.22, container: 0.52, container2: 0.52,
  container3: 0.52, drum: 0.12, drum2: 0.17, drums: 0.3, drums2: 0.26, jerrycans: 0.2, reel: 0.2, reel2: 0.22, tyres: 0.24,
  bottles: 0.22, water: 0.28, sacks: 0.25, tarp: 0.3, tarp2: 0.3, planks: 0.28, timber: 0.36, pipes: 0.4, scrap: 0.26,
  tent: 0.48, tent2: 0.48, awning: 0.48, washing: 0.4, bench: 0.24, table: 0.28, fire: 0.24, lamp: 0.12, signpost: 0.12,
  plant: 0.1, ball: 0.07, barrow: 0.24, tools: 0.24,
} as const;

export type ClutterKind = keyof typeof CLUTTER;

/** What people live with, wherever they stay. */
const HOME: readonly ClutterKind[] = ['washing', 'bench', 'table', 'fire', 'plant', 'ball', 'crate2', 'water', 'jerrycans', 'tent'];
const YARD: readonly ClutterKind[] = ['drums', 'tyres', 'reel', 'pipes', 'timber', 'scrap', 'tools', 'barrow', 'container3'];

/** What a building's people leave about, the likeliest first; a kind not listed leaves nothing. */
export const LEFT_ABOUT: Readonly<Partial<Record<BuildingKind, readonly ClutterKind[]>>> = {
  hq: ['crates', 'signpost', 'parcels', 'lamp', 'jerrycans', 'container', 'awning', 'table', 'reel', 'tarp', 'plant'],
  generator: ['reel', 'drum', 'pipes', 'tools', 'drums2', 'lamp', 'jerrycans', 'reel2', 'scrap', 'bench'],
  quarters: ['washing', 'plant', 'water', 'ball', 'bench', 'table', 'parcels', 'crate2', 'lamp', 'barrow'],
  pump: ['drums', 'pipes', 'jerrycans', 'drum2', 'tools', 'drums2', 'scrap', 'barrow'],
  barracks: ['tent', 'fire', 'sacks', 'crates', 'bench', 'washing', 'tent2', 'shells', 'ball', 'jerrycans'],
  depot: ['tyres', 'drums', 'container2', 'tools', 'scrap', 'tarp', 'crates2', 'reel', 'barrow', 'pipes'],
  armoury: ['shells', 'crates2', 'sacks', 'tarp2', 'timber', 'tools', 'lamp', 'crate', 'scrap'],
  lab: ['bottles', 'parcels', 'crate', 'plant', 'reel2', 'container', 'lamp', 'table', 'tarp'],
  airfield: ['drums', 'bottles', 'tarp', 'jerrycans', 'shells', 'crates', 'tools', 'lamp', 'container3'],
  mg: ['shells', 'crate', 'sacks', 'jerrycans', 'planks'],
  tower: ['shells', 'timber', 'crate2', 'sacks', 'lamp', 'planks'],
  flak: ['shells', 'crates', 'bench', 'tarp2', 'sacks', 'jerrycans'],
  bunker: ['sacks', 'crate', 'bench', 'planks', 'jerrycans', 'plant'],
};

/** What stands out in the open between buildings that make a camp. */
export const BETWEEN: readonly ClutterKind[] = [...HOME, ...YARD];
