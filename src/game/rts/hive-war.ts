import type { WaveParams as HiveParams } from '../../data/rts/difficulty';
import { FAMILY } from '../../data/rts/families';
import { other, type Match, type Unit } from './match';
import { attackMove, homeStaging, levelAt, mainOf, staging, strengthOf, threat, unengaged } from './brain-kit';

// An enemy family's waves (docs 125, 141, 158): it grows at home, musters half-way, attacks the commander's HQ, falls back when the
// wave breaks, and defends its buildings. When it goes depends on the difficulty: by the clock, straight after an
// evolution, or (Hard, Brutal) as soon as it is big and strong enough against the commander's army as it knows it.

const SIDE = 1;
const MUSTER = 24; // cells from the hive toward the commander
const MUSTER_WAIT = 25; // seconds at most
const BREAK = 0.3; // a wave down to this share of its size falls back
const RETRY = 20; // seconds before a wave that could not go is tried again
const EAGER_EVERY = 60;
const UPHILL = 1.5; // a wave against an army on a plateau wants this much more strength (doc 187)

export interface WaveState {
  next: number;
  sent: number;
  /** home: growing; muster: gathering half-way; attack: on its way to the commander. */
  phase: 'home' | 'muster' | 'attack';
  since: number;
  size: number;
  /** The evolution level it last planned for. */
  level: number;
}

export const newWaves = (p: HiveParams): WaveState => ({ next: p.firstWave, sent: 0, phase: 'home', since: 0, size: 0, level: 0 });

/** Whether the commander's HQ stands above the muster point: a wave that has to climb a ramp against an army waits
 * until it is stronger. */
function uphill(m: Match): boolean {
  const target = mainOf(m, other(SIDE));
  return !!target && levelAt(m, target) > levelAt(m, staging(m, SIDE, MUSTER));
}

function startWave(m: Match, p: HiveParams, s: WaveState, army: Unit[], known: number): void {
  const outmatched = strengthOf(army) < known * p.dare * (uphill(m) ? UPHILL : 1);
  if (army.length < p.minWave + s.sent * p.waveGrow || outmatched) {
    s.next = m.time + RETRY;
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
    s.next = m.time + (p.eager ? EAGER_EVERY : p.waveEvery + m.rng.range(-p.jitter, p.jitter));
  }
}

/** A new tier (evolution, renown) brings the next wave forward (Normal and up). */
function evolved(m: Match, p: HiveParams, s: WaveState): void {
  const level = m.levels[SIDE][FAMILY[m.family].tier];
  if (level <= s.level) return;
  s.level = level;
  if (p.afterEvolve && s.phase === 'home') s.next = Math.min(s.next, m.time);
}

/** The hive's fighting for this think: `army` are its fighters not out scouting or raiding, `known` the commander's
 * army strength as it knows it. */
export function war(m: Match, p: HiveParams, s: WaveState, army: Unit[], known: number): void {
  evolved(m, p, s);
  const danger = threat(m, SIDE, p.defend, p.sees);
  if (danger && s.phase !== 'attack') return attackMove(m, SIDE, unengaged(army), danger.x, danger.y);
  if (s.phase === 'attack' && army.length <= s.size * BREAK) {
    const home = homeStaging(m, SIDE, 7);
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
  if (m.time >= s.next) startWave(m, p, s, army, known);
}
