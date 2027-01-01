import type { Side } from '../../data/rts/match-kinds';
import type { GreenRule } from '../../data/rts/greens';
import type { CellRect } from '../../data/rts/match-map';

// The match's ground (doc 184): per-cell level, the level a cell counts as for sight, and what it is; the bridges'
// state (doc 185) and who is shown for firing down from the high ground.

export type GroundKind = 'open' | 'cliff' | 'ramp' | 'canyon' | 'river' | 'ford' | 'bridge' | 'ice';
export const GROUND_KINDS: readonly GroundKind[] = ['open', 'cliff', 'ramp', 'canyon', 'river', 'ford', 'bridge', 'ice'];

export interface BridgeState {
  rect: CellRect;
  along: 'ns' | 'ew';
  up: boolean;
  /** Seconds the fuse has left once the charges are set (0: no charge). */
  fuse: number;
  /** Seconds of work done: setting the charges on a standing bridge, rebuilding a fallen one. */
  work: number;
  /** Whether the rebuilding has been paid for. */
  paid: boolean;
}

/** `side` sees thing `id` (it fired down from the high ground) for `t` more seconds. */
export interface Reveal {
  id: number;
  side: Side;
  t: number;
}

/** A burning cell of green (doc 223): its cell, seconds left, whose fire it is, whether it has spread yet. */
export interface Fire {
  i: number;
  t: number;
  side: Side;
  spread: boolean;
}

export interface Ground {
  level: Uint8Array;
  sight: Uint8Array;
  /** Index into GROUND_KINDS. */
  kind: Uint8Array;
  bridges: BridgeState[];
  reveals: Reveal[];
  /** The green per cell (doc 223): 0 bare, 1 green, 2 burning, 3 burnt. */
  brush: Uint8Array;
  fires: Fire[];
  /** What the world's green does (doc 260), and the burnt cells waiting to grow back. */
  rule: GreenRule;
  regrow: { i: number; t: number }[];
}
