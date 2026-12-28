import { UNITS } from '../../data/rts/match-kinds';
import { cellHash } from './cell-hash';
import type { Building, Match, Unit } from './match';

// Camouflage nets (doc 183), pure: a finished net hides its own side's ground units that stand under it — the same
// rule as a sniper's camouflage (doc 169): still for a few seconds, holding fire, no enemy close. A net covers half to
// three quarters of its 3 × 3, in one of four shapes picked by its cell; only the covered part hides.

/** Which part of its 3 × 3 a net of each shape covers, at a point (lx, ly) from its north-west corner, y southward.
 * The art (`tools/blender/rts/assets/net.py`) draws the same shapes. */
export const NET_SHAPES: readonly ((lx: number, ly: number) => boolean)[] = [
  (_lx, ly) => ly < 2, // the north two rows, its south edge held up on poles
  (lx, ly) => (lx < 2 && ly < 2) || lx < 1, // an L in the west: the north-west four cells and the west column
  (lx, ly) => lx - ly >= -0.3, // the north-east, cut across from corner to corner
  (lx, ly) => ly < 2 || lx >= 2, // an L in the east: the north two rows and the east column
];

/** A net's shape: a fixed hash of its cell, the same number the art's variant is (`art-variant.ts`). */
export const netShape = (b: Pick<Building, 'cx' | 'cy'>): number => cellHash(b.cx, b.cy, NET_SHAPES.length);

/** Whether the net covers a point of the map (inside its cells and under its shape). */
export function netCovers(b: Building, x: number, y: number): boolean {
  const [lx, ly] = [x - b.cx, y - b.cy];
  if (lx < 0 || ly < 0 || lx >= b.size || ly >= b.size) return false;
  return NET_SHAPES[netShape(b)]?.(lx, ly) ?? false;
}

/** The finished, standing nets of the match (most matches have none). */
export const netsOf = (m: Match): Building[] =>
  m.buildings.filter((b) => b.kind === 'net' && b.done && b.hp > 0);

/** Whether a ground unit stands under one of its own side's nets (its middle under the covered part). */
export function underNet(nets: readonly Building[], u: Unit): boolean {
  if (UNITS[u.kind].air) return false;
  return nets.some((b) => b.side === u.side && netCovers(b, u.x, u.y));
}
