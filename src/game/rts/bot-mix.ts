import { BUILDINGS, UNITS, type UnitKind } from '../../data/rts/match-kinds';
import { seesThing } from './fog';
import type { Match, Unit } from './match';
import { buildingsOf, countWithQueued } from './brain-kit';

// The rest of the commander's roster for the bot (doc 214): what it has seen of the enemy (the most fliers, infantry,
// armour and defences in sight at once) and the shares it trains the eight it left out before by — flamers against
// massed infantry, mortars against defences or big infantry crowds, a commando, flak tanks against fliers, a
// minelayer, carriers for the squads, strafers against armour and a lifter. Each needs what the commander needs for it.

const SIDE = 0;

/** The most of each the bot has seen of the enemy at once. */
export interface BotIntel {
  fliers: number;
  infantry: number;
  armour: number;
  defences: number;
}

export const newIntel = (): BotIntel => ({ fliers: 0, infantry: 0, armour: 0, defences: 0 });

/** Enemy infantry: on foot, not a worker, not large. */
const onFoot = (u: Unit): boolean => !UNITS[u.kind].worker && !UNITS[u.kind].vehicle && !UNITS[u.kind].air && !UNITS[u.kind].large;
const armoured = (u: Unit): boolean => !UNITS[u.kind].air && (UNITS[u.kind].vehicle === true || UNITS[u.kind].large === true);

/** What the bot sees of the enemy now, kept as the most it has seen. */
export function scout(m: Match, intel: BotIntel): void {
  const seen = m.units.filter((u) => u.side !== SIDE && u.hp > 0 && u.inside === 0 && seesThing(m, SIDE, u));
  intel.fliers = Math.max(intel.fliers, seen.filter((u) => UNITS[u.kind].air && UNITS[u.kind].weapon.hits !== 'none').length);
  intel.infantry = Math.max(intel.infantry, seen.filter(onFoot).length);
  intel.armour = Math.max(intel.armour, seen.filter(armoured).length);
  const guns = m.buildings.filter((b) => b.side !== SIDE && b.hp > 0 && BUILDINGS[b.kind].weapon && seesThing(m, SIDE, b));
  intel.defences = Math.max(intel.defences, guns.length);
}

const n = (m: Match, k: UnitKind): number => countWithQueued(m, SIDE, k);
const has = (m: Match, kind: 'armoury' | 'lab' | 'airfield'): boolean => buildingsOf(m, SIDE, kind).some((b) => b.done);
const squads = (m: Match): number => n(m, 'rifleman') + n(m, 'rocket') + n(m, 'flamer');

/** Flamers one for three rifle squads once it has seen six enemy infantry; mortars one for four squads (three at most)
 * against defences or a crowd; one commando, two from minute 15. */
export function barracksPick(m: Match, intel: BotIntel): UnitKind | null {
  if (has(m, 'armoury') && intel.infantry >= 6 && n(m, 'flamer') * 3 < n(m, 'rifleman')) return 'flamer';
  const crowd = intel.defences >= 2 || intel.infantry >= 10;
  if (has(m, 'lab') && crowd && n(m, 'mortar') < Math.min(3, Math.floor(squads(m) / 4))) return 'mortar';
  if (has(m, 'lab') && n(m, 'commando') < (m.time >= 15 * 60 ? 2 : 1)) return 'commando';
  return null;
}

/** Flak tanks one for two fliers seen (three at most); one minelayer; a carrier for every six squads (two at most). */
export function depotPick(m: Match, intel: BotIntel): UnitKind | null {
  if (n(m, 'flakTank') < Math.min(3, Math.ceil(intel.fliers / 2))) return 'flakTank';
  if (has(m, 'armoury') && n(m, 'minelayer') < 1) return 'minelayer';
  if (has(m, 'armoury') && n(m, 'carrier') < Math.min(2, Math.floor(squads(m) / 6))) return 'carrier';
  return null;
}

/** After its two gunships: strafers (two against armour, else one), then a lifter. */
export function airfieldPick(m: Match, intel: BotIntel): UnitKind | null {
  if (n(m, 'strafer') < (intel.armour >= 4 ? 2 : 1)) return 'strafer';
  if (n(m, 'lifter') < 1) return 'lifter';
  return null;
}
