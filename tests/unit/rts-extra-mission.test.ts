import { describe, expect, it } from 'vitest';
import { allowedIn, campaignOf, missionOf, MISSIONS } from '../../src/data/rts/missions';
import { nodeState, worldExtras, worldMissions, worldOpen, worldSelected } from '../../src/game/command-map';
import { commandStars, commandWorldWon, freshCommand, missionOpen, nextMission, parseCommand, recordResult, type CommandSave } from '../../src/game/command-save';
import { missionLabel, missionNumber } from '../../src/game/field-worlds';

// A mission nobody has to play (doc 271): open once mission 3 has a star, worth stars, counted in no number and in no world.

const won = (ids: readonly string[]): CommandSave => ({ ...freshCommand(), stars: Object.fromEntries(ids.map((id) => [id, 1])) });
const before = MISSIONS.filter((m) => m.world < 4).map((m) => m.id);
const winter = campaignOf(4).map((m) => m.id);

describe('the voluntary mission (doc 271)', () => {
  it('opens after mission 3 and is no stop on the road', () => {
    expect(missionOpen(won([...before, ...winter.slice(0, 2)]), 'c4x1')).toBe(false);
    const c = won([...before, ...winter.slice(0, 3)]);
    expect([missionOpen(c, 'c4x1'), nodeState(c, 'c4x1'), nodeState(c, 'c4m4')]).toEqual([true, 'open', 'open']);
    expect([nextMission(c), worldSelected(c, 4)]).toEqual(['c4m4', 'c4m4']);
    expect([worldMissions(4), worldExtras(4), worldExtras(3)]).toEqual([winter, ['c4x1'], []]);
    expect(worldOpen(c, 4)).toBe(true);
  });

  it('the world is won without it, and its stars count and are kept', () => {
    const c = won([...before, ...winter]);
    expect(commandWorldWon(c, 4)).toBe(true);
    expect(commandWorldWon(won([...before, ...winter.slice(0, 5), 'c4x1']), 4)).toBe(false);
    const done = recordResult(c, 'c4x1', 3);
    expect(commandStars(done)).toBe(commandStars(c) + 3);
    expect(parseCommand(JSON.parse(JSON.stringify(done))).stars.c4x1).toBe(3);
  });

  it('keeps its number out of the count and brings its own kit only', () => {
    expect([missionLabel('c4m6'), missionLabel('c4x1'), missionNumber('c4m1')]).toEqual(['234', 'E', 229]);
    expect([...allowedIn('c4x1')].sort()).toEqual(['brazier', 'sandbags']);
    expect(missionOf('c4x1').extra).toEqual({ after: 3 });
  });
});
