import type { World } from './match-map';

// What grows on the land (doc 242) and what lies flat on it (doc 243): the frames of the plant, tree and land sheets,
// where each likes to stand and how much room it needs. Looks only.

/** The undergrowth on the green's cells (doc 223), and what a fire leaves. */
export const BUSHES: readonly string[] = [
  'brush_a', 'brush_e', 'brush_b', 'brush_f', 'brush_c', 'brush_g', 'brush_d', 'brush_h', 'brush_i', 'brush_j', 'brush_k', 'brush_l', 'brush_m', 'brush_n',
];
export const STUMPS: readonly string[] = ['stumps_a', 'snag_burnt_a', 'stumps_b', 'snag_burnt_b'];

/** The trees that rise out of deep green. */
export const GREEN_TREES: readonly string[] = [
  'palm_fan', 'treefern_a', 'sapling_a', 'breadfruit', 'banana_a', 'palm_lean', 'pandanus', 'sapling_b', 'bloom_b', 'candelabra', 'palm_young',
  'treefern_b', 'bush_tree', 'snag_a', 'banana_b', 'palm_stilt', 'sapling_c', 'bamboo_b',
];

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
};

/** How likely an open cell grows something: in the bare open, in a patch where it likes it, beside a cliff, water or green. */
export const DENSITY: Readonly<Record<World, { bare: number; patch: number; edge: number }>> = {
  jungle: { bare: 0.03, patch: 0.12, edge: 0.42 },
  desert: { bare: 0.012, patch: 0.075, edge: 0.13 },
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
};
