import type { BuildingKind } from '../../data/rts/match-kinds';
import { variantName } from './art-variant';
import { crosses } from './line-bends';

// How a line of fences, walls, sandbags, trenches and gates joins up (docs 145, 238), pure. A fence, wall or sandbag cell
// the line crosses from edge to edge is one whole frame, bent softly round a corner; where it ends or three or four
// arms meet, it is drawn from a post and an arm toward each joining neighbour. A trench cell is one whole frame for the
// way it joins (a hole cannot be layered from pieces). A gate turns to its neighbours and opens for the commander's
// units. Every cell but a gate's shows one of its look variants (docs 180, 181, 238).

export type LineKind = Extract<BuildingKind, 'fence' | 'wall' | 'sandbags' | 'trench' | 'gate'>;
export type Dir = 'n' | 'e' | 's' | 'w';

const LINES: readonly BuildingKind[] = ['fence', 'wall', 'sandbags', 'trench', 'gate'];
export const isLine = (k: BuildingKind): k is LineKind => LINES.includes(k);

/** Arms in drawing order: those farther from the camera first. */
const BEFORE_POST: readonly Dir[] = ['n', 'w', 'e'];
export const STEP: Readonly<Record<Dir, readonly [number, number]>> = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
const BIT: Readonly<Record<Dir, number>> = { n: 1, e: 2, s: 4, w: 8 };
/** A gate opens while one of the commander's units is this near (cells, from its middle). */
export const GATE_REACH = 1.2;

export function joins(a: LineKind, b: LineKind): boolean {
  if (a === b) return true;
  if (a === 'gate') return b === 'wall' || b === 'fence';
  if (b === 'gate') return a === 'wall' || a === 'fence';
  return false;
}

export type Neighbours = Partial<Record<Dir, LineKind>>;

/** The directions a cell joins toward, in drawing order (n, w, e, then s). */
export function armsOf(kind: LineKind, nb: Neighbours): Dir[] {
  const all: Dir[] = [...BEFORE_POST, 's'];
  return all.filter((d) => {
    const k = nb[d];
    return k !== undefined && joins(kind, k);
  });
}

/** The joining neighbours as a bit mask (n 1, e 2, s 4, w 8): a trench cell's frame. */
export const maskOf = (arms: readonly Dir[]): number => arms.reduce((m, d) => m | BIT[d], 0);

/** A gate's axis: east–west unless it joins only to the north or south. */
export function gateAxis(arms: readonly Dir[]): 'ew' | 'ns' {
  const ns = arms.includes('n') || arms.includes('s');
  const ew = arms.includes('e') || arms.includes('w');
  return ns && !ew ? 'ns' : 'ew';
}

export interface Walker {
  side: number;
  x: number;
  y: number;
  inside: number;
}

/** Whether one of the commander's units outside a bunker is within GATE_REACH of the gate's middle. */
export const gateOpen = (x: number, y: number, units: readonly Walker[]): boolean =>
  units.some((u) => u.side === 0 && u.inside === 0 && Math.hypot(u.x - x, u.y - y) <= GATE_REACH);

/** The frames of a line cell, in drawing order; `variant` picks its look (docs 180, 238). */
export function lineFrames(kind: LineKind, nb: Neighbours, damaged: boolean, open: boolean, variant = 0): string[] {
  const dmg = damaged ? '_dmg' : '';
  const arms = armsOf(kind, nb);
  const v = (name: string): string => variantName(name + dmg, variant);
  switch (kind) {
    case 'trench':
      return [v(`m${maskOf(arms)}`)];
    case 'gate':
      return [`${gateAxis(arms)}_${open ? 'open' : 'closed'}${dmg}`];
    case 'fence':
    case 'wall':
    case 'sandbags': {
      if (crosses(maskOf(arms))) return [v(`r${maskOf(arms)}`)];
      const back = arms.filter((d) => d !== 's').map((d) => v(d));
      return [...back, v('post'), ...(arms.includes('s') ? [v('s')] : [])];
    }
    default:
      throw new Error(`unhandled: ${kind satisfies never}`);
  }
}
