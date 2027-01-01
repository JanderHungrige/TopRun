import { describe, expect, it } from 'vitest';
import { RULES_VERSION } from '../../src/data/rts/rules-version';
import { MISSION_IDS } from '../../src/data/rts/missions';
import {
  briefingActions, CAMPAIGN_WORLDS, firstSelected, NODE_R, NODES, nodeState, replacesPlay, wayBack, worldExtras, worldMissions, worldOfMission, worldOpen, worldSelected,
} from '../../src/game/command-map';
import { freshCommand, type CommandSave, type MissionPlay } from '../../src/game/command-save';

// The COMMAND campaign map (doc 177): node states, the first selection, the briefing's buttons, the nodes' places.

const play = (mission: MissionPlay['mission']): MissionPlay => ({ rules: RULES_VERSION, mission, seed: 3, difficulty: 'normal', doctrine: null, log: [], tick: 400, check: 1 });
const save = (stars: CommandSave['stars'], p: MissionPlay | null = null): CommandSave => ({ ...freshCommand(), stars, play: p });

describe('the COMMAND map (doc 177)', () => {
  it('a fresh pilot sees mission 1 open and the rest locked', () => {
    expect(MISSION_IDS.map((id) => nodeState(freshCommand(), id))).toEqual(['open', ...Array<string>(MISSION_IDS.length - 1).fill('locked')]);
  });

  it('stars mark a mission done and open the next; a play marks its mission', () => {
    const c = save({ c1m1: 2, c1m2: 1 }, play('c1m3'));
    expect(worldMissions(1).map((id) => nodeState(c, id))).toEqual(['done', 'done', 'playing', 'locked', 'locked', 'locked']);
  });

  it('selects the route\'s open mission, else the one left half-way, else the next', () => {
    expect(firstSelected(freshCommand(), null)).toBe('c1m1');
    expect(firstSelected(freshCommand(), 'c1m4')).toBe('c1m1');
    expect(firstSelected(save({ c1m1: 3 }), null)).toBe('c1m2');
    expect(firstSelected(save({ c1m1: 3, c1m2: 1 }, play('c1m1')), null)).toBe('c1m1');
    expect(firstSelected(save({ c1m1: 3, c1m2: 1 }, play('c1m1')), 'c1m3')).toBe('c1m3');
  });

  it('offers LAUNCH, or CONTINUE and NEW START, and nothing on a locked mission', () => {
    const c = save({ c1m1: 1 }, play('c1m2'));
    expect(briefingActions(c, 'c1m1')).toEqual(['launch']);
    expect(briefingActions(c, 'c1m2')).toEqual(['continue', 'restart']);
    expect(briefingActions(c, 'c1m3')).toEqual([]);
    expect(replacesPlay(c, 'c1m1')).toBe(true);
    expect(replacesPlay(c, 'c1m2')).toBe(false);
    expect(replacesPlay(freshCommand(), 'c1m1')).toBe(false);
  });

  it('puts every node on the map, left of the briefing, none overlapping within its world', () => {
    for (const world of CAMPAIGN_WORLDS) nodesOf([...worldMissions(world), ...worldExtras(world)]);
  });

  it('leads back from a free battle to the map\'s own world, whatever mission lies half-played in another (doc 264)', () => {
    const desert = { c1m1: 1, c1m2: 1, c1m3: 1, c1m4: 1, c1m5: 1, c1m6: 1 } as const;
    const c = save({ ...desert, c2m1: 1 }, play('c1m3'));
    expect(wayBack(c, 'canopy')).toEqual({ to: 'command', world: 2 });
    expect(worldOfMission(worldSelected(c, 2)!)).toBe(2);
    expect(wayBack(c, 'dunes')).toEqual({ to: 'command', world: 1 });
    expect(wayBack(c, 'horizon')).toEqual({ to: 'command' });
    expect(wayBack(freshCommand(), 'canopy')).toEqual({ to: 'command' });
  });

  it('opens a world\'s tab with its first mission and shows its mission on a tap (doc 226)', () => {
    const desert = save({ c1m1: 3, c1m2: 3, c1m3: 2, c1m4: 1, c1m5: 1, c1m6: 1 });
    expect(CAMPAIGN_WORLDS).toEqual([1, 2, 3, 4]);
    expect([worldOpen(freshCommand(), 1), worldOpen(freshCommand(), 2), worldOpen(desert, 2)]).toEqual([true, false, true]);
    expect(worldOpen(desert, 3)).toBe(false);
    expect(worldSelected(freshCommand(), 2)).toBeNull();
    expect(worldSelected(desert, 2)).toBe('c2m1');
    expect(worldSelected(desert, 1)).toBe('c1m6');
    expect(worldSelected({ ...desert, stars: { ...desert.stars, c2m1: 1 }, play: play('c2m2') }, 2)).toBe('c2m2');
    expect(worldMissions(2)).toEqual(['c2m1', 'c2m2', 'c2m3', 'c2m4', 'c2m5', 'c2m6']);
  });
});

/** Every node of a world on the map, left of the briefing, none overlapping. */
function nodesOf(ids: readonly MissionPlay['mission'][]): void {
  const all = ids.map((id) => NODES[id]);
  for (const p of all) {
    expect(p.x - NODE_R).toBeGreaterThan(20);
    expect(p.x + NODE_R).toBeLessThan(830);
    expect(p.y - NODE_R).toBeGreaterThan(130);
    expect(p.y + NODE_R + 30).toBeLessThan(700);
  }
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    expect(Math.hypot(all[i]!.x - all[j]!.x, all[i]!.y - all[j]!.y)).toBeGreaterThan(NODE_R * 3);
  }
}
