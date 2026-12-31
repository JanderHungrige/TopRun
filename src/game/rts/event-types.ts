import type { Family } from '../../data/rts/families';
import type { BuildingKind, Side, UnitKind, Weapon } from '../../data/rts/match-kinds';
import type { ResearchKind } from '../../data/rts/research';

// What a match tells the scene, the objectives and the radio (docs 123, 231): why an order was refused and what happened
// in a tick.

export type Refusal = 'cost' | 'fuel' | 'locked' | 'place' | 'queue' | 'kind' | 'wait' | 'land';

export type MatchEvent =
  | { type: 'shot'; side: Side; look: Weapon['look']; x0: number; y0: number; x1: number; y1: number; n: number }
  /** `held`: one of the cut-off outpost's (doc 262). */
  | { type: 'death'; side: Side; kind: UnitKind | BuildingKind; x: number; y: number; building: boolean; size: number; held?: boolean }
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
  | { type: 'shield'; side: Side; x: number; y: number; broke: boolean }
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
  | { type: 'smoke'; side: Side; x0: number; y0: number; x: number; y: number };
