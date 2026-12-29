import type { Side } from '../../data/rts/match-kinds';

// Wave 15's things on the ground (docs 195, 196): the minelayer's mines and the commando team's charges, and the two
// orders that put them there. Part of the match's state (match-types.ts).

/** A mine of a side's field (doc 195): the enemy never sees it. */
export interface Mine {
  side: Side;
  x: number;
  y: number;
}

/** A demolition charge on an enemy building (doc 196): who set it, the building, where it sits and the fuse left. */
export interface Charge {
  side: Side;
  target: number;
  x: number;
  y: number;
  left: number;
}

/** The minelayer's order: to the spot, then a field of four mines one after another (doc 195). */
export interface MinesOrder {
  type: 'mines';
  x: number;
  y: number;
  laid: number;
  t: number;
}

/** The commando team's order: to the building's edge, then planting a charge (doc 196). */
export interface ChargeOrder {
  type: 'charge';
  target: number;
  t: number;
}
