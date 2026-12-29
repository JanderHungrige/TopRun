import type { StewardMixKind, StewardParams } from '../../data/rts/difficulty-stewards';
import { UNITS, type UnitKind } from '../../data/rts/match-kinds';
import type { Match } from './match';
import { countWithQueued, unitsOf } from './brain-kit';
import { missing } from './match-tech';
import { fliersOf, hardPoints, vehiclesOf } from './pack-mix';

// What the Stewards' chambers and cradle train (doc 164): lancers as the core; from ascension 1 a seer for every
// `seersPer` lancers and the callers of the tier; at the cradle skimmers by a share (one more for each commander
// gunship) and from ascension 2 a bulwark for every `bulwarksPer` lancers. When the commander leans on tanks (the
// lancer's counter) it wants a seer for every lancer and a bulwark for every two; against a walled base (WALLED walls,
// gates, bunkers and armed buildings) a seer for every two lancers, for their long siege orbs. Wave 17's eleven come by
// their shares of what each answers (doc 206), once ascension allows them: piercers and binders against the commander's
// vehicles before the seers, the rest after them.

const SIDE = 1;
const WALLED = 6;
const ANTI_ARMOUR: readonly StewardMixKind[] = ['piercer', 'binder'];
const CHAMBER_MIX: readonly StewardMixKind[] = ['weaver', 'shroud', 'glint', 'duelist'];
const CRADLE_MIX: readonly StewardMixKind[] = ['luminary', 'sail', 'dart', 'glimmer', 'ferry'];

/** Whether the commander's tanks are worth at least its rifle squads. */
function tanksLean(m: Match): boolean {
  const tanks = unitsOf(m, 0, 'tank').length;
  return tanks > 1 && tanks * UNITS.tank.cost >= unitsOf(m, 0, 'rifleman').length * UNITS.rifleman.cost;
}

const n = (m: Match, k: UnitKind): number => countWithQueued(m, SIDE, k);

/** The beings that fight in the line: what weavers, shrouds, ferries and luminaries are measured by. */
const lineOf = (m: Match): number => n(m, 'lancer') + n(m, 'duelist') + n(m, 'piercer');

/** The commander's units that can hide, and its nets: what a glimmer is for (and one from ascension 1). */
function hiders(m: Match): number {
  const units = m.units.filter((u) => u.side === 0 && u.hp > 0 && (UNITS[u.kind].camo || UNITS[u.kind].sneaks)).length;
  const nets = m.buildings.filter((b) => b.side === 0 && b.kind === 'net').length;
  return units + nets + (m.levels[SIDE].ascension >= 1 ? 1 : 0);
}

/** What each kind's share is measured by (doc 206). */
function measure(m: Match, k: StewardMixKind): number {
  switch (k) {
    case 'duelist':
      return n(m, 'lancer');
    case 'glint':
    case 'dart':
      return fliersOf(m);
    case 'piercer':
    case 'binder':
      return vehiclesOf(m);
    case 'weaver':
    case 'shroud':
    case 'luminary':
      return lineOf(m);
    case 'glimmer':
      return hiders(m);
    case 'ferry':
      return hardPoints(m) >= WALLED ? lineOf(m) : 0;
    case 'sail':
      return m.buildings.filter((b) => b.side === 0 && b.done).length;
    default:
      throw new Error(`unhandled: ${k satisfies never}`);
  }
}

/** The first kind of `order` that ascension allows and that is short of its share, if any. */
export function shareKind(m: Match, p: StewardParams, order: readonly StewardMixKind[]): StewardMixKind | null {
  for (const k of order) {
    const { per, max } = p.mix[k];
    if (per <= 0 || missing(m, SIDE, k)) continue;
    if (n(m, k) < Math.min(max, Math.floor(measure(m, k) / per))) return k;
  }
  return null;
}

export function chamberKind(m: Match, p: StewardParams): UnitKind {
  const lv = m.levels[SIDE].ascension;
  if (lv >= 1 && n(m, 'caller') < (p.callers[lv - 1] ?? 0) && n(m, 'lancer') >= 2) return 'caller';
  const armour = shareKind(m, p, ANTI_ARMOUR);
  if (armour) return armour;
  const per = tanksLean(m) ? 1 : hardPoints(m) >= WALLED ? Math.min(2, p.seersPer) : p.seersPer;
  if (lv >= 1 && n(m, 'seer') < Math.floor(n(m, 'lancer') / per)) return 'seer';
  return shareKind(m, p, CHAMBER_MIX) ?? 'lancer';
}

/** Everything the cradle wants now, first want first: a bulwark, a kind by its share, a skimmer. The brain saves for
 * a bulwark and otherwise trains the first it can pay for, so a dear one it cannot does not hold up the rest (doc 216:
 * a ferry it never afforded kept the cradle from ever training a skimmer). */
export function cradleKinds(m: Match, p: StewardParams): UnitKind[] {
  const out: UnitKind[] = [];
  const per = tanksLean(m) ? Math.min(2, p.bulwarksPer) : p.bulwarksPer;
  if (m.levels[SIDE].ascension >= 2 && n(m, 'bulwark') < Math.floor(n(m, 'lancer') / per)) out.push('bulwark');
  const share = shareKind(m, p, CRADLE_MIX);
  if (share) out.push(share);
  const skimmers = Math.floor(n(m, 'lancer') / p.skimmersPer) + unitsOf(m, 0, 'gunship').length;
  if (n(m, 'skimmer') < skimmers) out.push('skimmer');
  return out;
}

/** The cradle's first want, or null. */
export const cradleKind = (m: Match, p: StewardParams): UnitKind | null => cradleKinds(m, p)[0] ?? null;

/** Whether it wants a cradle at all on this difficulty. */
export const wantsCradle = (p: StewardParams): boolean =>
  p.skimmersPer < 99 || p.bulwarksPer < 99 || CRADLE_MIX.some((k) => p.mix[k].per > 0);
