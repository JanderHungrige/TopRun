import type { World } from './match-map';

// What grows on the land (doc 242) and what lies flat on it (doc 243): the frames of the plant, tree and land sheets,
// where each likes to stand and how much room it needs. Looks only.

/** The undergrowth on the green's cells (doc 223), and what a fire leaves. */
export const BUSHES: readonly string[] = [
  'brush_a', 'brush_e', 'brush_b', 'brush_f', 'brush_c', 'brush_g', 'brush_d', 'brush_h', 'brush_i', 'brush_j', 'brush_k', 'brush_l', 'brush_m', 'brush_n',
];
export const STUMPS: readonly string[] = ['stumps_a', 'snag_burnt_a', 'stumps_b', 'snag_burnt_b'];
/** The steppe's tall grass (docs 260, 266), and what its fire leaves. */
const GRASS: readonly string[] = [
  'grass_a', 'grass_e', 'grass_b', 'grass_i', 'grass_c', 'grass_f', 'grass_l', 'grass_d', 'grass_g', 'grass_j', 'grass_h', 'grass_m', 'grass_k', 'grass_n',
];

/** The winter's young spruces (docs 270, 273). */
const SPRUCES: readonly string[] = [
  'brush_a', 'brush_e', 'brush_b', 'brush_f', 'brush_c', 'brush_g', 'brush_d', 'brush_h', 'brush_i', 'brush_j', 'brush_k', 'brush_l',
];

/** What stands on a world's green cells, and on its burnt ones. */
export const COVER_OF: Readonly<Record<World, { green: readonly string[]; burnt: readonly string[] }>> = {
  desert: { green: BUSHES, burnt: STUMPS }, jungle: { green: BUSHES, burnt: STUMPS },
  steppe: { green: GRASS, burnt: ['ash_a', 'stubble_a', 'ash_b', 'stubble_b'] },
  winter: { green: SPRUCES, burnt: ['stumps_a', 'ash_a', 'stumps_b', 'ash_b'] },
};

/** The trees that rise out of deep green. */
export const GREEN_TREES: readonly string[] = [
  'palm_fan', 'treefern_a', 'sapling_a', 'breadfruit', 'banana_a', 'palm_lean', 'pandanus', 'sapling_b', 'bloom_b', 'candelabra', 'palm_young',
  'treefern_b', 'bush_tree', 'snag_a', 'banana_b', 'palm_stilt', 'sapling_c', 'bamboo_b',
];

/** The trees that rise out of a world's green, and how likely a cell deep in it has one. */
export const TREES_OF: Readonly<Record<World, { frames: readonly string[]; often: number }>> = {
  desert: { frames: GREEN_TREES, often: 0 }, jungle: { frames: GREEN_TREES, often: 0.3 },
  steppe: { frames: ['thorntree_a', 'birch_a', 'snag_a', 'thorntree_b', 'birch_b', 'hedge_b'], often: 0.035 },
  winter: { frames: ['spruce_a', 'pine_a', 'spruce_d', 'birch_a', 'spruce_b', 'larch_a', 'spruce_f', 'pine_b', 'spruce_c', 'snag_a', 'spruce_g', 'birch_b'], often: 0.26 },
};

export interface PlantKind {
  frame: string;
  /** Its share of what grows in its world. */
  share: number;
  /** It stands tall: a vehicle's pass brings it down, and two never stand side by side. */
  tall?: true;
}

/** What grows in the open: the jungle's small growth, the desert's plants. */
export const SMALL: Readonly<Record<World, readonly PlantKind[]>> = {
  jungle: [
    { frame: 'tuft_a', share: 5 }, { frame: 'tuft_b', share: 5 }, { frame: 'fern_a', share: 4 }, { frame: 'fern_b', share: 5 }, { frame: 'sprouts', share: 3 },
    { frame: 'litter', share: 3 }, { frame: 'shrooms_a', share: 1.5 }, { frame: 'shrooms_b', share: 1.5 }, { frame: 'log_a', share: 1 }, { frame: 'log_b', share: 1 },
  ],
  desert: [
    { frame: 'grass_a', share: 4 }, { frame: 'grass_b', share: 6 }, { frame: 'grass_c', share: 6 }, { frame: 'thorn_a', share: 3 }, { frame: 'thorn_b', share: 4 },
    { frame: 'thorn_c', share: 3 }, { frame: 'agave_a', share: 1.6 }, { frame: 'agave_b', share: 1.6 }, { frame: 'barrels', share: 1.4 },
    { frame: 'columns', share: 1, tall: true }, { frame: 'dead_a', share: 0.9, tall: true }, { frame: 'dead_b', share: 0.8, tall: true },
    { frame: 'dead_c', share: 0.9, tall: true }, { frame: 'umbrella', share: 0.9, tall: true }, { frame: 'bones_a', share: 0.35 }, { frame: 'bones_b', share: 0.35 },
  ],
  steppe: [
    { frame: 'tuft_a', share: 7 }, { frame: 'tuft_b', share: 7 }, { frame: 'tuft_c', share: 6 }, { frame: 'feather_a', share: 5 }, { frame: 'feather_b', share: 5 },
    { frame: 'thistle_a', share: 2 }, { frame: 'thistle_b', share: 1.6 }, { frame: 'yarrow', share: 2 }, { frame: 'mullein', share: 0.9, tall: true },
    { frame: 'dryshrub_a', share: 1.4 }, { frame: 'dryshrub_b', share: 1.2 }, { frame: 'molehills', share: 1.2 }, { frame: 'fencepost', share: 0.5, tall: true },
    { frame: 'bale', share: 0.3 }, { frame: 'bones_a', share: 0.2 },
  ],
  winter: [
    { frame: 'tuft_a', share: 6 }, { frame: 'tuft_b', share: 6 }, { frame: 'tuft_c', share: 5 }, { frame: 'heather_a', share: 3 }, { frame: 'berry_a', share: 1.4 },
    { frame: 'berry_b', share: 1.2 }, { frame: 'icebush_a', share: 2, tall: true }, { frame: 'icebush_b', share: 1.8, tall: true }, { frame: 'cone_a', share: 1.6, tall: true },
    { frame: 'rock_a', share: 1.6 }, { frame: 'rock_b', share: 1.4 }, { frame: 'bones_a', share: 0.2 },
  ],
};

/** How likely an open cell grows something: in the bare open, in a patch where it likes it, beside a cliff, water or green. */
export const DENSITY: Readonly<Record<World, { bare: number; patch: number; edge: number }>> = {
  jungle: { bare: 0.03, patch: 0.12, edge: 0.42 },
  desert: { bare: 0.012, patch: 0.075, edge: 0.13 },
  steppe: { bare: 0.09, patch: 0.3, edge: 0.4 },
  winter: { bare: 0.022, patch: 0.1, edge: 0.3 },
};

/** Flat ground pieces (doc 243): their room in cells and the ground they lie on (−1 … 1 on the land's slow noise). */
export interface LandKind {
  frame: string;
  w: number;
  h: number;
  from: number;
  to: number;
  /** It may lie under the green. */
  green?: true;
  /** Cells to the next piece with the same picture: what has a shape one remembers must not look stamped. */
  apart?: number;
}

export const LAND: Readonly<Record<World, readonly LandKind[]>> = {
  desert: [
    { frame: 'dune_a', w: 4, h: 3, from: 0.12, to: 1 }, { frame: 'dune_b', w: 5, h: 3, from: 0.12, to: 1 }, { frame: 'dune_c', w: 3, h: 2, from: 0, to: 1 },
    { frame: 'ripples_a', w: 4, h: 3, from: 0, to: 1 }, { frame: 'ripples_b', w: 3, h: 3, from: -0.1, to: 1 }, { frame: 'drift_a', w: 4, h: 1, from: -0.2, to: 0.5 },
    { frame: 'drift_b', w: 3, h: 2, from: -0.2, to: 0.5 }, { frame: 'stony_a', w: 4, h: 3, from: -1, to: -0.02 }, { frame: 'stony_b', w: 3, h: 2, from: -1, to: 0.05 },
    { frame: 'pan_a', w: 4, h: 3, from: -1, to: -0.36 },
  ],
  jungle: [
    { frame: 'moss_a', w: 4, h: 3, from: 0, to: 1, green: true }, { frame: 'moss_b', w: 2, h: 2, from: -0.2, to: 1, green: true },
    { frame: 'roots_a', w: 4, h: 3, from: -0.3, to: 0.6, green: true }, { frame: 'roots_b', w: 3, h: 2, from: -0.3, to: 0.6, green: true },
    { frame: 'leaves_a', w: 4, h: 3, from: -1, to: 0.3, green: true }, { frame: 'leaves_b', w: 2, h: 2, from: -1, to: 0.5, green: true },
    { frame: 'sward_a', w: 4, h: 3, from: -0.6, to: 0.3 }, { frame: 'sward_b', w: 3, h: 2, from: -0.6, to: 0.6 },
    { frame: 'puddle_a', w: 3, h: 2, from: 0.1, to: 1 }, { frame: 'puddle_b', w: 2, h: 1, from: 0.35, to: 1 }, { frame: 'puddle_c', w: 4, h: 2, from: 0.15, to: 1 },
    { frame: 'puddle_d', w: 2, h: 1, from: 0, to: 0.4 }, { frame: 'clay_a', w: 4, h: 3, from: -1, to: -0.1 },
  ],
  steppe: [
    { frame: 'earth_a', w: 4, h: 3, from: -1, to: 0, apart: 8 }, { frame: 'earth_b', w: 3, h: 2, from: -1, to: 0.2, apart: 6 }, { frame: 'earth_c', w: 2, h: 2, from: -0.6, to: 0.4, apart: 5 },
    { frame: 'furrows_a', w: 5, h: 3, from: -1, to: -0.15, apart: 14 }, { frame: 'furrows_b', w: 4, h: 3, from: -1, to: -0.1, apart: 14 }, { frame: 'mown_a', w: 4, h: 3, from: 0, to: 1, apart: 12 },
    { frame: 'mown_b', w: 3, h: 2, from: -0.1, to: 1, apart: 12 }, { frame: 'lodged_a', w: 4, h: 3, from: 0.1, to: 1, apart: 9 }, { frame: 'lodged_b', w: 3, h: 2, from: 0, to: 1, apart: 8 },
    { frame: 'gravel_a', w: 3, h: 2, from: -0.5, to: 0.2 }, { frame: 'mudpan_a', w: 3, h: 2, from: -1, to: -0.3 }, { frame: 'track_a', w: 5, h: 2, from: -0.4, to: 0.5, apart: 24 },
  ],
  winter: [
    { frame: 'drift_a', w: 5, h: 2, from: 0, to: 1, apart: 8 }, { frame: 'drift_b', w: 4, h: 3, from: 0.05, to: 1, apart: 8 }, { frame: 'drift_c', w: 3, h: 2, from: -0.2, to: 1, apart: 6 },
    { frame: 'drift_d', w: 4, h: 2, from: -0.1, to: 1, apart: 7 }, { frame: 'windrow_a', w: 5, h: 2, from: -0.3, to: 0.6, apart: 9 }, { frame: 'windrow_b', w: 4, h: 2, from: -0.3, to: 0.6, apart: 9 },
    { frame: 'crust_a', w: 4, h: 3, from: -0.8, to: 0.3, apart: 7 }, { frame: 'crust_b', w: 3, h: 2, from: -0.8, to: 0.3, apart: 6 }, { frame: 'bare_a', w: 3, h: 2, from: -1, to: -0.15, apart: 8 },
    { frame: 'bare_b', w: 4, h: 3, from: -1, to: -0.2, apart: 9 }, { frame: 'trail_a', w: 5, h: 2, from: -0.4, to: 0.5, apart: 24 }, { frame: 'icepatch_a', w: 3, h: 2, from: -0.6, to: 0.2, apart: 12 },
  ],
};
