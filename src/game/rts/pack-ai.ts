import { PACKS, type PackParams } from '../../data/rts/difficulty-packs';
import { UNITS, type UnitKind } from '../../data/rts/match-kinds';
import { CRY_MAX } from './cry-state';
import type { Brain, Building, Match, Unit } from './match';
import { priceOf, type Price } from './match-cost';
import { issue } from './match-orders';
import { supply } from './match-power';
import {
  armyOf, BEHIND_FRONT, buildingsOf, buildNear, countWithPlanned, countWithQueued, growing, homeStaging, mainOf,
  putIdleToWork, staging, unitsOf,
} from './brain-kit';
import { expand, expandSaving } from './hive-expand';
import { estimate, newIntel, scout } from './hive-intel';
import { flierRaid, newRaid, raid, type RaidSpec } from './hive-raids';
import { tierReserve, tierUp } from './hive-tiers';
import { newWaves, war, type WaveState } from './hive-war';
import { crewSize, loot } from './pack-loot';
import { hardPoints, pitKind, yardKind } from './pack-tiers';
import { followerIds, support } from './pack-support';
import { fortify, newWatch } from './enemy-fortify';

// The Warpacks' brain (doc 158): scavs mine and loot scrap, it digs pits and a yard, earns renown, trains its mix,
// scouts, raids with kites, attacks in the hive's waves (doc 141) — also when its war cry is full, and with a third of
// the packs against an open base with no army — and calls the storm when enough of it is at the front or the wave nears
// the commander's HQ. It plays by the rules like the hive. Wave 16 (doc 201): its eleven new kinds by their shares,
// patchers and drummers that follow the army, haulers that carry packs, skulkers in wait, and dust racer raids.

const THINK_EVERY = 20;
const SIDE = 1;
const FRONT = 7; // cells from a seen commander unit or building
const NEAR_HQ = 10;
const OPEN_BASE = 2; // walls and guns a base may have and still be open
const RACER_RAID = 2; // dust racers in a raid

const racerRaid = (p: PackParams): RaidSpec => ({ kind: 'racer', size: RACER_RAID, every: p.racerRaid });

function economy(m: Match, p: PackParams): void {
  putIdleToWork(m, SIDE);
  const want = p.scavs + crewSize(m, p);
  let scavs = countWithQueued(m, SIDE, 'scav');
  for (const camp of buildingsOf(m, SIDE, 'camp')) {
    if (!camp.done || scavs >= want || camp.queue.length >= 2) continue;
    if (issue(m, SIDE, { type: 'train', id: camp.id, kind: 'scav' }) === null) scavs += 1;
  }
  loot(m, p);
  tierUp(m, p.renownAt);
}

function buildings(m: Match, p: PackParams): void {
  const pits = countWithPlanned(m, SIDE, 'pit');
  const { used, cap } = supply(m, SIDE);
  const want =
    (pits === 0 && unitsOf(m, SIDE, 'scav').length >= p.firstPitScavs) ||
    (cap - used <= 4 && cap < 100 && !growing(m, SIDE, 'pit')) ||
    (m.time >= p.secondPitAt && pits < 2);
  if (want) buildNear(m, SIDE, 'pit', homeStaging(m, SIDE, 5, BEHIND_FRONT));
  if (m.levels[SIDE].renown >= 1 && countWithPlanned(m, SIDE, 'yard') === 0) buildNear(m, SIDE, 'yard', staging(m, SIDE, -2));
}

/** Whether it can pay a price and keep `keep` back; scrap it keeps back does not stop what needs no scrap. */
const spare = (m: Match, price: Price, keep: Price): boolean =>
  m.minerals[SIDE] >= price.cost + keep.cost && (price.fuel === 0 || m.fuel[SIDE] >= price.fuel + keep.fuel);

/** Trains `kind` at `b` if it can pay and keep `keep` back; scrap-hungry kinds give way to brawlers when scrap is short. */
function trainAt(m: Match, b: Building, want: UnitKind, keep: Price, fallback: UnitKind | null): void {
  const kind = spare(m, { ...priceOf(want), cost: 0 }, { cost: 0, fuel: keep.fuel }) ? want : fallback;
  if (kind && spare(m, priceOf(kind), keep)) issue(m, SIDE, { type: 'train', id: b.id, kind });
}

function troops(m: Match, p: PackParams): void {
  const short = countWithQueued(m, SIDE, 'scav') < p.scavs;
  const saved = tierReserve(m, p.renownAt);
  const keep = { cost: saved.cost + expandSaving(m, p) + (short ? 50 : 0), fuel: saved.fuel };
  const front = homeStaging(m, SIDE, 7);
  const forYard = yardKind(m, p);
  const yard = buildingsOf(m, SIDE, 'yard').find((b) => b.done);
  // the pits leave the price of a walker the yard wants and has not started
  const walker = priceOf('walker');
  const pitKeep = forYard === 'walker' && yard && yard.queue.length === 0
    ? { cost: keep.cost + walker.cost, fuel: keep.fuel + walker.fuel } : keep;
  for (const b of buildingsOf(m, SIDE)) {
    if (!b.done || (b.kind !== 'pit' && b.kind !== 'yard')) continue;
    if (!b.rally) issue(m, SIDE, { type: 'rally', id: b.id, x: front.x, y: front.y, patch: 0 });
    if (b.queue.length >= 2) continue;
    if (b.kind === 'pit') trainAt(m, b, pitKind(m, p), pitKeep, 'brawler');
    else if (forYard) trainAt(m, b, forYard, keep, null);
  }
}

/** Warpack figures within FRONT cells of a commander unit or building. */
function atFront(m: Match, army: readonly Unit[]): number {
  const foes = [...m.units.filter((u) => u.side === 0 && u.hp > 0), ...m.buildings.filter((b) => b.side === 0)];
  const near = (u: Unit): boolean => foes.some((f) => Math.hypot(f.x - u.x, f.y - u.y) < FRONT);
  return army.filter(near).reduce((n, u) => n + (UNITS[u.kind].squad ?? 1) * (u.hp > 0 ? 1 : 0), 0);
}

/** The storm: with a full meter, at least `stormFront` figures at the front or the wave near the commander's HQ (on
 * Easy as soon as the meter is full, wherever the packs are). */
function storm(m: Match, p: PackParams, waves: WaveState, army: readonly Unit[]): void {
  if (m.cry.level < CRY_MAX || m.cry.storm > 0) return;
  if (!p.smartStorm) return void issue(m, SIDE, { type: 'storm' });
  const hq = mainOf(m, 0);
  const nearHq = waves.phase === 'attack' && !!hq && army.some((u) => Math.hypot(u.x - hq.x, u.y - hq.y) < NEAR_HQ);
  if (nearHq || atFront(m, army) >= p.stormFront) issue(m, SIDE, { type: 'storm' });
}

/** They smell weakness: no commander army as they know it, and next to no walls or guns. */
const weak = (m: Match, known: number): boolean => known === 0 && hardPoints(m) <= OPEN_BASE;

/** The Warpacks' brain for one match; `params` may be a function, so a difficulty change takes effect at once. */
export function packBrain(params: PackParams | (() => PackParams) = PACKS.normal): Brain {
  const get = typeof params === 'function' ? params : (): PackParams => params;
  const first = get();
  const [waves, intel, raids, racers, watch] = [newWaves(first), newIntel(first), newRaid(), newRaid(), newWatch()];
  return (m) => {
    if (m.tick % THINK_EVERY !== 7 || m.result) return;
    const p = get();
    m.income[SIDE] = p.income;
    economy(m, p);
    buildings(m, p);
    fortify(m, p.guards, watch, tierReserve(m, p.renownAt));
    expand(m, p, tierReserve(m, p.renownAt));
    troops(m, p);
    scout(m, p, intel);
    raid(m, flierRaid(m, p), raids, waves.phase === 'home');
    raid(m, racerRaid(p), racers, waves.phase === 'home');
    const busy = new Set([intel.scout, ...raids.ids, ...racers.ids, ...followerIds(m)]);
    const army = armyOf(m, SIDE).filter((u) => !busy.has(u.id));
    if (p.cryWave && m.cry.level >= CRY_MAX && waves.phase === 'home') waves.next = Math.min(waves.next, m.time);
    const known = estimate(m, p, intel);
    war(m, weak(m, known) ? { ...p, minWave: Math.ceil(p.minWave / 3) } : p, waves, army, known);
    storm(m, p, waves, army);
    support(m, waves);
  };
}
