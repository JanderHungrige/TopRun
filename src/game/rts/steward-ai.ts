import { STEWARDS, type StewardParams } from '../../data/rts/difficulty-stewards';
import type { UnitKind } from '../../data/rts/match-kinds';
import type { Brain, Building, Match } from './match';
import { priceOf, type Price } from './match-cost';
import { issue } from './match-orders';
import { supply } from './match-power';
import {
  armyOf, BEHIND_FRONT, buildingsOf, buildNear, countWithPlanned, countWithQueued, growing, homeStaging, putIdleToWork,
  staging,
} from './brain-kit';
import { expand, expandSaving } from './hive-expand';
import { estimate, newIntel, scout } from './hive-intel';
import { flierRaid, newRaid, raid } from './hive-raids';
import { tierReserve, tierUp } from './hive-tiers';
import { newWaves, war } from './hive-war';
import { pullBack, riftAtFront, spreadGlow } from './steward-ground';
import { chamberKind, cradleKinds, wantsCradle } from './steward-mix';
import { followerIds, STEWARD_KIT, support } from './pack-support';
import { fortify, newWatch } from './enemy-fortify';

// The Stewards' brain (doc 164): gleaners mine, spires spread the glow until its light is enough, chambers, ascension,
// the cradle and the renewal gate; it trains few, dear units, walks hurt ones back onto its glow, attacks in the
// hive's waves (doc 141) and opens a rift at the front while a wave attacks. It plays by the rules like the others.
// Wave 17's weavers, shrouds and glimmers follow the army, its ferries carry lancers and duelists (doc 206).

const THINK_EVERY = 20;
const SIDE = 1;
const PER_BEACON = 6; // more gleaners for each beacon after the first

function economy(m: Match, p: StewardParams): void {
  putIdleToWork(m, SIDE);
  const beacons = buildingsOf(m, SIDE, 'beacon');
  const want = p.gleaners + PER_BEACON * Math.max(0, beacons.length - 1);
  let gleaners = countWithQueued(m, SIDE, 'gleaner');
  for (const b of beacons) {
    if (!b.done || gleaners >= want || b.queue.length >= 2) continue;
    if (issue(m, SIDE, { type: 'train', id: b.id, kind: 'gleaner' }) === null) gleaners += 1;
  }
  tierUp(m, p.ascendAt);
}

function buildings(m: Match, p: StewardParams): void {
  const chambers = countWithPlanned(m, SIDE, 'chamber');
  const { used, cap } = supply(m, SIDE);
  const want =
    (chambers === 0 && countWithQueued(m, SIDE, 'gleaner') >= p.firstChamberGleaners) ||
    (cap - used <= 4 && cap < 100 && !growing(m, SIDE, 'chamber')) ||
    (m.time >= p.secondChamberAt && chambers < 2);
  if (want) buildNear(m, SIDE, 'chamber', homeStaging(m, SIDE, 4, BEHIND_FRONT));
  const lv = m.levels[SIDE].ascension;
  if (lv >= 1 && wantsCradle(p) && countWithPlanned(m, SIDE, 'cradle') === 0) buildNear(m, SIDE, 'cradle', staging(m, SIDE, -2));
  if (lv >= 1 && p.renewal && countWithPlanned(m, SIDE, 'renewal') === 0) buildNear(m, SIDE, 'renewal', staging(m, SIDE, -3));
}

/** Whether it can pay a price and keep `keep` back; light it keeps back does not stop what needs no light. */
const spare = (m: Match, price: Price, keep: Price): boolean =>
  m.minerals[SIDE] >= price.cost + keep.cost && (price.fuel === 0 || m.fuel[SIDE] >= price.fuel + keep.fuel);

/** Trains `want` at `b` if it can pay and keep `keep` back; light-hungry kinds give way to lancers when light is short. */
function trainAt(m: Match, b: Building, want: UnitKind, keep: Price, fallback: UnitKind | null): void {
  const kind = spare(m, { ...priceOf(want), cost: 0 }, { cost: 0, fuel: keep.fuel }) ? want : fallback;
  if (kind && spare(m, priceOf(kind), keep)) issue(m, SIDE, { type: 'train', id: b.id, kind });
}

/** What it keeps back after ascension 1 for the cradle and the renewal gate it wants and has not placed yet, so wave
 * 17's light-paid beings do not starve them (doc 206). */
function buildSaving(m: Match, p: StewardParams): Price {
  const out = { cost: 0, fuel: 0 };
  if (m.levels[SIDE].ascension < 1) return out;
  for (const [k, on] of [['cradle', wantsCradle(p)], ['renewal', p.renewal]] as const) {
    if (!on || countWithPlanned(m, SIDE, k) > 0) continue;
    const price = priceOf(k);
    [out.cost, out.fuel] = [out.cost + price.cost, out.fuel + price.fuel];
  }
  return out;
}

function troops(m: Match, p: StewardParams): void {
  const short = countWithQueued(m, SIDE, 'gleaner') < p.gleaners;
  const saved = tierReserve(m, p.ascendAt);
  const build = buildSaving(m, p);
  const keep = { cost: saved.cost + build.cost + expandSaving(m, p) + (short ? 50 : 0), fuel: saved.fuel + build.fuel };
  const front = homeStaging(m, SIDE, 6);
  for (const b of buildingsOf(m, SIDE)) {
    if (!b.done || (b.kind !== 'chamber' && b.kind !== 'cradle')) continue;
    if (!b.rally) issue(m, SIDE, { type: 'rally', id: b.id, x: front.x, y: front.y, patch: 0 });
    if (b.queue.length >= 2) continue;
    if (b.kind === 'chamber') trainAt(m, b, chamberKind(m, p), keep, 'lancer');
    else {
      const wants = cradleKinds(m, p);
      // it saves for a bulwark; any other want it cannot pay for gives way to the next (doc 216)
      const kind = wants[0] === 'bulwark' ? wants[0] : wants.find((k) => spare(m, priceOf(k), keep));
      if (kind && spare(m, priceOf(kind), keep)) issue(m, SIDE, { type: 'train', id: b.id, kind });
    }
  }
}

/** The Stewards' brain for one match; `params` may be a function, so a difficulty change takes effect at once. */
export function stewardBrain(params: StewardParams | (() => StewardParams) = STEWARDS.normal): Brain {
  const get = typeof params === 'function' ? params : (): StewardParams => params;
  const first = get();
  const [waves, intel, raids, watch] = [newWaves(first), newIntel(first), newRaid(), newWatch()];
  const resting = new Set<number>();
  return (m) => {
    if (m.tick % THINK_EVERY !== 7 || m.result) return;
    const p = get();
    m.income[SIDE] = p.income;
    economy(m, p);
    spreadGlow(m, p);
    buildings(m, p);
    fortify(m, p.guards, watch, tierReserve(m, p.ascendAt));
    expand(m, p, tierReserve(m, p.ascendAt));
    troops(m, p);
    scout(m, p, intel);
    raid(m, flierRaid(m, p), raids, waves.phase === 'home');
    const busy = new Set([intel.scout, ...raids.ids, ...followerIds(m, STEWARD_KIT)]);
    pullBack(m, p, resting, armyOf(m, SIDE).filter((u) => !busy.has(u.id)));
    const army = armyOf(m, SIDE).filter((u) => !busy.has(u.id) && !resting.has(u.id));
    war(m, p, waves, army, estimate(m, p, intel));
    if (waves.phase === 'attack') riftAtFront(m, p, army);
    support(m, waves, STEWARD_KIT);
  };
}
