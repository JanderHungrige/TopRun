import type { WaveParams as HiveParams } from '../../data/rts/difficulty';
import { FAMILY } from '../../data/rts/families';
import { other, type Building, type Match, type Unit } from './match';
import { besieged } from './outpost';
import { brightest } from './heat';
import { attackMove, homeStaging, levelAt, mainOf, staging, strengthOf, threat, unengaged } from './brain-kit';
import { knownDefences } from './wave-intel';
import { bledDry } from './hive-expand';
import { siege } from './wave-siege';

// An enemy family's waves (docs 125, 141, 158): it grows at home, musters half-way, attacks the commander's HQ, falls back when the
// wave breaks, and defends its buildings. When it goes depends on the difficulty: by the clock, straight after an
// evolution, or (Hard, Brutal) as soon as it is big and strong enough against the commander's army as it knows it.
// The full test (doc 216): a wave is the units that set out with it — what is trained while it is out stays home and
// guards the base, the base is defended while a wave is out, a wave falls back at half its size, and it weighs the
// commander's defences it has seen as well as its army.

const SIDE = 1;
const MUSTER = 24; // cells from the hive toward the commander
/** On a small map no farther than this share of the way: a wave does not gather under the commander's guns (doc 271). */
const MUSTER_SHARE = 0.58;
const MUSTER_WAIT = 25; // seconds at most
export const BREAK = 0.5; // a wave down to this share of its size falls back (doc 216; 0.3 before)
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
  /** The units that set out with the wave (doc 216). */
  ids: Set<number>;
  /** When its siege of a held height began (0: not yet, −1: over or none, doc 216). */
  siegeFrom: number;
  /** Since when the next wave has been due but not strong enough (−1: not waiting, doc 216). */
  due: number;
}

export const newWaves = (p: HiveParams): WaveState => ({
  next: p.firstWave, sent: 0, phase: 'home', since: 0, size: 0, level: 0, ids: new Set(), siegeFrom: 0, due: -1,
});

/** What the wave goes for: the commander's HQ, or — while our outpost is still cut off (doc 262) — its command post, the
 * first time and every second time after; in the winter every third wave goes for the commander's outermost fire (doc 267). */
export function preyOf(m: Match, s: Pick<WaveState, 'phase' | 'sent'>): Building | null {
  const n = s.phase === 'attack' ? s.sent - 1 : s.sent;
  const fire = n % 3 === 2 ? brightest(m, mainOf(m, SIDE) ?? { x: 0, y: 0 }, true) : null;
  return (n % 2 === 0 ? besieged(m) : null) ?? (fire?.cat === 'building' ? fire : null) ?? mainOf(m, other(SIDE));
}

/** Where a wave for `prey` gathers. */
function musterAt(m: Match, prey: Building | null): { x: number; y: number } {
  const home = mainOf(m, SIDE);
  const way = home && prey ? Math.hypot(prey.x - home.x, prey.y - home.y) : Infinity;
  return staging(m, SIDE, Math.min(MUSTER, way * MUSTER_SHARE), prey);
}

/** Whether what the wave goes for stands above the muster point: a wave that has to climb a ramp against an army waits
 * until it is stronger. */
function uphill(m: Match, target: Building | null): boolean {
  return !!target && levelAt(m, target) > levelAt(m, musterAt(m, target));
}

/** A due wave goes when it is big and strong enough — or, against a base too well held for that, once it has waited
 * its difficulty's patience with at least its first wave's size: it waits to be stronger, not for ever (Brutal does,
 * doc 216). Bled dry it goes with whatever it has: the last storm (doc 229). */
function startWave(m: Match, p: HiveParams, s: WaveState, army: Unit[], known: number): void {
  const prey = preyOf(m, s);
  const against = (known + knownDefences(m)) * p.dare * (uphill(m, prey) ? UPHILL : 1);
  const ready = army.length >= p.minWave + s.sent * p.waveGrow && strengthOf(army) >= against;
  if (s.due < 0) s.due = m.time;
  const tired = p.patience !== null && m.time - s.due >= p.patience && army.length >= p.minWave;
  if (!ready && !tired && !(army.length > 0 && bledDry(m))) {
    s.next = m.time + RETRY;
    return;
  }
  const at = musterAt(m, prey);
  attackMove(m, SIDE, army, at.x, at.y);
  const ids = new Set(army.map((u) => u.id));
  Object.assign(s, { phase: 'muster', since: m.time, size: army.length, ids, siegeFrom: 0, due: -1 });
}

function pushWave(m: Match, p: HiveParams, s: WaveState, army: Unit[]): void {
  const target = preyOf(m, s);
  const at = musterAt(m, target);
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

/** A wave out (mustering or attacking): its own units go on, the rest guard home; it falls back at half its size. */
function out(m: Match, p: HiveParams, s: WaveState, army: Unit[], danger: Unit | null): void {
  const wave = army.filter((u) => s.ids.has(u.id));
  const guard = army.filter((u) => !s.ids.has(u.id));
  if (danger) attackMove(m, SIDE, unengaged(guard), danger.x, danger.y);
  if (wave.length <= s.size * BREAK) {
    const home = homeStaging(m, SIDE, 7);
    Object.assign(s, { phase: 'home', ids: new Set() });
    return attackMove(m, SIDE, wave, home.x, home.y);
  }
  if (s.phase === 'muster') return pushWave(m, p, s, wave);
  const target = preyOf(m, s);
  if (siege(m, wave, uphill(m, target), s.siegeFrom, (t) => (s.siegeFrom = t))) return;
  const idle = wave.filter((u) => u.order.type === 'idle');
  if (target && idle.length > 0) attackMove(m, SIDE, idle, target.x, target.y);
  if (m.time >= s.next) s.phase = 'home';
}

/** The hive's fighting for this think: `army` are its fighters not out scouting or raiding, `known` the commander's
 * army strength as it knows it. */
export function war(m: Match, p: HiveParams, s: WaveState, army: Unit[], known: number): void {
  evolved(m, p, s);
  const danger = threat(m, SIDE, p.defend, p.sees);
  if (s.phase !== 'home') return out(m, p, s, army, danger);
  if (danger) return attackMove(m, SIDE, unengaged(army), danger.x, danger.y);
  if (m.time >= s.next) startWave(m, p, s, army, known);
}
