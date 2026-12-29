import type { Side } from '../../data/rts/match-kinds';

// The drummer's beat (doc 199): where a drummer stands this tick, gathered once a tick by drums.ts. Part of the match's
// state (match-types.ts).

export interface Beat {
  side: Side;
  x: number;
  y: number;
}
