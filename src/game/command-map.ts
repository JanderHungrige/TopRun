import type { MissionId } from '../data/rts/mission-types';
import { missionOpen, nextMission, type CommandSave } from './command-save';

// The COMMAND campaign map (doc 177): where world 1's missions sit, what each node shows, which one is selected first
// and what its briefing offers. Pure.

export type NodeState = 'locked' | 'open' | 'done' | 'playing';
export type BriefingAction = 'launch' | 'continue' | 'restart';

/** The missions' places on the map (logical px): from the landing zone in the south-west to the gate in the north-east. */
export const NODES: Readonly<Record<MissionId, { x: number; y: number }>> = {
  c1m1: { x: 150, y: 580 },
  c1m2: { x: 318, y: 470 },
  c1m3: { x: 196, y: 318 },
  c1m4: { x: 414, y: 226 },
  c1m5: { x: 600, y: 420 },
  c1m6: { x: 712, y: 196 },
};
export const NODE_R = 34;

/** Locked until the mission before has a star; done with stars; playing while left half-way. */
export function nodeState(c: CommandSave, id: MissionId): NodeState {
  if (c.play?.mission === id) return 'playing';
  if (!missionOpen(c, id)) return 'locked';
  return (c.stars[id] ?? 0) > 0 ? 'done' : 'open';
}

/** The route's mission when it is open, else the one left half-way, else the next to play. */
export function firstSelected(c: CommandSave, select: MissionId | null): MissionId {
  if (select && missionOpen(c, select)) return select;
  return c.play?.mission ?? nextMission(c);
}

/** LAUNCH, or CONTINUE and NEW START for a mission left half-way; nothing for a locked one. */
export function briefingActions(c: CommandSave, id: MissionId): BriefingAction[] {
  if (!missionOpen(c, id)) return [];
  return c.play?.mission === id ? ['continue', 'restart'] : ['launch'];
}

/** A launch here replaces a play of another mission. */
export const replacesPlay = (c: CommandSave, id: MissionId): boolean => c.play !== null && c.play.mission !== id;
