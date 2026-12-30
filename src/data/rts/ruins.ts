import type { MapId, World } from './match-map';

// What stands on a map's blocked areas (doc 243): rock formations as large as the area in the desert, big trees and
// mossy boulders in the jungle, and here and there a ruin. Looks only: the areas block as they always did.

/** The desert's formations by the size of the piece they fill (cells, w x h). */
export const FORMS: Readonly<Record<string, readonly string[]>> = {
  '3x2': ['form_3x2_a', 'form_3x2_b'], '2x3': ['form_2x3_a', 'form_2x3_b'], '2x2': ['form_2x2_a', 'form_2x2_b'],
  '3x1': ['form_3x1_a'], '2x1': ['form_2x1_a', 'form_2x1_b'],
};

/** The ruins and the piece each fills: the first settlers' in the desert, the unknown builders' in the jungle. */
export const RUIN_SIZE = {
  ruin_house: [3, 2], ruin_arch: [3, 2], ruin_well: [2, 3], ruin_dome: [2, 3], ruin_tower: [2, 2],
  ruin_stair: [2, 2], ruin_ring: [2, 2], ruin_wall: [2, 2], ruin_column: [2, 2],
} as const;
export type Ruin = keyof typeof RUIN_SIZE;

export const RUINS_OF: Readonly<Record<World, readonly Ruin[]>> = {
  desert: ['ruin_house', 'ruin_arch', 'ruin_well', 'ruin_dome', 'ruin_tower'],
  jungle: ['ruin_stair', 'ruin_ring', 'ruin_wall', 'ruin_column'],
};

/** Which piece of a map's blocked areas is a ruin: its north-west cell. On turned maps in pairs. */
export const RUINS: Readonly<Record<MapId, readonly { at: readonly [number, number]; ruin: Ruin }[]>> = {
  dunes: [{ at: [40, 48], ruin: 'ruin_house' }, { at: [21, 14], ruin: 'ruin_arch' }],
  saltpan: [{ at: [21, 56], ruin: 'ruin_tower' }, { at: [41, 6], ruin: 'ruin_tower' }],
  landing: [{ at: [28, 14], ruin: 'ruin_house' }, { at: [20, 37], ruin: 'ruin_well' }],
  pass: [{ at: [7, 17], ruin: 'ruin_arch' }, { at: [42, 18], ruin: 'ruin_dome' }],
  vents: [{ at: [28, 4], ruin: 'ruin_house' }, { at: [31, 58], ruin: 'ruin_tower' }],
  flats: [{ at: [17, 28], ruin: 'ruin_arch' }, { at: [42, 36], ruin: 'ruin_dome' }, { at: [10, 34], ruin: 'ruin_well' }],
  mesas: [{ at: [27, 44], ruin: 'ruin_tower' }, { at: [35, 18], ruin: 'ruin_tower' }],
  canopy: [{ at: [40, 31], ruin: 'ruin_wall' }, { at: [24, 41], ruin: 'ruin_stair' }],
  firebreak: [{ at: [22, 22], ruin: 'ruin_ring' }, { at: [40, 22], ruin: 'ruin_column' }],
  delta: [{ at: [26, 6], ruin: 'ruin_column' }, { at: [36, 50], ruin: 'ruin_stair' }],
  hollow: [{ at: [8, 20], ruin: 'ruin_wall' }, { at: [60, 40], ruin: 'ruin_ring' }],
  stilts: [{ at: [26, 58], ruin: 'ruin_stair' }, { at: [60, 42], ruin: 'ruin_column' }],
  heart: [{ at: [38, 14], ruin: 'ruin_ring' }, { at: [18, 40], ruin: 'ruin_wall' }, { at: [26, 8], ruin: 'ruin_stair' }],
};

/** The big trees of the jungle's blocked groves, and what stands beside each. */
export const GROVE_TREES: readonly string[] =
  ['giant_b', 'tree_a', 'fig_b', 'giant_c', 'bloom_a', 'tree_b', 'weeper', 'giant_d', 'tree_c', 'bamboo_a'];
export const GROVE_BESIDE: readonly { sheet: 'trees' | 'props'; frame: string }[] = [
  { sheet: 'props', frame: 'rock_moss' }, { sheet: 'trees', frame: 'palm_stilt' }, { sheet: 'trees', frame: 'treefern_a' },
  { sheet: 'props', frame: 'rock_moss_b' }, { sheet: 'trees', frame: 'fallen' }, { sheet: 'trees', frame: 'candelabra' },
  { sheet: 'trees', frame: 'stump_moss' },
];
