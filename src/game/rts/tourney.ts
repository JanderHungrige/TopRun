import type { Difficulty } from '../../data/rts/difficulty';
import type { Family } from '../../data/rts/families';
import { UNITS, type UnitKind } from '../../data/rts/match-kinds';
import type { MapId } from '../../data/rts/match-map';
import { MAPS } from '../../data/rts/maps';
import { BOT_STEADY, commanderBot, type BotParams } from './bot-commander';
import { enemyBrain } from './enemy-brain';
import { makeMatch } from './match';
import { closeStats, MARKS, newStats, recordTick, type MatchStats } from './match-stats';
import { tickMatch } from './match-step';

// The full test's tournament (doc 215): the steady commander bot against each family on each map and difficulty, to
// the end or the limit, with the match statistics; and the summary the report reads — win share, the spread of match
// lengths, when the sides first meet and first hit the commander's base, the longest lull, the kinds each side used
// and never used, and stuck units. Deterministic: the same entry plays the same match.

export const LIMIT = 40 * 60;

export interface Entry {
  map: MapId;
  family: Family;
  level: Difficulty;
  seed: number;
}

export interface Played extends Entry {
  result: 'won' | 'lost' | null;
  minutes: number;
  stats: MatchStats;
}

/** One match of the tournament. */
export function playEntry(e: Entry, bot: BotParams = BOT_STEADY, limit = LIMIT): Played {
  const m = makeMatch(MAPS[e.map], e.seed, { family: e.family });
  const brains = [commanderBot(bot), enemyBrain(e.family, () => e.level)];
  const stats = newStats();
  while (!m.result && m.time < limit) {
    tickMatch(m, brains);
    recordTick(stats, m);
  }
  closeStats(stats, m);
  return { ...e, result: m.result, minutes: m.time / 60, stats };
}

export interface Summary {
  n: number;
  /** Share the commander won, lost, and the share still running at the limit. */
  won: number;
  lost: number;
  open: number;
  /** Match length (minutes): lowest, median, highest. */
  length: [number, number, number];
  /** Medians in minutes: the first shot, the first hit on the commander, the longest lull. */
  firstShot: number;
  firstHit: number;
  lull: number;
  /** Each side's kinds by how many were made in all, and its fighting kinds never made. */
  made: [Partial<Record<UnitKind, number>>, Partial<Record<UnitKind, number>>];
  unused: [UnitKind[], UnitKind[]];
  stuck: Partial<Record<UnitKind, number>>;
  /** The enemy's value lost over the commander's (above 1: the commander traded better). */
  exchange: number;
  /** At minutes 3, 6, 10 and 15 the median of the commander's army value over the enemy's (above 1: it is ahead). */
  windows: number[];
}

const median = (xs: number[]): number => {
  if (xs.length === 0) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor((s.length - 1) / 2)]!;
};

function sum(into: Partial<Record<UnitKind, number>>, from: Partial<Record<UnitKind, number>>): void {
  for (const [k, v] of Object.entries(from) as [UnitKind, number][]) into[k] = (into[k] ?? 0) + v;
}

/** The fighting kinds of a side (and, for side 1, a family) that none of the matches made. */
function unusedOf(made: Partial<Record<UnitKind, number>>, kinds: readonly UnitKind[]): UnitKind[] {
  return kinds.filter((k) => !UNITS[k].worker && !made[k]);
}

/** The median ratio of the two armies at each mark, over the matches still running then. */
function windowsOf(ps: readonly Played[]): number[] {
  return MARKS.map((_, i) => median(ps.flatMap((p) => {
    const [a, b] = [p.stats.sides[0].armyAt[i], p.stats.sides[1].armyAt[i]];
    return a === null || b === null ? [] : [a / Math.max(1, b)];
  })));
}

/** The summary of a set of played matches; `kinds` are the two sides' rosters (for the never-made lists). */
export function summarize(ps: readonly Played[], kinds: [readonly UnitKind[], readonly UnitKind[]]): Summary {
  const share = (r: Played['result']): number => ps.filter((p) => p.result === r).length / Math.max(1, ps.length);
  const made: Summary['made'] = [{}, {}];
  const stuck: Summary['stuck'] = {};
  let [lostOurs, lostTheirs] = [0, 0];
  for (const p of ps) {
    sum(made[0], p.stats.sides[0].made);
    sum(made[1], p.stats.sides[1].made);
    sum(stuck, p.stats.stuck);
    lostOurs += p.stats.sides[0].valueLost;
    lostTheirs += p.stats.sides[1].valueLost;
  }
  const mins = ps.map((p) => p.minutes);
  const min = (xs: (number | null)[]): number => median(xs.filter((x): x is number => x !== null).map((x) => x / 60));
  return {
    n: ps.length, won: share('won'), lost: share('lost'), open: share(null),
    length: [Math.min(...mins), median(mins), Math.max(...mins)],
    firstShot: min(ps.map((p) => p.stats.firstShot)), firstHit: min(ps.map((p) => p.stats.sides[0].firstHit)),
    lull: min(ps.map((p) => p.stats.longestLull)),
    made, unused: [unusedOf(made[0], kinds[0]), unusedOf(made[1], kinds[1])], stuck,
    exchange: lostTheirs / Math.max(1, lostOurs), windows: windowsOf(ps),
  };
}
