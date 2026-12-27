import { PUMP_CREW } from '../../data/rts/match-kinds';
import { other, type Brain, type Match } from './match';
import { issue } from './match-orders';
import { supply } from './match-power';
import { fortify, type FortState } from './bot-fortify';
import {
  armyOf, attackMove, buildingsOf, buildNear, countWithPlanned, countWithQueued, growing, mainOf, powerFor,
  putIdleToWork, staging, strengthOf, threat, unitsOf,
} from './brain-kit';
import { crewPumps, extractorsOf } from './brain-fuel';
import { nextUnit, pumps, researchReserve, tech, wantsGunship } from './bot-tech';
import { priceOf } from './match-cost';

// A scripted commander for headless playtests (docs 126, 131, 137): a steady, average player who mines, pumps fuel,
// builds supply, power and production, a few defences, climbs the tech tree, trains riflemen, rockets, tanks,
// artillery and gunships, defends, and attacks the hive once its army is big enough. The passive bot only mines and
// builds quarters; the turtle adds every defence but no army.

export interface BotParams {
  engineers: number;
  /** Army supply at which it attacks. */
  attackAt: number;
  defend: number;
  /** Trains no army and never attacks. */
  passive: boolean;
  /** Defences (doc 131): 0 none, 1 a steady player's few, 2 everything into them. */
  fortify: number;
  /** Researches and trains the new units (doc 137). */
  tech: boolean;
}

export const BOT_STEADY: BotParams = { engineers: 16, attackAt: 24, defend: 14, passive: false, fortify: 1, tech: true };
export const BOT_PASSIVE: BotParams = { ...BOT_STEADY, passive: true, fortify: 0, tech: false };
export const BOT_TURTLE: BotParams = { ...BOT_STEADY, passive: true, fortify: 2, tech: false };

const THINK_EVERY = 20;
const SIDE = 0;

function economy(m: Match, p: BotParams): void {
  crewPumps(m, SIDE);
  putIdleToWork(m, SIDE);
  const hq = mainOf(m, SIDE);
  const engineers = p.engineers + PUMP_CREW * extractorsOf(m, SIDE);
  if (hq?.done && countWithQueued(m, SIDE, 'engineer') < engineers && hq.queue.length < 2) {
    issue(m, SIDE, { type: 'train', id: hq.id, kind: 'engineer' });
  }
  const { used, cap } = supply(m, SIDE);
  if (cap - used <= 4 && cap < 100 && !growing(m, SIDE, 'quarters') && powerFor(m, SIDE, 'quarters')) {
    buildNear(m, SIDE, 'quarters', staging(m, SIDE, -1));
  }
}

function production(m: Match, p: BotParams): void {
  const barracks = countWithPlanned(m, SIDE, 'barracks');
  const engineers = unitsOf(m, SIDE, 'engineer').length;
  const put = (kind: 'barracks' | 'depot', ahead: number): void => {
    if (powerFor(m, SIDE, kind)) buildNear(m, SIDE, kind, staging(m, SIDE, ahead));
  };
  if (barracks === 0 && engineers >= 8) put('barracks', 4);
  const standing = buildingsOf(m, SIDE, 'barracks').some((b) => b.done);
  if (standing && countWithPlanned(m, SIDE, 'depot') === 0) put('depot', 3);
  if (barracks === 1 && m.minerals[SIDE] >= 400) put('barracks', 5);
  const front = staging(m, SIDE, 8);
  const keep = p.tech ? researchReserve(m) : 0;
  for (const b of buildingsOf(m, SIDE)) {
    if (!b.done || (b.kind !== 'barracks' && b.kind !== 'depot' && b.kind !== 'airfield')) continue;
    if (!b.rally) issue(m, SIDE, { type: 'rally', id: b.id, x: front.x, y: front.y, patch: 0 });
    if (b.kind === 'airfield' && !wantsGunship(m)) continue;
    const kind = nextUnit(m, b, p.tech);
    if (b.queue.length < 2 && m.minerals[SIDE] - priceOf(kind).cost >= keep) issue(m, SIDE, { type: 'train', id: b.id, kind });
  }
}

interface WarState {
  attacking: boolean;
  last: number;
  /** Its attack strength for this match: attackAt ± 6, by the match's chance. */
  at: number;
}

function war(m: Match, p: BotParams, s: WarState): void {
  const army = armyOf(m, SIDE);
  const danger = threat(m, SIDE, p.defend);
  if (danger) return attackMove(m, SIDE, army, danger.x, danger.y);
  const strength = strengthOf(army);
  if (s.at === 0) s.at = p.attackAt + m.rng.int(-6, 6);
  if (strength >= s.at) s.attacking = true;
  if (s.attacking && strength < s.at / 2) {
    s.attacking = false; // the attack broke: gather again in front of the base
    const front = staging(m, SIDE, 8);
    return attackMove(m, SIDE, army, front.x, front.y);
  }
  const target = mainOf(m, other(SIDE));
  if (!s.attacking || !target || m.time - s.last < 10) return;
  s.last = m.time;
  attackMove(m, SIDE, army.filter((u) => u.order.type !== 'move' || !u.order.attack || u.target === 0), target.x, target.y);
}

/** The scripted commander for one match. */
export function commanderBot(p: BotParams = BOT_STEADY): Brain {
  const state: WarState = { attacking: false, last: -99, at: 0 };
  const fort: FortState = { bags: false };
  return (m) => {
    if (m.tick % THINK_EVERY !== 13 || m.result) return;
    economy(m, p);
    fortify(m, p.fortify, fort);
    if (p.passive) return;
    if (p.tech) tech(m);
    else pumps(m);
    production(m, p);
    war(m, p, state);
  };
}
