import type { MapId, World } from './match-map';

// What stands on a map's blocked areas (doc 243): rock formations as large as the area in the desert, big trees and
// mossy boulders in the jungle, and here and there a ruin. Looks only: the areas block as they always did.

/** The desert's formations by the size of the piece they fill (cells, w x h). */
export const FORMS: Readonly<Record<string, readonly string[]>> = {
  '3x2': ['form_3x2_a', 'form_3x2_b'], '2x3': ['form_2x3_a', 'form_2x3_b'], '2x2': ['form_2x2_a', 'form_2x2_b'],
  '3x1': ['form_3x1_a'], '2x1': ['form_2x1_a', 'form_2x1_b'],
};

/** The ruins and the piece each fills: the first settlers' in the desert, the unknown builders' in the jungle, the farms the
 * Fleet settled and forgot in the steppe, an abandoned research winter in the snow (doc 273). */
export const RUIN_SIZE = {
  ruin_house: [3, 2], ruin_arch: [3, 2], ruin_well: [2, 3], ruin_dome: [2, 3], ruin_tower: [2, 2],
  ruin_stair: [2, 2], ruin_ring: [2, 2], ruin_wall: [2, 2], ruin_column: [2, 2],
  ruin_barn: [3, 2], ruin_harvester: [3, 2], ruin_wagon: [3, 2], ruin_farmhouse: [3, 2], ruin_windwheel: [2, 3], ruin_silo: [2, 2], ruin_watertank: [2, 2],
  ruin_hut: [3, 2], ruin_snowcat: [3, 2], ruin_greenhouse: [3, 2], ruin_boat: [3, 2], ruin_mast: [2, 3], ruin_sledge: [2, 2], ruin_shelter: [2, 2],
} as const;
export type Ruin = keyof typeof RUIN_SIZE;

export const RUINS_OF: Readonly<Record<World, readonly Ruin[]>> = {
  desert: ['ruin_house', 'ruin_arch', 'ruin_well', 'ruin_dome', 'ruin_tower'],
  jungle: ['ruin_stair', 'ruin_ring', 'ruin_wall', 'ruin_column'],
  steppe: ['ruin_barn', 'ruin_harvester', 'ruin_wagon', 'ruin_farmhouse', 'ruin_windwheel', 'ruin_silo', 'ruin_watertank'],
  winter: ['ruin_hut', 'ruin_snowcat', 'ruin_greenhouse', 'ruin_boat', 'ruin_mast', 'ruin_sledge', 'ruin_shelter'],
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
  longgrass: [{ at: [17, 47], ruin: 'ruin_farmhouse' }, { at: [40, 17], ruin: 'ruin_harvester' }],
  cutoff: [{ at: [18, 58], ruin: 'ruin_barn' }, { at: [55, 30], ruin: 'ruin_wagon' }, { at: [44, 62], ruin: 'ruin_watertank' }],
  granary: [{ at: [31, 30], ruin: 'ruin_silo' }, { at: [35, 25], ruin: 'ruin_farmhouse' }, { at: [27, 38], ruin: 'ruin_barn' }, { at: [50, 44], ruin: 'ruin_harvester' }],
  deadline: [{ at: [24, 30], ruin: 'ruin_wagon' }, { at: [54, 46], ruin: 'ruin_wagon' }, { at: [66, 62], ruin: 'ruin_watertank' }],
  cause: [{ at: [30, 28], ruin: 'ruin_farmhouse' }, { at: [12, 44], ruin: 'ruin_harvester' }, { at: [30, 12], ruin: 'ruin_silo' }],
  horizon: [{ at: [24, 70], ruin: 'ruin_barn' }, { at: [74, 70], ruin: 'ruin_harvester' }, { at: [66, 38], ruin: 'ruin_silo' }, { at: [36, 30], ruin: 'ruin_wagon' }],
  snowfall: [{ at: [17, 25], ruin: 'ruin_shelter' }, { at: [46, 38], ruin: 'ruin_shelter' }, { at: [28, 9], ruin: 'ruin_hut' }, { at: [31, 51], ruin: 'ruin_sledge' }],
  firelight: [{ at: [18, 46], ruin: 'ruin_sledge' }, { at: [36, 34], ruin: 'ruin_snowcat' }, { at: [52, 44], ruin: 'ruin_hut' }, { at: [40, 21], ruin: 'ruin_mast' }, { at: [56, 54], ruin: 'ruin_shelter' }],
  boiler: [{ at: [14, 44], ruin: 'ruin_sledge' }, { at: [22, 18], ruin: 'ruin_greenhouse' }, { at: [44, 14], ruin: 'ruin_mast' }, { at: [38, 54], ruin: 'ruin_snowcat' }],
  thinice: [{ at: [29, 38], ruin: 'ruin_boat' }, { at: [50, 39], ruin: 'ruin_mast' }, { at: [20, 20], ruin: 'ruin_hut' }, { at: [58, 58], ruin: 'ruin_boat' }],
  hatchery: [{ at: [24, 44], ruin: 'ruin_greenhouse' }, { at: [45, 26], ruin: 'ruin_greenhouse' }, { at: [4, 38], ruin: 'ruin_shelter' }, { at: [34, 6], ruin: 'ruin_snowcat' }],
  sunwell: [{ at: [22, 68], ruin: 'ruin_snowcat' }, { at: [34, 78], ruin: 'ruin_hut' }, { at: [22, 22], ruin: 'ruin_mast' }, { at: [72, 46], ruin: 'ruin_greenhouse' }, { at: [66, 14], ruin: 'ruin_hut' }],
  laststove: [{ at: [10, 22], ruin: 'ruin_sledge' }, { at: [36, 30], ruin: 'ruin_snowcat' }, { at: [26, 9], ruin: 'ruin_shelter' }],
};

/** The steppe's windbreaks (doc 266): a blocked strip one cell wide is a row of dead poplars, broken here and there. */
export const WINDBREAK: readonly string[] = [
  'poplar_a', 'poplar_b', 'poplar_c', 'birch_a', 'poplar_b', 'hedge_a', 'poplar_c', 'poplar_a', 'snag_a', 'birch_b', 'poplar_b', 'stump_a',
];

/** The winter's big spruces: its woods beyond the map's edge and its blocked groves one cell wide (doc 273). */
export const SPRUCE_WOOD: readonly string[] = [
  'spruce_a', 'spruce_c', 'spruce_b', 'pine_a', 'spruce_e', 'spruce_d', 'larch_a', 'spruce_f', 'pine_c', 'spruce_h', 'spruce_g', 'birch_a', 'pine_b', 'larch_b', 'snag_a',
];

/** The big trees of the jungle's blocked groves, and what stands beside each. */
export const GROVE_TREES: readonly string[] =
  ['giant_b', 'tree_a', 'fig_b', 'giant_c', 'bloom_a', 'tree_b', 'weeper', 'giant_d', 'tree_c', 'bamboo_a'];
export const GROVE_BESIDE: readonly { sheet: 'trees' | 'props'; frame: string }[] = [
  { sheet: 'props', frame: 'rock_moss' }, { sheet: 'trees', frame: 'palm_stilt' }, { sheet: 'trees', frame: 'treefern_a' },
  { sheet: 'props', frame: 'rock_moss_b' }, { sheet: 'trees', frame: 'fallen' }, { sheet: 'trees', frame: 'candelabra' },
  { sheet: 'trees', frame: 'stump_moss' },
];
