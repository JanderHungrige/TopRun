import type { Family } from '../../data/rts/families';
import type { Makeable, Match } from './match-types';

// How a match is set up (docs 123, 154, 173, 176), and the brains that play it (docs 125, 126).

export interface MatchOptions {
  /** Fog of war (default on). */
  fog?: boolean;
  /** Side 1's enemy family (default the Swarm, doc 154). */
  family?: Family;
  /** A second family allied with it, on a map with a second start (doc 261). */
  ally?: Family;
  /** What side 0 may make (a campaign mission, doc 173). */
  allowed?: ReadonlySet<Makeable>;
  fresh?: ReadonlySet<Makeable>;
  byGoals?: boolean;
}

/** A brain gives orders before each tick (doc 125, doc 126). */
export type Brain = (m: Match) => void;

