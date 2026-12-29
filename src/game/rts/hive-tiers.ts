import type { HiveParams } from '../../data/rts/difficulty';
import { PUMP_CREW, type UnitKind } from '../../data/rts/match-kinds';
import { RESEARCH } from '../../data/rts/research';
import type { Match } from './match';
import { FAMILY } from '../../data/rts/families';
import type { Price } from './match-cost';
import { issue } from './match-orders';
import { buildingsOf, countWithPlanned, countWithQueued, mainOf } from './brain-kit';
import { extractorsOf, tapVent } from './brain-fuel';
import { fieldsEmpty } from './hive-expand';
import { ANTI_ARMOUR, BROOD_MIX, swarmShare } from './swarm-mix';

// The hive's climb (docs 136, 141, 211): taps on the fuel vents, two evolutions, and the mix its nests train at each tier;
// the tier steps are shared with the Warpacks' renown (doc 158).

/** The difficulty's numbers for the climb (doc 141); the first tap waits until a nest is planned. */
export type TierParams = Pick<HiveParams, 'tapsAt' | 'evolveAt' | 'glidersPer' | 'brutesPer' | 'bombardsPer' | 'mix'>;

const SIDE = 1;
const SAVE_BEFORE = 60; // seconds before an evolution is due the hive starts saving for it
const PER_HIVE = 8; // more drones for each hive after the first (doc 141)

/** Drones wanted: the base number, a crew for each tap and more for a second hive. */
export const dronesWanted = (m: Match, base: number): number =>
  base + PUMP_CREW * extractorsOf(m, SIDE) + PER_HIVE * Math.max(0, buildingsOf(m, SIDE, 'hive').length - 1);

export function taps(m: Match, p: TierParams): void {
  const have = extractorsOf(m, SIDE);
  const due = p.tapsAt.filter((t) => m.time >= t).length;
  if (have < due && countWithPlanned(m, SIDE, 'nest') > 0) tapVent(m, SIDE, 'tap');
}

/** What a family keeps back for its next tier (evolution, renown) once it is due within a minute at `at`; nothing once its
 * fields are empty (doc 229): it would sit on the money for good. */
export function tierReserve(m: Match, at: readonly number[]): Price {
  const tier = FAMILY[m.family].tier;
  const level = m.levels[SIDE][tier];
  const due = at[level];
  const step = RESEARCH[tier].levels[level];
  const main = mainOf(m, SIDE);
  if (due === undefined || !step || main?.research === tier || m.time < due - SAVE_BEFORE || fieldsEmpty(m)) return { cost: 0, fuel: 0 };
  return { cost: step.cost, fuel: step.fuel };
}

/** Starts the family's next tier at its main building once it is due. */
export function tierUp(m: Match, at: readonly number[]): void {
  const tier = FAMILY[m.family].tier;
  const main = mainOf(m, SIDE);
  const due = at[m.levels[SIDE][tier]];
  if (!main?.done || main.research !== null || due === undefined || m.time < due) return;
  issue(m, SIDE, { type: 'research', id: main.id, kind: tier });
}

/** What the hive keeps back for its next evolution. */
export const reserve = (m: Match, p: TierParams): Price => tierReserve(m, p.evolveAt);

export const evolve = (m: Match, p: TierParams): void => tierUp(m, p.evolveAt);

/** The next fighter for a nest: wave 18's anti-armour by its share (doc 211), the tier's big ones while they are fewer
 * than their share, the rest of wave 18's eleven by theirs, else warriors and spitters by `ratio` (warriors for each
 * spitter). */
export function nestKind(m: Match, p: TierParams, ratio: number): UnitKind {
  const lv = m.levels[SIDE].evolution;
  const n = (k: UnitKind): number => countWithQueued(m, SIDE, k);
  const [warriors, spitters] = [n('warrior'), n('spitter')];
  const others = warriors + spitters;
  const armour = swarmShare(m, p.mix, ANTI_ARMOUR);
  if (armour) return armour;
  if (lv >= 2 && n('bombard') * p.bombardsPer < others) return 'bombard';
  if (lv >= 1 && n('brute') * p.brutesPer < others) return 'brute';
  if (lv >= 1 && n('glider') * p.glidersPer < others) return 'glider';
  return swarmShare(m, p.mix, BROOD_MIX) ?? (warriors < (spitters + 1) * ratio ? 'warrior' : 'spitter');
}
