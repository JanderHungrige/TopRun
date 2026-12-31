import type { Difficulty } from '../../data/rts/difficulty';
import type { DoctrineId } from '../../data/rts/doctrines';
import type { Mission } from '../../data/rts/mission-types';
import { missionOf } from '../../data/rts/missions';
import { RULES_VERSION } from '../../data/rts/rules-version';
import type { MissionPlay, PlayEntry } from '../command-save';
import type { Brain, Match } from './match';
import { issue, type Command } from './match-orders';
import { makeMissionMatch, missionBrains, tickMission } from './mission';
import { newRun, noteDifficulty, type Run } from './objectives';

// A mission's match rebuilt from its seed and command log (doc 175): the simulation is deterministic and the player
// changes it only through `issue()`, so the same entries at the same ticks give the same match — the enemy brain's
// closures included. Also the recorder that writes the log while the mission is played.

/** A mission being played or replayed: the match, its brains, the difficulty holder the brain reads, the run. */
export interface MissionLive {
  mission: Mission;
  m: Match;
  brains: Brain[];
  level: { d: Difficulty };
  run: Run;
}

export function startMission(mission: Mission, seed: number, d: Difficulty, doctrine: DoctrineId | null = null): MissionLive {
  const level = { d };
  return { mission, m: makeMissionMatch(mission, seed, doctrine), brains: missionBrains(mission, () => level.d), level, run: newRun(mission, d) };
}

/** What side 1 has, both camps' purses together (doc 261). */
function purses(m: Match): [number, number] {
  let [minerals, fuel] = [m.minerals[1], m.fuel[1]];
  m.camps.forEach((c, k) => {
    if (k !== m.camp) [minerals, fuel] = [minerals + c.minerals, fuel + c.fuel];
  });
  return [minerals, fuel];
}

/** A checksum of the match: the tick, the purses, every unit's kind, health and cell. */
export function matchCheck(m: Match): number {
  const [ore, oil] = purses(m);
  let h = m.tick * 31 + Math.round(m.minerals[0]) * 7 + Math.round(ore) * 11 + Math.round(m.fuel[0] + oil) * 13;
  for (const u of m.units) {
    const s = `${u.kind}:${Math.round(u.hp)}:${Math.floor(u.x)}:${Math.floor(u.y)}`;
    for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) + s.charCodeAt(i)) | 0;
  }
  return h;
}

/** Applies an entry: a difficulty change (the run notes it) or a player command. */
function apply(live: MissionLive, e: PlayEntry): void {
  if ('d' in e) {
    live.level.d = e.d;
    noteDifficulty(live.run, e.d);
  } else {
    issue(live.m, 0, e.c);
  }
}

export interface Replay {
  live: MissionLive;
  play: MissionPlay;
  next: number;
}

export const startReplay = (play: MissionPlay): Replay =>
  ({ live: startMission(missionOf(play.mission), play.seed, play.difficulty, play.doctrine), play, next: 0 });

/** Replays up to `ticks` more ticks; true once the match stands where the play was left. Throws on a broken log. */
export function advanceReplay(r: Replay, ticks: number): boolean {
  const { live, play } = r;
  for (let i = 0; i < ticks && live.m.tick < play.tick && !live.m.result; i++) {
    while (r.next < play.log.length && (play.log[r.next]?.t ?? Infinity) <= live.m.tick) {
      const e = play.log[r.next++];
      if (e) apply(live, e);
    }
    tickMission(live.m, live.brains, live.mission, live.run);
  }
  return live.m.tick >= play.tick || live.m.result !== null;
}

/** Entries given after the last tick of the play (an order on the last frame) are applied at once. */
export function finishReplay(r: Replay): void {
  while (r.next < r.play.log.length) {
    const e = r.play.log[r.next++];
    if (e) apply(r.live, e);
  }
}

const r2 = (v: number): number => Math.round(v * 100) / 100;

/** An order as it is logged and played: positions to 1/100 of a cell, so the log stays short (doc 176). */
export const tidy = (c: Command): Command => ('x' in c ? { ...c, x: r2(c.x), y: r2(c.y) } : c);

/** The recorder: a command or a difficulty change goes into the log at the match's tick. */
export function record(log: PlayEntry[], m: Match, entry: { c: Command } | { d: Difficulty }): void {
  log.push('c' in entry ? { t: m.tick, c: structuredClone(entry.c) } : { t: m.tick, d: entry.d });
}

/** The play to save for a mission now. */
export const playOf = (live: MissionLive, seed: number, start: Difficulty, log: PlayEntry[]): MissionPlay =>
  ({ rules: RULES_VERSION, mission: live.mission.id, seed, difficulty: start, doctrine: live.m.doctrine, log, tick: live.m.tick, check: matchCheck(live.m) });
