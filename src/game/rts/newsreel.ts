import type { MedalId } from '../../data/medals';
import type { WorldNo } from '../../data/rts/mission-types';
import { REEL_IDS, REELS, type ReelId } from '../../data/rts/reels';
import type { CeremonySet } from '../ceremony-stage';
import { commandWorldWon, type CommandSave } from '../command-save';
import type { Route } from '../state';
import { INTRO, introBeat, introNext, type IntroBeat } from '../intro';

// The Frontier Reel's timing and bookkeeping (doc 221): a signal test counting down, then doc 97's four shots and the
// card; a reel is due until seen and can be played again from Camp Promise's billboard. Pure.

/** The signal test's length before the first shot (seconds). */
export const LEADER = 2;
export const REEL_LENGTH = LEADER + INTRO.length;

export interface ReelBeat extends IntroBeat {
  /** The signal test's count (3, 2, 1) while it runs, else 0. */
  count: number;
}

/** Where the reel is at `t`: during the leader shot 0 waits under black; then the intro's beats. */
export function reelBeat(t: number): ReelBeat {
  if (t < LEADER) {
    const b = introBeat(0);
    return { ...b, black: 0, line: false, count: 3 - Math.min(2, Math.floor((t / LEADER) * 3)) };
  }
  return { ...introBeat(t - LEADER), count: 0 };
}

/** ENTER / tap: out of the leader to the first shot, then as the intro (next shot, the card, the end). */
export const reelNext = (t: number): number => (t < LEADER ? LEADER : LEADER + introNext(t - LEADER));

export const reelSeen = (c: CommandSave, reel: ReelId): boolean => c.reels.includes(reel);

/** The command save with the reel seen (the same save if it was). */
export const markReelSeen = (c: CommandSave, reel: ReelId): CommandSave =>
  c.reels.includes(reel) ? c : { ...c, reels: REEL_IDS.filter((r) => r === reel || c.reels.includes(r)) };

/** Every desert mission has a star: the desert world is won. */
export const desertWon = (c: CommandSave): boolean => commandWorldWon(c, 1);

/** A world's special edition (docs 221, 227), the ribbon its ceremony pins and the stage it is held on. */
interface WorldReel { world: WorldNo; reel: ReelId; medal: MedalId; stage: CeremonySet }
const WORLD_REELS: readonly WorldReel[] = [
  { world: 1, reel: 'desert', medal: 'frontier1', stage: 'field' },
  { world: 2, reel: 'jungle', medal: 'frontier2', stage: 'patience' },
  { world: 3, reel: 'steppe', medal: 'frontier3', stage: 'confidence' },
  { world: 4, reel: 'winter', medal: 'frontier4', stage: 'comfort' },
];

/** The reel a finished mission brings: the special edition of the world this result first won, if not seen. */
export const reelAfterMission = (before: CommandSave, after: CommandSave): ReelId | null =>
  WORLD_REELS.find((w) => !commandWorldWon(before, w.world) && commandWorldWon(after, w.world) && !reelSeen(after, w.reel))?.reel ?? null;

/** Where the window sits on a reel's shot, `u` of the way through its pan (eased). */
export function reelCamera(reel: ReelId, shot: number, u: number): { x: number; y: number } {
  const p = REELS[reel].pans[Math.max(0, Math.min(3, shot))] ?? REELS[reel].pans[0];
  const k = Math.max(0, Math.min(1, u));
  const e = k * k * (3 - 2 * k);
  return { x: p[0] + (p[2] - p[0]) * e, y: p[1] + (p[3] - p[1]) * e };
}

/** The reels for the billboard's shelf: the ones seen, in order. */
export const shelfReels = (c: CommandSave): ReelId[] => REEL_IDS.filter((r) => c.admin === true || reelSeen(c, r));

/** Where the debrief's MAP / NEXT leads: straight on, or — after the win that took a world — its special edition, the
 *  ribbon ceremony on its camp's parade ground and on to the next world's base (docs 221, 222, 227, 253). */
export function afterDebrief(reel: ReelId | null, then: Route): Route {
  const w = WORLD_REELS.find((x) => x.reel === reel);
  return w ? { to: 'newsreel', reel: w.reel, then: { to: 'ceremony', medals: [w.medal], stage: w.stage, then: { to: 'commandBase', world: Math.min(w.world + 1, WORLD_REELS.length) as WorldNo } } } : then;
}

/** Each world's welcome (docs 221, 259, 265); a world's pictures never mix with another's. */
const WELCOME: Readonly<Record<WorldNo, ReelId>> = { 1: 'welcome', 2: 'jwelcome', 3: 'steppew', 4: 'winterw' };

/** The way into a field world: its welcome reel until it has been seen. */
export const reelDue = (c: CommandSave, world: WorldNo): ReelId | null => (reelSeen(c, WELCOME[world]) ? null : WELCOME[world]);
