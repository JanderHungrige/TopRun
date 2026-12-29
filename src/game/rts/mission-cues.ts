import { mainKind } from '../../data/rts/families';
import { BUILDINGS } from '../../data/rts/match-kinds';
import type { Mission } from '../../data/rts/mission-types';
import type { LineKey } from '../../i18n/lines-en';
import { seesThing } from './fog';
import { bledDry } from './hive-expand';
import type { Match } from './match';
import type { Run } from './objectives';
import { hasGreen, inGreen } from './thickets';

// The radio in a mission (docs 176, 226): which line is due now — the go line, an objective done, the enemy at the base,
// the HQ hard hit, a hold's half time and last minute, a ringleader seen, the enemy coming out of the jungle's green,
// how the battle goes (doc 233), the end. Each cue is said once (the run keeps
// them in `said`). Pure; the scene speaks what it returns.

export interface Cue {
  id: string;
  speaker: 'major' | 'ortega';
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
  if (bledDry(m)) out.push({ id: 'dry', speaker: 'major', key: 'cmd.dry' });
  const mains = m.buildings.filter((b) => b.side === 1 && b.kind === mainKind(m, 1) && b.hp > 0 && seesThing(m, 0, b));
  if (mains.length > 1) out.push({ id: 'second', speaker: 'ortega', key: 'cmd.second' });
  if (holdOf(mission) === null && mains.some((b) => b.hp < BUILDINGS[b.kind].hp * MAIN_HIT)) out.push({ id: 'main', speaker: 'major', key: 'cmd.main' });
  return out;
}

/** Cues that look over the map: the enemy near the HQ, the HQ hard hit, a ringleader near the player's units. */
function lookCues(m: Match): Cue[] {
  const hq = m.buildings.find((b) => b.side === 0 && b.kind === mainKind(m, 0) && b.hp > 0);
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

/** A hold mission's half time and last minute. */
function holdCues(m: Match, mission: Mission): Cue[] {
  const hold = holdOf(mission);
  if (hold === null) return [];
  const out: Cue[] = [];
  if (m.time >= hold / 2 && m.time < hold - 60) out.push({ id: 'half', speaker: 'ortega', key: 'cmd.half', params: { min: Math.ceil((hold - m.time) / 60) } });
  if (m.time >= hold - 60 && m.time < hold) out.push({ id: 'last', speaker: 'ortega', key: 'cmd.last' });
  return out;
}

/** Every cue whose moment is now, said or not. */
function candidates(m: Match, mission: Mission, run: Run): Cue[] {
  if (m.result) return [{ id: m.result, speaker: 'major', key: m.result === 'won' ? 'cmd.won' : 'cmd.lost' }];
  const out: Cue[] = [];
  if (m.time >= GO_AT) out.push({ id: 'go', speaker: holdOf(mission) !== null ? 'ortega' : 'major', key: `cmd.go.${mission.id}` });
  const left = run.met.some((x) => !x);
  run.met.forEach((met, i) => {
    if (met && left) out.push({ id: `goal:${i}`, speaker: 'major', key: 'cmd.goal' });
  });
  if (m.tick % LOOK_EVERY === 0) out.push(...lookCues(m), ...battleCues(m, mission));
  out.push(...holdCues(m, mission));
  return out;
}

/** The cues due now and not said yet; they are marked said. */
export function dueCues(m: Match, mission: Mission, run: Run): Cue[] {
  const due = candidates(m, mission, run).filter((c) => !run.said.includes(c.id));
  for (const c of due) run.said.push(c.id);
  return due;
}
