import { blockRect, makeGrid, type Grid } from '../../game/rts/flow';

// The look test's map (doc 122): the 32 × 32 desert piece, the HQ, the props and the six tanks that wait for orders.
// Positions are world cells (x east, y south); every thing's position is its ground point, which is its sprite's anchor.

export const MAP_CELLS = 32;

export interface Placed {
  /** 'hq' or a frame name of the props sheet. */
  sprite: string;
  x: number;
  y: number;
  /** The cells it blocks, as a world rectangle relative to its position. */
  block: readonly [number, number, number, number];
}

export const LOOK_TEST_THINGS: readonly Placed[] = [
  { sprite: 'hq', x: 9, y: 15, block: [-2.2, -1.6, 2.2, 1.75] },
  { sprite: 'rock_a', x: 20.5, y: 6.5, block: [-0.6, -0.4, 0.6, 0.4] },
  { sprite: 'rock_b', x: 25.5, y: 24.5, block: [-0.9, -0.5, 0.9, 0.5] },
  { sprite: 'rock_c', x: 4.5, y: 26.5, block: [-0.4, -0.3, 0.4, 0.3] },
  { sprite: 'crates', x: 12.8, y: 18.6, block: [-0.4, -0.3, 0.4, 0.3] },
  { sprite: 'drums', x: 6.2, y: 18.2, block: [-0.3, -0.3, 0.3, 0.3] },
  { sprite: 'sandbags', x: 15.5, y: 15.5, block: [-1.2, -0.4, 1.2, 0.3] },
  { sprite: 'wreck', x: 22.5, y: 15.5, block: [-0.7, -0.5, 0.7, 0.5] },
  { sprite: 'fence', x: 4.5, y: 11.5, block: [-0.9, -0.1, 0.9, 0.1] },
  { sprite: 'fence', x: 6.5, y: 11.5, block: [-0.9, -0.1, 0.9, 0.1] },
  { sprite: 'mast', x: 12.5, y: 12.5, block: [-0.3, -0.3, 0.3, 0.3] },
];

/** The six tanks: x, y and wear level (doc 121: new, seasoned, experienced / veteran, run-down, experienced). */
export const LOOK_TEST_TANKS: readonly (readonly [number, number, number])[] = [
  [15.5, 19, 0], [17, 19.2, 1], [18.5, 19, 2], [16.2, 20.6, 3], [17.8, 20.8, 4], [19.4, 20.5, 2],
];

export function lookTestGrid(): Grid {
  const g = makeGrid(MAP_CELLS, MAP_CELLS);
  for (const t of LOOK_TEST_THINGS) blockRect(g, t.x + t.block[0], t.y + t.block[1], t.x + t.block[2], t.y + t.block[3]);
  return g;
}
