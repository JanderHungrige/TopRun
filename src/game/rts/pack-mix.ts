import type { MixKind, PackParams } from '../../data/rts/difficulty-packs';
import { BUILDINGS, UNITS, type BuildingKind } from '../../data/rts/match-kinds';
import type { Match } from './match';
import { countWithQueued } from './brain-kit';

// What the Warpacks' brain measures for wave 16's shares (doc 201): how many of a kind it wants is one for every `per`
// of the kind's measure, at most `max`. It reads the commander's units and buildings as the old brain did (doc 158).

const SIDE = 1;

/** How many of a kind the share wants for a measure, plus `extra` (gunners: one more for each commander flier). */
export function wanted(p: PackParams, kind: MixKind, measure: number, extra = 0): number {
  const { per, max } = p.mix[kind];
  return per > 0 ? Math.min(max, Math.floor(measure / per) + extra) : 0;
}

/** Whether the brain wants another of a kind: fewer alive and queued than its share. */
export const short = (m: Match, p: PackParams, kind: MixKind, measure: number, extra = 0): boolean =>
  countWithQueued(m, SIDE, kind) < wanted(p, kind, measure, extra);

/** The commander's fliers. */
export const fliersOf = (m: Match): number => m.units.filter((u) => u.side === 0 && u.hp > 0 && UNITS[u.kind].air).length;

/** The commander's ground vehicles that fight or carry (its crawlers mine and do not count). */
export const vehiclesOf = (m: Match): number =>
  m.units.filter((u) => u.side === 0 && u.hp > 0 && UNITS[u.kind].vehicle && !UNITS[u.kind].air && !UNITS[u.kind].worker).length;

const COVER: ReadonlySet<BuildingKind> = new Set<BuildingKind>(['sandbags', 'trench', 'bunker']);

/** The commander's finished sandbags, trenches and bunkers: what fire is for. */
export const coverOf = (m: Match): number => m.buildings.filter((b) => b.side === 0 && b.done && COVER.has(b.kind)).length;

/** The commander's walls, gates, bunkers and armed buildings — what a barrel runner and a hurler are for. */
export function hardPoints(m: Match): number {
  const hard = (k: BuildingKind): boolean => k === 'wall' || k === 'gate' || k === 'bunker' || !!BUILDINGS[k].weapon;
  return m.buildings.filter((b) => b.side === 0 && b.done && hard(b.kind)).length;
}
