import { HIVES, type HiveParams } from '../../data/rts/difficulty';
import { UNITS, type UnitKind } from '../../data/rts/match-kinds';
import type { Brain, Match } from './match';
import { priceOf, type Price } from './match-cost';
import { issue } from './match-orders';
import { supply } from './match-power';
import {
  armyOf, BEHIND_FRONT, buildingsOf, buildNear, countWithPlanned, countWithQueued, growing, homeStaging, putIdleToWork,
  unitsOf,
} from './brain-kit';
import { crewPumps } from './brain-fuel';
import { fortify, newWatch } from './enemy-fortify';
import { expand, expandSaving } from './hive-expand';
import { estimate, newIntel, scout } from './hive-intel';
import { flierRaid, newRaid, raid } from './hive-raids';
import { dronesWanted, evolve, nestKind, reserve, taps } from './hive-tiers';
import { newWaves, war } from './hive-war';
import { followerIds, support, SWARM_KIT } from './pack-support';

export type { HiveParams } from '../../data/rts/difficulty';

// The hive's brain (docs 125, 136, 141): mines and taps fuel, grows nests and a second hive, evolves twice, trains its
// fighters by tier, scouts, raids, defends its buildings and attacks the commander in waves. It plays by the rules
// (issue() pays and checks like for a player). Its parameters come from the difficulty and may change mid-match.

export const HIVE_NORMAL: HiveParams = HIVES.normal;

const THINK_EVERY = 20;
const SIDE = 1;

function economy(m: Match, p: HiveParams): void {
  crewPumps(m, SIDE);
  putIdleToWork(m, SIDE);
  let drones = countWithQueued(m, SIDE, 'drone');
  for (const hive of buildingsOf(m, SIDE, 'hive')) {
    if (!hive.done || drones >= dronesWanted(m, p.drones) || hive.queue.length >= 2) continue;
    if (issue(m, SIDE, { type: 'train', id: hive.id, kind: 'drone' }) === null) drones += 1;
  }
  taps(m, p);
  evolve(m, p);
}

function nests(m: Match, p: HiveParams): void {
  const have = countWithPlanned(m, SIDE, 'nest');
  const { used, cap } = supply(m, SIDE);
  const drones = unitsOf(m, SIDE, 'drone').length;
  const want =
    (have === 0 && drones >= p.firstNestDrones) ||
    (cap - used <= 4 && cap < 100 && !growing(m, SIDE, 'nest')) ||
    (m.time >= p.secondNestAt && have < 2);
  if (want) buildNear(m, SIDE, 'nest', homeStaging(m, SIDE, 5, BEHIND_FRONT));
}

/** Warriors for each spitter: more spitters when the commander leans on tanks (worth as much as its rifle squads). */
function warriorsPerSpitter(m: Match): number {
  const tanks = unitsOf(m, 0, 'tank').length;
  const squads = unitsOf(m, 0, 'rifleman').length;
  return tanks * UNITS.tank.cost >= squads * UNITS.rifleman.cost && tanks > 0 ? 1 : 2;
}

/** Whether the hive can pay a price and still keep `keep` back. */
const spare = (m: Match, price: Price, keep: Price): boolean =>
  m.minerals[SIDE] >= price.cost + keep.cost && m.fuel[SIDE] >= price.fuel + keep.fuel;

function troops(m: Match, p: HiveParams): void {
  const short = countWithQueued(m, SIDE, 'drone') < dronesWanted(m, p.drones);
  const ratio = warriorsPerSpitter(m);
  const saved = reserve(m, p);
  const keep = { cost: saved.cost + expandSaving(m, p) + (short ? 50 : 0), fuel: saved.fuel };
  const front = homeStaging(m, SIDE, 7);
  for (const nest of buildingsOf(m, SIDE, 'nest')) {
    if (!nest.done) continue;
    if (!nest.rally) issue(m, SIDE, { type: 'rally', id: nest.id, x: front.x, y: front.y, patch: 0 });
    if (nest.queue.length >= 2) continue;
    const want = nestKind(m, p, ratio);
    const kind: UnitKind = spare(m, { ...priceOf(want), cost: 0 }, { cost: 0, fuel: keep.fuel }) ? want : 'warrior';
    if (spare(m, priceOf(kind), keep)) issue(m, SIDE, { type: 'train', id: nest.id, kind });
  }
}

/** The hive's brain for one match; `params` may be a function, so a difficulty change takes effect at once. */
export function hiveBrain(params: HiveParams | (() => HiveParams) = HIVE_NORMAL): Brain {
  const get = typeof params === 'function' ? params : (): HiveParams => params;
  const first = get();
  const [waves, intel, raids, watch] = [newWaves(first), newIntel(first), newRaid(), newWatch()];
  return (m) => {
    if (m.tick % THINK_EVERY !== 7 || m.result) return;
    const p = get();
    m.income[SIDE] = p.income;
    economy(m, p);
    nests(m, p);
    fortify(m, p.guards, watch, reserve(m, p));
    expand(m, p, reserve(m, p));
    troops(m, p);
    scout(m, p, intel);
    raid(m, flierRaid(m, p), raids, waves.phase === 'home');
    const busy = new Set([intel.scout, ...raids.ids, ...followerIds(m, SWARM_KIT)]);
    war(m, p, waves, armyOf(m, SIDE).filter((u) => !busy.has(u.id)), estimate(m, p, intel));
    support(m, waves, SWARM_KIT);
  };
}
