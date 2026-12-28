import type { StewardParams } from '../../data/rts/difficulty-stewards';
import type { UnitKind } from '../../data/rts/match-kinds';
import type { Match } from './match';
import { UNITS } from '../../data/rts/match-kinds';
import { countWithQueued, unitsOf } from './brain-kit';
import { hardPoints } from './pack-tiers';

// What the Stewards' chambers and cradle train (doc 164): lancers as the core; from ascension 1 a seer for every
// `seersPer` lancers and the callers of the tier; at the cradle skimmers by a share (one more for each commander
// gunship) and from ascension 2 a bulwark for every `bulwarksPer` lancers. When the commander leans on tanks (the
// lancer's counter) it wants a seer for every lancer and a bulwark for every two; against a walled base (WALLED walls,
// gates, bunkers and armed buildings) a seer for every two lancers, for their long siege orbs.

const SIDE = 1;
const WALLED = 6;

/** Whether the commander's tanks are worth at least its rifle squads. */
function tanksLean(m: Match): boolean {
  const tanks = unitsOf(m, 0, 'tank').length;
  return tanks > 1 && tanks * UNITS.tank.cost >= unitsOf(m, 0, 'rifleman').length * UNITS.rifleman.cost;
}

export function chamberKind(m: Match, p: StewardParams): UnitKind {
  const lv = m.levels[SIDE].ascension;
  const n = (k: UnitKind): number => countWithQueued(m, SIDE, k);
  if (lv >= 1 && n('caller') < (p.callers[lv - 1] ?? 0) && n('lancer') >= 2) return 'caller';
  const per = tanksLean(m) ? 1 : hardPoints(m) >= WALLED ? Math.min(2, p.seersPer) : p.seersPer;
  if (lv >= 1 && n('seer') < Math.floor(n('lancer') / per)) return 'seer';
  return 'lancer';
}

export function cradleKind(m: Match, p: StewardParams): UnitKind | null {
  const lv = m.levels[SIDE].ascension;
  const n = (k: UnitKind): number => countWithQueued(m, SIDE, k);
  const per = tanksLean(m) ? Math.min(2, p.bulwarksPer) : p.bulwarksPer;
  if (lv >= 2 && n('bulwark') < Math.floor(n('lancer') / per)) return 'bulwark';
  const skimmers = Math.floor(n('lancer') / p.skimmersPer) + unitsOf(m, 0, 'gunship').length;
  return n('skimmer') < skimmers ? 'skimmer' : null;
}

/** Whether it wants a cradle at all on this difficulty. */
export const wantsCradle = (p: StewardParams): boolean => p.skimmersPer < 99 || p.bulwarksPer < 99;
