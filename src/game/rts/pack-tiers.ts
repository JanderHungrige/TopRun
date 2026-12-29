import type { PackParams } from '../../data/rts/difficulty-packs';
import { UNITS, type UnitKind } from '../../data/rts/match-kinds';
import type { Match } from './match';
import { countWithQueued, unitsOf } from './brain-kit';
import { coverOf, fliersOf, hardPoints, short, vehiclesOf } from './pack-mix';

export { hardPoints } from './pack-mix';

// What the Warpacks' pits and yard train (docs 158, 201): brawlers, lobbers and pipe gunners by a ratio, and from
// renown 1 ringleaders, barrel runners, patchers, drummers, harpooners, torchers and skulkers, rattlers, haulers and
// racers, from renown 2 walkers, hurlers and blimps — each while fewer than its share.

const SIDE = 1;

/** Brawler packs for each lobber squad: one when the commander leans on tanks. */
function brawlersPerLobber(m: Match, p: PackParams): number {
  const tanks = unitsOf(m, 0, 'tank').length;
  const squads = unitsOf(m, 0, 'rifleman').length;
  return tanks > 0 && tanks * UNITS.tank.cost >= squads * UNITS.rifleman.cost ? 1 : p.lobbersPer;
}

/** Renown 1's pit kinds: the first still under its share, or null. */
function pitSpecial(m: Match, p: PackParams, packs: number, oldPacks: number): UnitKind | null {
  const n = (k: UnitKind): number => countWithQueued(m, SIDE, k);
  if (n('ringleader') < Math.min(p.leadersMax, Math.floor(oldPacks / p.leaderEvery))) return 'ringleader';
  if (n('sapper') < Math.min(p.sappersMax, Math.floor(hardPoints(m) / p.sapperPer))) return 'sapper';
  if (short(m, p, 'patcher', packs)) return 'patcher';
  if (short(m, p, 'drummer', packs)) return 'drummer';
  if (short(m, p, 'harpooner', vehiclesOf(m))) return 'harpooner';
  if (short(m, p, 'torch', coverOf(m))) return 'torch';
  return short(m, p, 'skulker', packs) ? 'skulker' : null;
}

/** The next fighter for a pit: renown 1's kinds while fewer than their share, else gunners, brawlers and lobbers. */
export function pitKind(m: Match, p: PackParams): UnitKind {
  const n = (k: UnitKind): number => countWithQueued(m, SIDE, k);
  const [brawlers, lobbers] = [n('brawler'), n('lobber')];
  const special = m.levels[SIDE].renown >= 1 ? pitSpecial(m, p, brawlers + lobbers + n('gunner'), brawlers + lobbers) : null;
  if (special) return special;
  if (short(m, p, 'gunner', brawlers + lobbers, fliersOf(m))) return 'gunner';
  return brawlers < (lobbers + 1) * brawlersPerLobber(m, p) ? 'brawler' : 'lobber';
}

/** The next for the yard, or null: walkers, hurlers and blimps from renown 2, rattlers against fliers, haulers,
 * racers, and kites by a share (one more for each commander gunship). */
export function yardKind(m: Match, p: PackParams): UnitKind | null {
  const lv = m.levels[SIDE].renown;
  if (lv < 1) return null;
  const n = (k: UnitKind): number => countWithQueued(m, SIDE, k);
  const packs = n('brawler') + n('lobber');
  const all = packs + n('gunner');
  if (lv >= 2 && n('walker') * p.walkersPer < packs) return 'walker';
  if (short(m, p, 'rattler', fliersOf(m))) return 'rattler';
  if (lv >= 2 && short(m, p, 'hurler', hardPoints(m))) return 'hurler';
  if (lv >= 2 && short(m, p, 'blimp', all)) return 'blimp';
  if (short(m, p, 'hauler', all)) return 'hauler';
  if (short(m, p, 'racer', all)) return 'racer';
  const kites = Math.floor(packs / p.kitesPer) + unitsOf(m, 0, 'gunship').length;
  return n('kite') < kites ? 'kite' : null;
}
