import { mainKind } from '../../data/rts/families';
import { BUILDINGS } from '../../data/rts/match-kinds';
import type { Mission } from '../../data/rts/mission-types';
import type { LineKey } from '../../i18n/lines-en';
import type { Match } from './match';
import type { Run } from './objectives';
import { hasGreen, inGreen } from './thickets';

// The radio in a mission (docs 176, 226): which line is due now — the go line, an objective done, the enemy at the base,
// the HQ hard hit, a hold's half time and last minute, a ringleader seen, the enemy coming out of the jungle's green,
// the end. Each cue is said once (the run keeps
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
/** Checks that look over the map run every this many ticks. */
const LOOK_EVERY = 10;

const holdOf = (mission: Mission): number | null => {
  const g = mission.goals.find((x) => x.type === 'hold');
  return g?.type === 'hold' ? g.seconds : null;
};

const near = (ax: number, ay: number, bx: number, by: number, r: number): boolean => (ax - bx) ** 2 + (ay - by) ** 2 <= r * r;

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
  if (m.tick % LOOK_EVERY === 0) out.push(...lookCues(m));
  out.push(...holdCues(m, mission));
  return out;
}

/** The cues due now and not said yet; they are marked said. */
export function dueCues(m: Match, mission: Mission, run: Run): Cue[] {
  const due = candidates(m, mission, run).filter((c) => !run.said.includes(c.id));
  for (const c of due) run.said.push(c.id);
  return due;
}
