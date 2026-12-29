import type { WaveParams as HiveParams } from '../../data/rts/difficulty';
import { FAMILY } from '../../data/rts/families';
import { UNITS } from '../../data/rts/match-kinds';
import { seesThing } from './fog';
import { isUnit, type Match, type Unit } from './match';
import { issue } from './match-orders';
import { armyOf, attackMove, homeStaging, mainOf, strengthOf, unitsOf } from './brain-kit';

// What an enemy family knows of the commander's army (docs 141, 158): the strongest army it has seen lately, from its scouts and
// every other sighting; before it has seen any, a guess of one supply a minute. The Brutal hive simply knows.

const SIDE = 1;
const MEMORY = 180; // seconds: after this a smaller count replaces a bigger one
const SCOUT_TIME = 40;

export interface Intel {
  army: number;
  /** When it last counted the army (−1: never). */
  at: number;
  scout: number;
  scoutUntil: number;
  nextScout: number;
}

export const newIntel = (p: HiveParams): Intel => ({ army: 0, at: -1, scout: 0, scoutUntil: 0, nextScout: p.scoutAt });

const seenArmy = (m: Match): number => strengthOf(armyOf(m, 0).filter((u) => seesThing(m, SIDE, u)));

/** Counts what it sees now: a bigger army, or any army once the memory has faded, replaces what it knew. */
function observe(m: Match, intel: Intel): void {
  const seen = seenArmy(m);
  if (seen > 0 && (seen >= intel.army || m.time - intel.at > MEMORY)) [intel.army, intel.at] = [seen, m.time];
}

/** The commander's army strength as the hive knows it. */
export function estimate(m: Match, p: HiveParams, intel: Intel): number {
  if (p.sees) return strengthOf(armyOf(m, 0));
  return intel.at < 0 ? m.time / 60 : intel.army;
}

function pickScout(m: Match, p: HiveParams): Unit | null {
  const f = FAMILY[m.family];
  const flier = p.glideScout ? unitsOf(m, SIDE, f.flier).find((u) => u.order.type === 'idle') : undefined;
  return flier ?? unitsOf(m, SIDE, f.worker).find((u) => u.order.type === 'gather' && u.carry === 0) ?? null;
}

function comeBack(m: Match, u: Unit): void {
  if (UNITS[u.kind].worker) return void issue(m, SIDE, { type: 'stop', ids: [u.id] }); // back to work at the next think
  const home = homeStaging(m, SIDE, 7);
  attackMove(m, SIDE, [u], home.x, home.y);
}

/** Sends a scout to the commander's HQ when one is due, and brings it back once it has had a look. */
export function scout(m: Match, p: HiveParams, intel: Intel): void {
  if (p.sees) return;
  observe(m, intel);
  if (p.scoutEvery === 0) return;
  const target = mainOf(m, 0);
  const s = m.byId.get(intel.scout);
  if (isUnit(s) && s.hp > 0) {
    const there = target !== null && seesThing(m, SIDE, target);
    if (there) [intel.army, intel.at] = [seenArmy(m), m.time]; // a look at the base counts even an empty one
    if (!there && m.time <= intel.scoutUntil) return;
    comeBack(m, s);
    intel.scout = 0;
    return;
  }
  intel.scout = 0;
  if (m.time < intel.nextScout || !target) return;
  const u = pickScout(m, p);
  if (!u) return;
  issue(m, SIDE, { type: 'move', ids: [u.id], x: target.x, y: target.y });
  Object.assign(intel, { scout: u.id, scoutUntil: m.time + SCOUT_TIME, nextScout: m.time + p.scoutEvery });
}
