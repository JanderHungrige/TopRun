import type { HewerParams, HewerShare } from '../../data/rts/difficulty-hewers';
import { UNITS, type UnitKind } from '../../data/rts/match-kinds';
import { countWithQueued, unitsOf } from './brain-kit';
import type { Match } from './match';
import { fliersOf, hardPoints, vehiclesOf } from './pack-mix';
import { snuffable } from './douse';

// What the Ice Hewers' lodges and yard train (doc 275): axe bearers and block throwers by a ratio; from deep frost 1 a storm caller,
// snuffers for the commander's fires, drift stalkers, sleds against vehicles and birds; from deep frost 2 shagbacks and glacier slings.

const SIDE = 1;

/** The commander's fires a snuffer could put out. */
export const firesToSnuff = (m: Match): number =>
  m.buildings.filter((b) => b.side === 0 && b.hp > 0 && !b.held && snuffable(b)).length + m.units.filter((u) => u.side === 0 && u.hp > 0 && u.kind === 'kitchen').length;

const short = (m: Match, p: HewerParams, kind: HewerShare, measure: number): boolean => {
  const { per, max } = p.mix[kind];
  return per > 0 && countWithQueued(m, SIDE, kind) < Math.min(max, Math.ceil(measure / per - 0.5));
};

const squads = (m: Match): number => countWithQueued(m, SIDE, 'axer') + countWithQueued(m, SIDE, 'icethrower');

/** Axe squads for each of block throwers: half as many when the commander leans on tanks or flies. */
function ratio(m: Match, p: HewerParams): number {
  const armour = unitsOf(m, 0).reduce((n, u) => n + (UNITS[u.kind].vehicle && !UNITS[u.kind].worker ? UNITS[u.kind].cost : 0), 0);
  const foot = unitsOf(m, 0).reduce((n, u) => n + (UNITS[u.kind].vehicle || UNITS[u.kind].worker ? 0 : UNITS[u.kind].cost), 0);
  return fliersOf(m) > 0 || armour > foot ? p.axersPer / 2 : p.axersPer;
}

/** The next fighter for a lodge. */
export function lodgeKind(m: Match, p: HewerParams): UnitKind {
  const n = (k: UnitKind): number => countWithQueued(m, SIDE, k);
  const fighters = squads(m);
  if (m.levels[SIDE].deepfrost >= 1) {
    if (n('stormcaller') < Math.min(p.callersMax, Math.floor(fighters / p.callerEvery))) return 'stormcaller';
    if (short(m, p, 'damper', firesToSnuff(m))) return 'damper';
    if (short(m, p, 'driftstalker', fighters)) return 'driftstalker';
  }
  return n('axer') < (n('icethrower') + 1) * ratio(m, p) ? 'axer' : 'icethrower';
}

/** What the yard would like next, the first choice first; nothing before deep frost 1. */
export function yardKinds(m: Match, p: HewerParams): UnitKind[] {
  const lv = m.levels[SIDE].deepfrost;
  if (lv < 1) return [];
  const fighters = squads(m);
  const out: UnitKind[] = [];
  if (lv >= 2 && short(m, p, 'shagback', fighters)) out.push('shagback');
  if (lv >= 2 && short(m, p, 'glacier', hardPoints(m))) out.push('glacier');
  if (short(m, p, 'sledge', vehiclesOf(m))) out.push('sledge');
  if (short(m, p, 'stormbird', fighters + fliersOf(m) * 2)) out.push('stormbird');
  return out;
}
