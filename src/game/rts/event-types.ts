import type { Family } from '../../data/rts/families';
import type { BuildingKind, Side, UnitKind, Weapon } from '../../data/rts/match-kinds';
import type { ResearchKind } from '../../data/rts/research';

// What a match tells the scene, the objectives and the radio (docs 123, 231): why an order was refused and what happened
// in a tick.

export type Refusal = 'cost' | 'fuel' | 'locked' | 'place' | 'queue' | 'kind' | 'wait' | 'land';

export type MatchEvent =
  /** `by`: who fired; `air`: at a flier; `size`: of the building hit, in cells; `barrel`: where the shooter's gun points (doc 277). */
  | { type: 'shot'; side: Side; look: Weapon['look']; x0: number; y0: number; x1: number; y1: number; n: number; by?: UnitKind | BuildingKind; air?: boolean; size?: number; barrel?: number }
  /** `held`: one of the cut-off outpost's (doc 262); `burnt`: our own, burnt down for its heat, or a fire drum burnt out (doc 267). */
  | { type: 'death'; side: Side; kind: UnitKind | BuildingKind; x: number; y: number; building: boolean; size: number; held?: boolean; burnt?: boolean }
  | { type: 'built'; side: Side; kind: BuildingKind; id: number }
  | { type: 'trained'; side: Side; kind: UnitKind; id: number }
  | { type: 'researched'; side: Side; kind: ResearchKind; level: number }
  | { type: 'supply'; side: Side }
  | { type: 'lowPower'; side: Side }
  | { type: 'refused'; side: Side; reason: Refusal }
  /** Hit at home (a building, a worker, near its main building) or only troops in the field (doc 231). */
  | { type: 'attacked'; side: Side; x: number; y: number; base: boolean }
  /** A squad reached a rank (doc 232). */
  | { type: 'ranked'; side: Side; kind: UnitKind; x: number; y: number; rank: number }
  | { type: 'storm'; side: Side }
  | { type: 'broke'; side: Side; x: number; y: number; n: number }
  | { type: 'shield'; side: Side; x: number; y: number; broke: boolean; ice: boolean }
  | { type: 'rift'; side: Side; x: number; y: number }
  | { type: 'riftClosed'; side: Side; x: number; y: number }
  | { type: 'stepped'; side: Side; x: number; y: number }
  | { type: 'renewed'; side: Side; kind: UnitKind; x: number; y: number }
  | { type: 'podsLost'; side: Side; x: number; y: number; n: number }
  | { type: 'healed'; side: Side; x: number; y: number }
  | { type: 'flare'; side: Side; x0: number; y0: number; x: number; y: number }
  | { type: 'bridge'; side: Side; x: number; y: number; up: boolean }
  | { type: 'mine'; side: Side; x: number; y: number }
  | { type: 'charge'; side: Side; x: number; y: number; blast: boolean }
  /** A cell of green catches fire, and burns out (doc 223); the side whose fire it is. */
  | { type: 'fire'; side: Side; x: number; y: number }
  | { type: 'burnt'; side: Side; x: number; y: number }
  /** The steppe's wind has turned (doc 260); a smoke shell has burst. */
  | { type: 'wind'; side: Side; force: number }
  /** Our outpost is reached (doc 262); an allied camp's main has fallen while the other's stands (doc 261). */
  | { type: 'relieved'; side: Side; x: number; y: number }
  | { type: 'campFell'; side: Side; family: Family; x: number; y: number }
  /** The winter (docs 267–269): a unit's warmth is gone, a heat plant goes out or is lit again, a blizzard, a light of the
   * Stewards' has gone out and the whole map is colder; the ice cracks, breaks, something sinks; a frozen nest wakes. */
  | { type: 'cold'; side: Side; x: number; y: number }
  | { type: 'heat'; side: Side; x: number; y: number; on: boolean }
  | { type: 'blizzard'; side: Side; phase: 'soon' | 'on' | 'over' }
  | { type: 'colder'; side: Side; x: number; y: number; by: number }
  | { type: 'crack'; side: Side; x: number; y: number }
  | { type: 'iceBroke'; side: Side; x: number; y: number }
  | { type: 'sunk'; side: Side; kind: UnitKind; x: number; y: number }
  | { type: 'woke'; side: Side; x: number; y: number }
  /** The Ice Hewers (doc 274): one of the commander's fires put out; a storm caller blows its horn. */
  | { type: 'doused' | 'horn'; side: Side; x: number; y: number }
  | { type: 'smoke'; side: Side; x0: number; y0: number; x: number; y: number };
