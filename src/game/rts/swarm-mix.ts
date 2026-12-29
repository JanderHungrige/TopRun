import type { SwarmMix, SwarmMixKind } from '../../data/rts/difficulty-swarm';
import { infantry, UNITS, type UnitKind } from '../../data/rts/match-kinds';
import type { Match } from './match';
import { countWithQueued } from './brain-kit';
import { missing } from './match-tech';
import { fliersOf, hardPoints, vehiclesOf } from './pack-mix';

// What the hive's nests train of wave 18's eleven (doc 211): each by a share of what it answers, read from what the
// brain already reads — the commander's squads, fliers, vehicles and hiders, and the Swarm's own line. The anti-armour
// comes before the evolutions' big ones, the rest after them.

const SIDE = 1;
const WALLED = 6; // the commander's hard points from which the hive wants bearers over the walls

/** Before the brutes, bombards and gliders: what the commander's armour asks for. */
export const ANTI_ARMOUR: readonly SwarmMixKind[] = ['borer', 'spinner'];
/** After them. */
export const BROOD_MIX: readonly SwarmMixKind[] = ['maw', 'drifter', 'delver', 'burster', 'quill', 'thorn', 'nurse', 'feeler', 'bearer'];

const n = (m: Match, k: UnitKind): number => countWithQueued(m, SIDE, k);

/** The commander's infantry: what bursters and delvers are for. */
const squadsOf = (m: Match): number =>
  m.units.filter((u) => u.side === 0 && u.hp > 0 && infantry(u.kind) && !UNITS[u.kind].worker).length;

/** The Swarm's own line: what nurses and maws are measured by. */
const lineOf = (m: Match): number =>
  n(m, 'warrior') + n(m, 'spitter') + n(m, 'burster') + n(m, 'delver') + n(m, 'quill') + n(m, 'borer');

/** The commander's units that can hide, and its nets (and one from evolution 1): what a feeler is for. */
function hiders(m: Match): number {
  const units = m.units.filter((u) => u.side === 0 && u.hp > 0 && (UNITS[u.kind].camo || UNITS[u.kind].sneaks)).length;
  const nets = m.buildings.filter((b) => b.side === 0 && b.kind === 'net').length;
  return units + nets + (m.levels[SIDE].evolution >= 1 ? 1 : 0);
}

function measure(m: Match, k: SwarmMixKind): number {
  switch (k) {
    case 'burster':
    case 'delver':
      return squadsOf(m);
    case 'quill':
    case 'thorn':
      return fliersOf(m);
    case 'spinner':
    case 'borer':
    case 'drifter':
      return vehiclesOf(m);
    case 'nurse':
    case 'maw':
      return lineOf(m);
    case 'feeler':
      return hiders(m);
    case 'bearer':
      return hardPoints(m) >= WALLED ? lineOf(m) : 0;
    default:
      throw new Error(`unhandled: ${k satisfies never}`);
  }
}

/** The first kind of `order` that evolution allows and that is short of its share, if any. */
export function swarmShare(m: Match, mix: SwarmMix, order: readonly SwarmMixKind[]): SwarmMixKind | null {
  for (const k of order) {
    const { per, max } = mix[k];
    if (per <= 0 || missing(m, SIDE, k)) continue;
    if (n(m, k) < Math.min(max, Math.floor(measure(m, k) / per))) return k;
  }
  return null;
}
