import { type BuildingKind, type UnitKind } from '../../data/rts/match-kinds';
import { RESEARCH, type ResearchKind } from '../../data/rts/research';
import type { Building, Match } from './match';
import { lack, priceOf, researchPrice } from './match-cost';
import { issue } from './match-orders';
import { banned, researchRefusal } from './match-tech';
import { BEHIND_FRONT, buildingsOf, buildNear, countWithPlanned, countWithQueued, homeStaging, powerFor } from './brain-kit';
import { extractorsOf, tapVent } from './brain-fuel';
import { roleUnit } from './bot-roles';
import { airfieldPick, barracksPick, depotPick, newIntel, type BotIntel } from './bot-mix';

// How the bot commander climbs the tech tree (doc 137): pumps on the home vents, an armoury and a lab, research in a
// fixed order as it can pay, rocket squads (one for every two rifle squads) and artillery in its mix, an airfield and gunships when it is rich;
// and the rest of the roster by what it has seen (doc 214).

const SIDE = 0;
const ORDER: readonly ResearchKind[] = [
  'vehicleWeapons', 'infantryWeapons', 'vehicleArmour', 'infantryArmour', 'ballistics', 'fusion',
];
const GUNSHIPS = 2;

const has = (m: Match, kind: BuildingKind): boolean => buildingsOf(m, SIDE, kind).some((b) => b.done);

/** A pump once the barracks stands, a second once the depot does. */
export function pumps(m: Match): void {
  const want = (has(m, 'barracks') ? 1 : 0) + (has(m, 'depot') ? 1 : 0);
  if (extractorsOf(m, SIDE) < want) tapVent(m, SIDE, 'pump');
}

function put(m: Match, kind: BuildingKind, ahead: number): void {
  if (countWithPlanned(m, SIDE, kind) === 0 && powerFor(m, SIDE, kind)) buildNear(m, SIDE, kind, homeStaging(m, SIDE, ahead, BEHIND_FRONT));
}

/** The armoury after the depot, the lab when it can spare it, the airfield when rich. */
function buildings(m: Match): void {
  if (has(m, 'depot')) put(m, 'armoury', -3);
  if (has(m, 'armoury') && m.minerals[SIDE] >= 300 && m.fuel[SIDE] >= 100) put(m, 'lab', -4);
  if (has(m, 'lab') && m.minerals[SIDE] >= 500 && m.fuel[SIDE] >= 300) put(m, 'airfield', -1);
}

/** The research the bot wants next at a building, and what it lacks for it (null when it can start it). */
function nextResearch(m: Match, at: Building): { kind: ResearchKind; short: 'cost' | 'fuel' | null } | null {
  for (const kind of ORDER) {
    if (RESEARCH[kind].at !== at.kind) continue;
    const no = researchRefusal(m, at, kind);
    if (no === null || no === 'cost' || no === 'fuel') return { kind, short: no };
    if (no === 'queue' && at.research !== null) return null;
  }
  return null;
}

const labs = (m: Match): Building[] => buildingsOf(m, SIDE).filter((b) => b.done && (b.kind === 'armoury' || b.kind === 'lab'));

/** Minerals the bot keeps back from its army for research it waits to pay (only when the fuel is there). */
export function researchReserve(m: Match): number {
  let keep = 0;
  for (const b of labs(m)) {
    const next = nextResearch(m, b);
    const price = next && next.short !== 'fuel' ? researchPrice(next.kind, m.levels[SIDE][next.kind]) : null;
    keep += price?.cost ?? 0;
  }
  return keep;
}

export function tech(m: Match): void {
  pumps(m);
  buildings(m);
  for (const b of labs(m)) {
    const next = nextResearch(m, b);
    if (next?.short === null) issue(m, SIDE, { type: 'research', id: b.id, kind: next.kind });
  }
}

/** What a production building of the bot trains next, or null when the airfield wants nothing. */
export function nextUnit(m: Match, b: Building, withTech: boolean, intel: BotIntel = newIntel()): UnitKind | null {
  const n = (k: UnitKind): number => countWithQueued(m, SIDE, k);
  const role = roleUnit(m, b, withTech) ?? (withTech ? pick(m, b, intel) : null); // docs 172, 214
  if (role && !banned(m, SIDE, role) && !lack(m, SIDE, priceOf(role))) return role; // a mission's bans (doc 179)
  switch (b.kind) {
    case 'barracks':
      return withTech && has(m, 'armoury') && n('rocket') * 2 < n('rifleman') ? 'rocket' : 'rifleman';
    case 'depot':
      return withTech && has(m, 'lab') && n('artillery') * 3 < n('tank') ? 'artillery' : 'tank';
    default:
      return wantsGunship(m) ? 'gunship' : null;
  }
}

/** The rest of the roster's share at a building (doc 214): strafers and the lifter only after the gunships. */
function pick(m: Match, b: Building, intel: BotIntel): UnitKind | null {
  if (b.kind === 'barracks') return barracksPick(m, intel);
  if (b.kind === 'depot') return depotPick(m, intel);
  return wantsGunship(m) ? null : airfieldPick(m, intel);
}

/** Whether the bot wants another gunship. */
export const wantsGunship = (m: Match): boolean => countWithQueued(m, SIDE, 'gunship') < GUNSHIPS;
