import { describe, expect, it } from 'vitest';
import { MISSION_IDS } from '../../src/data/rts/missions';
import { briefingActions, firstSelected, NODE_R, NODES, nodeState, replacesPlay } from '../../src/game/command-map';
import { freshCommand, type CommandSave, type MissionPlay } from '../../src/game/command-save';

// The COMMAND campaign map (doc 177): node states, the first selection, the briefing's buttons, the nodes' places.

const play = (mission: MissionPlay['mission']): MissionPlay => ({ mission, seed: 3, difficulty: 'normal', log: [], tick: 400, check: 1 });
const save = (stars: CommandSave['stars'], p: MissionPlay | null = null): CommandSave => ({ ...freshCommand(), stars, play: p });

describe('the COMMAND map (doc 177)', () => {
  it('a fresh pilot sees mission 1 open and the rest locked', () => {
    expect(MISSION_IDS.map((id) => nodeState(freshCommand(), id))).toEqual(['open', 'locked', 'locked', 'locked', 'locked', 'locked']);
  });

  it('stars mark a mission done and open the next; a play marks its mission', () => {
    const c = save({ c1m1: 2, c1m2: 1 }, play('c1m3'));
    expect(MISSION_IDS.map((id) => nodeState(c, id))).toEqual(['done', 'done', 'playing', 'locked', 'locked', 'locked']);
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

  it('puts every node on the map, left of the briefing, none overlapping', () => {
    const all = MISSION_IDS.map((id) => NODES[id]);
    for (const p of all) {
      expect(p.x - NODE_R).toBeGreaterThan(20);
      expect(p.x + NODE_R).toBeLessThan(830);
      expect(p.y - NODE_R).toBeGreaterThan(130);
      expect(p.y + NODE_R + 30).toBeLessThan(700);
    }
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      expect(Math.hypot(all[i]!.x - all[j]!.x, all[i]!.y - all[j]!.y)).toBeGreaterThan(NODE_R * 3);
    }
  });
});
