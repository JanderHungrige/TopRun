import type { UnitKind } from '../../data/rts/match-kinds';
import { other, type Brain, type Match, type Unit } from './match';
import { priceOf, type Price } from './match-cost';
import { issue } from './match-orders';
import { supply } from './match-power';
import {
  armyOf, attackMove, buildingsOf, buildNear, countWithPlanned, countWithQueued, growing, mainOf, putIdleToWork,
  staging, strengthOf, threat, unitsOf,
} from './brain-kit';
import { crewPumps } from './brain-fuel';
import { dronesWanted, evolve, nestKind, reserve, taps, type TierParams } from './hive-tiers';

// The hive's brain (docs 125, 136): mines and taps fuel, grows nests, evolves twice, trains its fighters by tier,
// defends its buildings and attacks the commander in waves. It plays by the rules (issue() pays and checks like for a player). One table per difficulty;
// wave 2 has Normal only (the others are wave 5's).

export interface HiveParams extends TierParams {
  drones: number;
  firstNestDrones: number;
  secondNestAt: number;
  firstWave: number;
  waveEvery: number;
  minWave: number;
  /** Each wave waits for this many more units than the last. */
  waveGrow: number;
  /** ± seconds of chance on each wave's time. */
  jitter: number;
  /** It attacks only with at least this share of the commander's army strength. */
  dare: number;
  defend: number;
}

export const HIVE_NORMAL: HiveParams = {
  drones: 16, firstNestDrones: 8, secondNestAt: 360, firstWave: 300, waveEvery: 150, minWave: 10, waveGrow: 3,
  jitter: 20, dare: 0.9, defend: 14, tapsAt: [0, 300], evolveAt: [300, 660], glidersPer: 4, brutesPer: 8, bombardsPer: 5,
};

const THINK_EVERY = 20;
const SIDE = 1;

function economy(m: Match, p: HiveParams): void {
  crewPumps(m, SIDE);
  putIdleToWork(m, SIDE);
  const hive = mainOf(m, SIDE);
  const drones = countWithQueued(m, SIDE, 'drone');
  if (hive?.done && drones < dronesWanted(m, p.drones) && hive.queue.length < 2) {
    issue(m, SIDE, { type: 'train', id: hive.id, kind: 'drone' });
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
  if (want) buildNear(m, SIDE, 'nest', staging(m, SIDE, 5));
}

/** Warriors for each spitter: more spitters when the commander leans on tanks. */
function warriorsPerSpitter(m: Match): number {
  const tanks = unitsOf(m, 0, 'tank').length;
  const riflemen = unitsOf(m, 0, 'rifleman').length;
  return tanks * 3 >= riflemen && tanks > 0 ? 1 : 2;
}

/** Whether the hive can pay a price and still keep `keep` back. */
const spare = (m: Match, price: Price, keep: Price): boolean =>
  m.minerals[SIDE] >= price.cost + keep.cost && m.fuel[SIDE] >= price.fuel + keep.fuel;

function troops(m: Match, p: HiveParams): void {
  const short = countWithQueued(m, SIDE, 'drone') < dronesWanted(m, p.drones);
  const ratio = warriorsPerSpitter(m);
  const saved = reserve(m, p);
  const keep = { cost: saved.cost + (short ? 50 : 0), fuel: saved.fuel };
  const front = staging(m, SIDE, 7);
  for (const nest of buildingsOf(m, SIDE, 'nest')) {
    if (!nest.done) continue;
    if (!nest.rally) issue(m, SIDE, { type: 'rally', id: nest.id, x: front.x, y: front.y, patch: 0 });
    if (nest.queue.length >= 2) continue;
    const want = nestKind(m, p, ratio);
    const kind: UnitKind = spare(m, { ...priceOf(want), cost: 0 }, { cost: 0, fuel: keep.fuel }) ? want : 'warrior';
    if (spare(m, priceOf(kind), keep)) issue(m, SIDE, { type: 'train', id: nest.id, kind });
  }
}

interface WaveState {
  next: number;
  sent: number;
  /** home: growing; muster: gathering half-way; attack: on its way to the commander. */
  phase: 'home' | 'muster' | 'attack';
  since: number;
  size: number;
}

const MUSTER = 24; // cells from the hive toward the commander
const MUSTER_WAIT = 25; // seconds at most
const BREAK = 0.3; // a wave down to this share of its size falls back

function startWave(m: Match, p: HiveParams, s: WaveState, army: Unit[]): void {
  const outmatched = strengthOf(army) < strengthOf(armyOf(m, other(SIDE))) * p.dare;
  if (army.length < p.minWave + s.sent * p.waveGrow || outmatched) {
    s.next = m.time + 20;
    return;
  }
  const at = staging(m, SIDE, MUSTER);
  attackMove(m, SIDE, army, at.x, at.y);
  Object.assign(s, { phase: 'muster', since: m.time, size: army.length });
}

function pushWave(m: Match, p: HiveParams, s: WaveState, army: Unit[]): void {
  const target = mainOf(m, other(SIDE));
  const at = staging(m, SIDE, MUSTER);
  const there = army.filter((u) => Math.hypot(u.x - at.x, u.y - at.y) < 5).length;
  if (target && (there >= army.length * 0.8 || m.time - s.since > MUSTER_WAIT)) {
    attackMove(m, SIDE, army, target.x, target.y);
    Object.assign(s, { phase: 'attack', sent: s.sent + 1 });
    s.next = m.time + p.waveEvery + m.rng.range(-p.jitter, p.jitter);
  }
}

function war(m: Match, p: HiveParams, s: WaveState): void {
  const army = armyOf(m, SIDE);
  const danger = threat(m, SIDE, p.defend);
  if (danger && s.phase !== 'attack') return attackMove(m, SIDE, army, danger.x, danger.y);
  if (s.phase === 'attack' && army.length <= s.size * BREAK) {
    const home = staging(m, SIDE, 7);
    s.phase = 'home';
    return attackMove(m, SIDE, army, home.x, home.y);
  }
  if (s.phase === 'muster') return pushWave(m, p, s, army);
  if (s.phase === 'attack') {
    const target = mainOf(m, other(SIDE));
    const idle = army.filter((u) => u.order.type === 'idle');
    if (target && idle.length > 0) attackMove(m, SIDE, idle, target.x, target.y);
    if (m.time >= s.next) s.phase = 'home';
    return;
  }
  if (m.time >= s.next) startWave(m, p, s, army);
}

/** The hive's brain for one match. */
export function hiveBrain(p: HiveParams = HIVE_NORMAL): Brain {
  const waves: WaveState = { next: p.firstWave, sent: 0, phase: 'home', since: 0, size: 0 };
  return (m) => {
    if (m.tick % THINK_EVERY !== 7 || m.result) return;
    economy(m, p);
    nests(m, p);
    troops(m, p);
    war(m, p, waves);
  };
}
