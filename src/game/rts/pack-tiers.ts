import type { PackParams } from '../../data/rts/difficulty-packs';
import { BUILDINGS, UNITS, type BuildingKind, type UnitKind } from '../../data/rts/match-kinds';
import type { Match } from './match';
import { countWithQueued, unitsOf } from './brain-kit';

// What the Warpacks' pits and yard train (doc 158): brawlers and lobbers by a ratio, and from renown 1 ringleaders,
// barrel runners against walls and armed buildings and kites, from renown 2 walkers — each while fewer than its share.

const SIDE = 1;

/** Brawler packs for each lobber squad: one when the commander leans on tanks. */
function brawlersPerLobber(m: Match, p: PackParams): number {
  const tanks = unitsOf(m, 0, 'tank').length;
  const squads = unitsOf(m, 0, 'rifleman').length;
  return tanks > 0 && tanks * UNITS.tank.cost >= squads * UNITS.rifleman.cost ? 1 : p.lobbersPer;
}

/** The commander's walls, gates, bunkers and armed buildings — what a barrel runner is for. */
export function hardPoints(m: Match): number {
  const hard = (k: BuildingKind): boolean => k === 'wall' || k === 'gate' || k === 'bunker' || !!BUILDINGS[k].weapon;
  return m.buildings.filter((b) => b.side === 0 && b.done && hard(b.kind)).length;
}

/** The next fighter for a pit: the tier's special ones while fewer than their share, else brawlers and lobbers. */
export function pitKind(m: Match, p: PackParams): UnitKind {
  const lv = m.levels[SIDE].renown;
  const n = (k: UnitKind): number => countWithQueued(m, SIDE, k);
  const [brawlers, lobbers] = [n('brawler'), n('lobber')];
  const packs = brawlers + lobbers;
  if (lv >= 1 && n('ringleader') < Math.min(p.leadersMax, Math.floor(packs / p.leaderEvery))) return 'ringleader';
  if (lv >= 1 && n('sapper') < Math.min(p.sappersMax, Math.floor(hardPoints(m) / p.sapperPer))) return 'sapper';
  return brawlers < (lobbers + 1) * brawlersPerLobber(m, p) ? 'brawler' : 'lobber';
}

/** The next for the yard, or null: kites by a share (one more for each commander gunship), walkers from renown 2. */
export function yardKind(m: Match, p: PackParams): UnitKind | null {
  const lv = m.levels[SIDE].renown;
  const n = (k: UnitKind): number => countWithQueued(m, SIDE, k);
  const packs = n('brawler') + n('lobber');
  if (lv >= 2 && n('walker') * p.walkersPer < packs) return 'walker';
  const kites = Math.floor(packs / p.kitesPer) + unitsOf(m, 0, 'gunship').length;
  return lv >= 1 && n('kite') < kites ? 'kite' : null;
}
