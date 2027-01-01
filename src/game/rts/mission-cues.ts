import { familyOfKind, mainKind } from '../../data/rts/families';
import { BUILDINGS, UNITS } from '../../data/rts/match-kinds';
import type { Mission } from '../../data/rts/mission-types';
import type { LineKey } from '../../i18n/lines-en';
import { seesThing } from './fog';
import { enemyMains } from './allies';
import { bledDry } from './hive-expand';
import { plumesOf } from './horizon';
import type { Match } from './match';
import { afterwards, nightCues, postCues, winterCues } from './mission-cues-winter';
import type { Run } from './objectives';
import { heldCore } from './outpost';
import { hasGreen, inGreen } from './thickets';

// The radio in a mission (docs 176, 226): which line is due now — the go line, an objective done, the enemy at the base,
// the HQ hard hit, a hold's half time and last minute, a ringleader seen, the enemy coming out of the jungle's green,
// how the battle goes (doc 233), the end. Each cue is said once (the run keeps
// them in `said`). Pure; the scene speaks what it returns.

export interface Cue {
  id: string;
  speaker: 'major' | 'ortega' | 'halvorsen' | 'nyland';
  key: LineKey;
  params?: Record<string, number>;
}

const GO_AT = 1.5;
const CONTACT = 14;
const SIGHTED = 12;
/** An enemy in the green this close to the commander's units is called out (doc 226). */
const OUT_OF_GREEN = 8;
/** The share of its health below which the enemy's main counts as cracking. */
const MAIN_HIT = 0.6;
/** Checks that look over the map run every this many ticks. */
const LOOK_EVERY = 10;
/** When the outpost calls first (seconds), and the share of its command post's health below which it calls for help. */
const OUTPOST_AT = 14;
const OUTPOST_HIT = 0.6;

const holdOf = (mission: Mission): number | null => {
  const g = mission.goals.find((x) => x.type === 'hold');
  return g?.type === 'hold' ? g.seconds : null;
};

const near = (ax: number, ay: number, bx: number, by: number, r: number): boolean => (ax - bx) ** 2 + (ay - by) ** 2 <= r * r;

/** Cues from how the battle goes (doc 233): the first enemy down, a building lost, an elite squad, the enemy's second
 * base found, its main under fire. */
function battleCues(m: Match, mission: Mission): Cue[] {
  const out: Cue[] = [];
  if (m.report.value[1] > 0) out.push({ id: 'first', speaker: 'ortega', key: 'cmd.first' });
  if (m.report.razed[0] > 0) out.push({ id: 'razed', speaker: 'ortega', key: 'cmd.razed' });
  if ((m.report.best?.rank ?? 0) >= 3) out.push({ id: 'elite', speaker: 'major', key: 'cmd.elite' });
  if (m.patches.length > 0 && bledDry(m)) out.push({ id: 'dry', speaker: 'major', key: 'cmd.dry' });
  const mains = enemyMains(m).filter((b) => seesThing(m, 0, b));
  if (mains.length > 1 && m.camps.length === 0) out.push({ id: 'second', speaker: 'ortega', key: 'cmd.second' });
  if (holdOf(mission) === null && mains.some((b) => b.hp < BUILDINGS[b.kind].hp * MAIN_HIT)) out.push({ id: 'main', speaker: 'major', key: 'cmd.main' });
  return out;
}

/** Cues that look over the map: the enemy near the HQ, the HQ hard hit, a ringleader near the player's units. */
function lookCues(m: Match): Cue[] {
  const hq = m.buildings.find((b) => b.side === 0 && b.kind === mainKind(m, 0) && b.hp > 0 && !b.held);
  const out: Cue[] = [];
  if (hq && m.units.some((u) => u.side === 1 && u.hp > 0 && near(u.x, u.y, hq.x, hq.y, CONTACT))) {
    out.push({ id: 'contact', speaker: 'ortega', key: 'cmd.contact' });
  }
  if (hq && hq.hp < BUILDINGS[hq.kind].hp / 2) out.push({ id: 'hq', speaker: 'ortega', key: 'cmd.hq' });
  const mine = m.units.filter((u) => u.side === 0 && u.hp > 0);
  const leader = m.units.some((u) => u.side === 1 && u.kind === 'ringleader' && u.hp > 0 && mine.some((p) => near(u.x, u.y, p.x, p.y, SIGHTED)));
  if (leader) out.push({ id: 'ringleader', speaker: 'ortega', key: 'cmd.ringleader' });
  const lurking = hasGreen(m.ground) &&
    m.units.some((u) => u.side === 1 && u.hp > 0 && inGreen(m, u) && mine.some((p) => near(u.x, u.y, p.x, p.y, OUT_OF_GREEN)));
  if (lurking) out.push({ id: 'green', speaker: 'ortega', key: 'cmd.green' });
  return out;
}

/** The steppe's own (docs 260, 261): a strong wind, dust over the fog, both allies in one picture, one of them beaten. */
function steppeCues(m: Match): Cue[] {
  const out: Cue[] = [];
  if (m.wind?.force === 2) out.push({ id: 'wind', speaker: 'major', key: 'cmd.wind' });
  if (plumesOf(m).length > 0) out.push({ id: 'dust', speaker: 'ortega', key: 'cmd.dust' });
  if (m.camps.length === 0) return out;
  const met = new Set(m.units.filter((u) => u.side === 1 && u.hp > 0 && !UNITS[u.kind].worker && seesThing(m, 0, u)).map((u) => familyOfKind(u.kind)));
  if (met.size > 1) out.push({ id: 'both', speaker: 'ortega', key: 'cmd.both' });
  const left = new Set(enemyMains(m).map((b) => b.kind));
  if (left.size === 1) out.push({ id: 'oneDown', speaker: 'major', key: 'cmd.oneDown' });
  return out;
}

/** The cut-off outpost's captain (doc 262): at the start, when its command post is hit hard, and when we stand at the gate. */
function outpostCues(m: Match): Cue[] {
  if (!m.outpost) return [];
  const core = heldCore(m);
  const hit = core !== null && core.hp < BUILDINGS[core.kind].hp * OUTPOST_HIT;
  if (m.cold) return postCues(m, hit);
  const out: Cue[] = [];
  if (m.time >= OUTPOST_AT) out.push({ id: 'outStart', speaker: 'halvorsen', key: 'cmd.out.start' });
  if (hit) out.push({ id: 'outHit', speaker: 'halvorsen', key: 'cmd.out.hit' });
  if (m.outpost.relieved) out.push({ id: 'outIn', speaker: 'halvorsen', key: 'cmd.out.in' });
  const own = m.outpost.relieved ? m.byId.get(m.outpost.core) : undefined;
  if (own?.cat === 'building' && own.hp < BUILDINGS[own.kind].hp / 2) out.push({ id: 'outKeep', speaker: 'halvorsen', key: 'cmd.out.keep' });
  return out;
}

/** A hold mission's half time and last minute. */
function holdCues(m: Match, mission: Mission): Cue[] {
  const hold = holdOf(mission);
  if (hold === null) return [];
  if (m.cold) return nightCues(m, hold);
  const out: Cue[] = [];
  if (m.time >= hold / 2 && m.time < hold - 60) out.push({ id: 'half', speaker: 'ortega', key: 'cmd.half', params: { min: Math.ceil((hold - m.time) / 60) } });
  if (m.time >= hold - 60 && m.time < hold) out.push({ id: 'last', speaker: 'ortega', key: 'cmd.last' });
  return out;
}

/** Every cue whose moment is now, said or not. */
function candidates(m: Match, mission: Mission, run: Run): Cue[] {
  if (m.result === 'won') return [{ id: 'won', speaker: 'major', key: 'cmd.won' }, ...afterwards(mission)];
  if (m.result) return [{ id: m.result, speaker: 'major', key: 'cmd.lost' }];
  const out: Cue[] = [];
  if (m.time >= GO_AT) out.push({ id: 'go', speaker: holdOf(mission) !== null ? 'ortega' : 'major', key: `cmd.go.${mission.id}` });
  const left = run.met.some((x) => !x);
  run.met.forEach((met, i) => {
    if (met && left) out.push({ id: `goal:${i}`, speaker: 'major', key: 'cmd.goal' });
  });
  if (m.tick % LOOK_EVERY === 0) out.push(...lookCues(m), ...battleCues(m, mission), ...steppeCues(m), ...winterCues(m, run));
  out.push(...outpostCues(m));
  out.push(...holdCues(m, mission));
  return out;
}

/** The cues due now and not said yet; they are marked said. */
export function dueCues(m: Match, mission: Mission, run: Run): Cue[] {
  const due = candidates(m, mission, run).filter((c) => !run.said.includes(c.id));
  for (const c of due) run.said.push(c.id);
  return due;
}
