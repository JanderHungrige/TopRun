import { DIFFICULTIES, type Difficulty } from '../../data/rts/difficulty';
import { UNITS, type BuildingKind, type UnitKind } from '../../data/rts/match-kinds';
import type { LossKind, Mission, ObjectiveRule } from '../../data/rts/mission-types';
import { enemyMains } from './allies';
import type { Match, MatchEvent } from './match';
import { coreStands } from './outpost';

// A mission's objectives at work (docs 173, 226): what the events add up to, which goals are met, when the mission is won and
// how many stars it earns. Pure; the scene, the replay and the bot tests all run it after every tick.

/** What a mission has added up so far. */
export interface Run {
  /** Side 0's units trained, by kind. */
  trained: Partial<Record<UnitKind, number>>;
  /** Side 1's units and buildings fallen, by kind. */
  fallen: Partial<Record<UnitKind | BuildingKind, number>>;
  lost: Record<LossKind, number>;
  /** The goals met (a goal once met stays met). */
  met: boolean[];
  /** The hardest difficulty picked during the mission (it sets the par). */
  hardest: Difficulty;
  /** The radio cues said (doc 176). */
  said: string[];
  /** Cells of green the commander's fires have burnt (doc 226). */
  burnt: number;
}

export const newRun = (mission: Mission, difficulty: Difficulty): Run => ({
  trained: {}, fallen: {}, lost: { squads: 0, buildings: 0, vehicles: 0 }, met: mission.goals.map(() => false),
  hardest: difficulty, said: [], burnt: 0,
});

/** A difficulty picked during the mission: the par follows the hardest. */
export function noteDifficulty(run: Run, d: Difficulty): void {
  if (DIFFICULTIES.indexOf(d) > DIFFICULTIES.indexOf(run.hardest)) run.hardest = d;
}

const PAR_FACTOR: Readonly<Record<Difficulty, number>> = { easy: 1, normal: 1, hard: 1.25, brutal: 1.5 };

/** The par in whole minutes' seconds on a difficulty. */
export const parSeconds = (mission: Mission, d: Difficulty): number => Math.round((mission.par * PAR_FACTOR[d]) / 60) * 60;

/** Defence pieces that do not count as a lost building. */
const CHEAP: ReadonlySet<BuildingKind> = new Set<BuildingKind>(['fence', 'wall', 'gate', 'sandbags', 'trench', 'net', 'brazier']);

function lossOf(e: Extract<MatchEvent, { type: 'death' }>): LossKind | null {
  if (e.held || e.burnt) return null; // the outpost's, before it was ours (doc 262); what we burnt ourselves (doc 267)
  if (e.building) return CHEAP.has(e.kind as BuildingKind) ? null : 'buildings';
  const u = UNITS[e.kind as UnitKind];
  if (e.kind === 'crawler') return null;
  return u.vehicle || u.air ? 'vehicles' : 'squads';
}

function count(run: Run, m: Match): void {
  for (const e of m.events) {
    if (e.type === 'trained' && e.side === 0) run.trained[e.kind] = (run.trained[e.kind] ?? 0) + 1;
    if (e.type === 'burnt' && e.side === 0) run.burnt += 1;
    if (e.type !== 'death') continue;
    if (e.side === 1) run.fallen[e.kind] = (run.fallen[e.kind] ?? 0) + 1;
    const loss = e.side === 0 ? lossOf(e) : null;
    if (loss) run.lost[loss] += 1;
  }
}

const finished = (m: Match, kind: BuildingKind): number =>
  m.buildings.filter((b) => b.side === 0 && b.kind === kind && b.done && b.hp > 0).length;
/** Nothing left to hold out against: the hold is over (doc 271). */
const nobodyLeft = (m: Match): boolean => mainGone(m) && !m.units.some((u) => u.side === 1 && u.hp > 0 && !u.wild);
const mainGone = (m: Match): boolean => enemyMains(m).length === 0;

/** A goal to keep something from the first minute to the last: an outpost's command post (doc 262), the stove's fire (doc 271). */
const isVigil = (o: ObjectiveRule): boolean => o.type === 'keep' || o.type === 'stove';
/** Every goal but the ones to keep is met: only then is what had to be kept kept. */
const othersMet = (mission: Mission, run: Run): boolean => mission.goals.every((g, i) => isVigil(g) || run.met[i] === true);

/** Seconds no heat plant of ours may burn before the camp is lost (doc 271). */
export const STOVE_OUT = 40;
const stoveHolds = (m: Match): boolean => (m.cold?.out ?? 0) < STOVE_OUT;
const LIGHT_KINDS: readonly BuildingKind[] = ['spire', 'beacon'];
const lightsOut = (run: Run): number => LIGHT_KINDS.reduce((n, k) => n + (run.fallen[k] ?? 0), 0);

/** A limit: met while no more than `of` of it has happened. */
export const isLimit = (o: ObjectiveRule): boolean => o.type === 'noLoss' || o.type === 'within' || o.type === 'letSleep' || o.type === 'burnt';

/** How far an objective has come: `n` of `of` (a limit counts what it allows at most). */
export function progressOf(o: ObjectiveRule, m: Match, run: Run, mission: Mission): { n: number; of: number } {
  switch (o.type) {
    case 'build':
      return { n: Math.min(o.count, finished(m, o.kind)), of: o.count };
    case 'train':
      return { n: Math.min(o.count, run.trained[o.kind] ?? 0), of: o.count };
    case 'destroy':
      return o.kind === 'main' ? { n: mainGone(m) ? 1 : 0, of: 1 } : { n: Math.min(o.count, run.fallen[o.kind] ?? 0), of: o.count };
    case 'kill':
      return { n: Math.min(o.count, run.fallen[o.kind] ?? 0), of: o.count };
    case 'hold':
      return { n: nobodyLeft(m) ? o.seconds : Math.min(o.seconds, Math.floor(m.time)), of: o.seconds };
    case 'burn':
      return { n: Math.min(o.count, run.burnt), of: o.count };
    case 'reach':
      return { n: m.outpost?.relieved ? 1 : 0, of: 1 };
    case 'keep':
      return { n: coreStands(m) && othersMet(mission, run) ? 1 : 0, of: 1 };
    case 'stove':
      return { n: stoveHolds(m) && othersMet(mission, run) ? 1 : 0, of: 1 };
    case 'lights':
      return { n: Math.min(o.count, lightsOut(run)), of: o.count };
    case 'letSleep':
      return { n: m.cold?.woken ?? 0, of: o.most };
    case 'burnt':
      return { n: m.cold?.burnt ?? 0, of: o.most };
    case 'noLoss':
      return { n: run.lost[o.what], of: o.most ?? 0 };
    case 'within':
      return { n: Math.floor(m.time), of: parSeconds(mission, run.hardest) };
    default:
      throw new Error(`unhandled: ${o satisfies never}`);
  }
}

/** Whether an objective is met now (a limit while it is kept: the time not up, nothing more lost than it allows). */
export function objectiveMet(o: ObjectiveRule, m: Match, run: Run, mission: Mission): boolean {
  const p = progressOf(o, m, run, mission);
  return isLimit(o) ? p.n <= p.of : p.n >= p.of;
}

/** After a tick: adds its events up, ticks goals off, and wins the mission once every goal is met. */
export function stepMission(m: Match, mission: Mission, run: Run): void {
  count(run, m);
  for (const vigil of [false, true]) { // what had to be kept is judged after the rest, in the same tick
    mission.goals.forEach((g, i) => {
      if (isVigil(g) === vigil && !run.met[i] && objectiveMet(g, m, run, mission)) run.met[i] = true;
    });
  }
  if (!m.result && mission.goals.some((g) => g.type === 'keep') && !coreStands(m)) m.result = 'lost';
  if (!m.result && mission.goals.some((g) => g.type === 'stove') && !stoveHolds(m)) m.result = 'lost';
  if (!m.result && run.met.every(Boolean)) m.result = 'won';
}

/** Stars for a finished mission: none for a loss, one for the win and one for each bonus met. */
export function missionStars(m: Match, mission: Mission, run: Run): number {
  if (m.result !== 'won') return 0;
  return 1 + mission.bonus.filter((b) => objectiveMet(b, m, run, mission)).length;
}
