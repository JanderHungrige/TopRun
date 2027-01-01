import type { World } from './match-map';

// What a world's green does (docs 223, 260): the jungle's thicket hides everything on the ground, slows it and burns
// long; the steppe's tall grass hides only who goes on foot, hardly slows, burns off in seconds with the wind and grows
// back; the winter's young spruces hide like a thicket, slow a little and burn well, and the cold bites half as hard in them (doc 267).

export interface GreenRule {
  /** Whom it hides: every ground unit (the cell itself is not seen into), or only those on foot. */
  hides: 'all' | 'foot';
  /** Cells from which it is seen into. */
  see: number;
  /** A ground unit's pace in it. */
  pace: number;
  /** Seconds a cell burns, and after which its fire spreads, once. */
  burn: number;
  spreadAt: number;
  /** The chance each of the four neighbours catches without a wind. */
  spread: number;
  /** Seconds after which burnt ground is green again; 0: never. */
  regrow: number;
  /** The world has a wind (doc 260). */
  windy: boolean;
}

const JUNGLE: GreenRule = { hides: 'all', see: 2, pace: 0.6, burn: 8, spreadAt: 3, spread: 0.3, regrow: 0, windy: false };

export const GREENS: Readonly<Record<World, GreenRule>> = {
  desert: JUNGLE,
  jungle: JUNGLE,
  steppe: { hides: 'foot', see: 2, pace: 0.9, burn: 4, spreadAt: 1, spread: 0.28, regrow: 200, windy: true },
  winter: { hides: 'all', see: 2, pace: 0.8, burn: 7, spreadAt: 2.5, spread: 0.34, regrow: 0, windy: false },
};
