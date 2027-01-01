import type { Brood } from '../../data/rts/cold';

// The state of a winter match's air, ice and frozen nests (docs 267–269); null on every other map.

/** Something that fell and burns on. */
export interface Ember {
  x: number;
  y: number;
  r: number;
  t: number;
}

/** A frozen nest: its building, who sleeps in it, and the warmth it has had. */
export interface Nest {
  id: number;
  brood: Brood;
  warm: number;
}

export interface Blizzard {
  /** The match time the next one begins. */
  next: number;
  /** Seconds the one that blows has left (0: calm), and whether the next was announced. */
  left: number;
  told: boolean;
}

export interface Cold {
  /** The air now, and the degrees it loses a minute. */
  degrees: number;
  fall: number;
  /** The command post's boiler is out (the voluntary mission, doc 271). */
  boiler: boolean;
  /** The cells that are warm now: bit 1 by any fire, bit 2 by one of the commander's. */
  heat: Uint8Array;
  /** What fell and burns on. */
  embers: Ember[];
  storm: Blizzard;
  /** The lakes (doc 268): their cells, each cell's strength, the holes and the seconds until each freezes over. */
  lake: readonly number[];
  ice: Float32Array;
  holes: { i: number; t: number }[];
  nests: Nest[];
  /** Fires put out and the seconds until each can burn again; the horn being blown, and when the next may be (doc 274). */
  doused: { id: number; t: number }[];
  horn: { id: number; t: number } | null;
  hornFrom: number;
  /** Nests woken, own buildings burnt for heat, and the seconds no heat plant of ours has burnt. */
  woken: number;
  burnt: number;
  out: number;
}
