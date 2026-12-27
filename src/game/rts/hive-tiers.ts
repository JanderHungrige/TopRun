import { PUMP_CREW, type UnitKind } from '../../data/rts/match-kinds';
import { RESEARCH } from '../../data/rts/research';
import type { Match } from './match';
import type { Price } from './match-cost';
import { issue } from './match-orders';
import { countWithPlanned, countWithQueued, mainOf } from './brain-kit';
import { extractorsOf, tapVent } from './brain-fuel';

// The hive's climb (doc 136): taps on the fuel vents, two evolutions, and the mix its nests train at each tier.

export interface TierParams {
  /** Match times from which the hive wants its first and second tap (the first only once a nest is planned). */
  tapsAt: readonly number[];
  /** Match times from which it evolves to level 1 and 2. */
  evolveAt: readonly number[];
  /** One of each for this many warriors and spitters. */
  glidersPer: number;
  brutesPer: number;
  bombardsPer: number;
}

const SIDE = 1;
const SAVE_BEFORE = 60; // seconds before an evolution is due the hive starts saving for it

/** Drones wanted: the base number and a crew for each tap. */
export const dronesWanted = (m: Match, base: number): number => base + PUMP_CREW * extractorsOf(m, SIDE);

export function taps(m: Match, p: TierParams): void {
  const have = extractorsOf(m, SIDE);
  const due = p.tapsAt.filter((t) => m.time >= t).length;
  if (have < due && countWithPlanned(m, SIDE, 'nest') > 0) tapVent(m, SIDE, 'tap');
}

/** What the hive keeps back for its next evolution once it is due within a minute. */
export function reserve(m: Match, p: TierParams): Price {
  const level = m.levels[SIDE].evolution;
  const due = p.evolveAt[level];
  const step = RESEARCH.evolution.levels[level];
  const hive = mainOf(m, SIDE);
  if (due === undefined || !step || hive?.research === 'evolution' || m.time < due - SAVE_BEFORE) return { cost: 0, fuel: 0 };
  return { cost: step.cost, fuel: step.fuel };
}

export function evolve(m: Match, p: TierParams): void {
  const hive = mainOf(m, SIDE);
  const due = p.evolveAt[m.levels[SIDE].evolution];
  if (!hive?.done || hive.research !== null || due === undefined || m.time < due) return;
  issue(m, SIDE, { type: 'research', id: hive.id, kind: 'evolution' });
}

/** The next fighter for a nest: the tier's big ones while they are fewer than their share, else warriors and
 * spitters by `ratio` (warriors for each spitter). */
export function nestKind(m: Match, p: TierParams, ratio: number): UnitKind {
  const lv = m.levels[SIDE].evolution;
  const n = (k: UnitKind): number => countWithQueued(m, SIDE, k);
  const [warriors, spitters] = [n('warrior'), n('spitter')];
  const others = warriors + spitters;
  if (lv >= 2 && n('bombard') * p.bombardsPer < others) return 'bombard';
  if (lv >= 1 && n('brute') * p.brutesPer < others) return 'brute';
  if (lv >= 1 && n('glider') * p.glidersPer < others) return 'glider';
  return warriors < (spitters + 1) * ratio ? 'warrior' : 'spitter';
}
