import { worldOf } from '../data/rts/art';
import type { MapId } from '../data/rts/match-map';
import type { MissionId, WorldNo } from '../data/rts/mission-types';
import { campaignOf, MISSIONS, missionOf } from '../data/rts/missions';
import { missionOpen, nextMission, type CommandSave } from './command-save';
import { landOf } from './field-worlds';

// The COMMAND campaign map (docs 177, 226): where each world's missions sit, what each node shows, which one is selected
// first, which worlds' tabs are open and what a briefing offers. Pure.

export type NodeState = 'locked' | 'open' | 'done' | 'playing';
export type BriefingAction = 'launch' | 'continue' | 'restart';

/** The missions' places on their world's map (logical px): the desert's from the landing zone in the south-west to the
 * gate in the north-east, the jungle's from the south-east landing up the rivers to the heart in the north-east, the
 * steppe's from the west along the railway to the horizon in the east, the winter's from the southern woods over the lake to
 * the green valley in the north. */
export const NODES: Readonly<Record<MissionId, { x: number; y: number }>> = {
  c1m1: { x: 150, y: 580 },
  c1m2: { x: 318, y: 470 },
  c1m3: { x: 196, y: 318 },
  c1m4: { x: 414, y: 226 },
  c1m5: { x: 600, y: 420 },
  c1m6: { x: 712, y: 196 },
  c2m1: { x: 690, y: 600 },
  c2m2: { x: 520, y: 520 },
  c2m3: { x: 330, y: 566 },
  c2m4: { x: 196, y: 384 },
  c2m5: { x: 430, y: 330 },
  c2m6: { x: 628, y: 218 },
  c3m1: { x: 116, y: 470 },
  c3m2: { x: 250, y: 280 },
  c3m3: { x: 372, y: 486 },
  c3m4: { x: 486, y: 330 },
  c3m5: { x: 604, y: 548 },
  c3m6: { x: 726, y: 236 },
  c4m1: { x: 120, y: 590 },
  c4m2: { x: 330, y: 610 },
  c4m3: { x: 226, y: 436 },
  c4m4: { x: 454, y: 452 },
  c4m5: { x: 664, y: 520 },
  c4m6: { x: 590, y: 246 },
  c4x1: { x: 110, y: 290 },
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

/** The campaign's worlds that have missions, in order. */
export const CAMPAIGN_WORLDS: readonly WorldNo[] = [...new Set(MISSIONS.map((m) => m.world))];

/** A world's tab is open once its first mission is. */
export function worldOpen(c: CommandSave, world: number): boolean {
  const first = campaignOf(world)[0];
  return first !== undefined && missionOpen(c, first.id);
}

/** The mission to show when a world's tab is tapped: the one left half-way there, else its first open one without
 * stars, else its last open one. */
export function worldSelected(c: CommandSave, world: number): MissionId | null {
  const open = MISSIONS.filter((m) => m.world === world && missionOpen(c, m.id)).map((m) => m.id);
  const play = c.play?.mission;
  if (play && open.includes(play)) return play;
  const road = open.filter((id) => !missionOf(id).extra);
  return road.find((id) => !c.stars[id]) ?? road[road.length - 1] ?? null;
}

/** Where a free battle on a map leads back to: its world's map, or — while that world is still closed — wherever the pilot
 * would be anyway. */
export function wayBack(c: CommandSave, map: MapId): { to: 'command'; world?: WorldNo } {
  const world = CAMPAIGN_WORLDS.find((w) => landOf(w) === worldOf(map));
  return world !== undefined && worldOpen(c, world) ? { to: 'command', world } : { to: 'command' };
}

/** A world's missions in order; those nobody has to play (doc 271) apart. */
export const worldMissions = (world: number): MissionId[] => campaignOf(world).map((m) => m.id);
export const worldExtras = (world: number): MissionId[] => MISSIONS.filter((m) => m.world === world && m.extra).map((m) => m.id);

/** The world a mission belongs to. */
export const worldOfMission = (id: MissionId): WorldNo => missionOf(id).world;

/** A launch here replaces a play of another mission. */
export const replacesPlay = (c: CommandSave, id: MissionId): boolean => c.play !== null && c.play.mission !== id;
