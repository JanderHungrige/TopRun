import { describe, expect, it } from 'vitest';
import { CAMO_SCHEMES, schemeOf, WORLD_CAMO, worldScheme } from '../../src/data/rts/camo';
import { worldOf } from '../../src/data/rts/art';
import { MISSIONS } from '../../src/data/rts/missions';
import { RULES_VERSION } from '../../src/data/rts/rules-version';
import {
  cloudCopy, commandStars, freshCommand, missionOpen, nextMission, parseCommand, parsePlay, recordResult,
  type CommandSave, type MissionPlay,
} from '../../src/game/command-save';
import { landOf } from '../../src/game/field-worlds';
import { defaultSave, parseSave } from '../../src/game/save';

// The pilot's COMMAND progress (doc 175): parsing, opening missions by stars, the play, the cloud copy.

const play: MissionPlay = {
  rules: RULES_VERSION, mission: 'c1m2', seed: 7, difficulty: 'easy', doctrine: null, tick: 1200, check: -42,
  log: [{ t: 3, c: { type: 'stop', ids: [4] } }, { t: 90, d: 'hard' }],
};
const withStars = (stars: CommandSave['stars']): CommandSave => ({ ...freshCommand(), stars });

describe('the COMMAND save (doc 175)', () => {
  it('a fresh pilot has no difficulty, no stars, no play', () => {
    expect(defaultSave().command).toEqual({ difficulty: null, doctrine: null, stars: {}, opened: false, play: null, reels: [], records: {} });
  });

  it('parses junk, missing and partial fields to defaults, keeps what is good', () => {
    expect(parseCommand(undefined)).toEqual(freshCommand());
    expect(parseCommand('x')).toEqual(freshCommand());
    const c = parseCommand({ difficulty: 'hard', stars: { c1m1: 3, c1m2: 9, c1m3: 0, x: 2 }, opened: true, play: 4 });
    expect(c).toEqual({ difficulty: 'hard', doctrine: null, stars: { c1m1: 3 }, opened: true, play: null, reels: [], records: {} });
    expect(parseCommand({ difficulty: 'mega' }).difficulty).toBeNull();
  });

  it('a save with a camo scheme picked, from before the choice went, reads on without it', () => {
    const old = { ...JSON.parse(JSON.stringify(withStars({ c1m1: 3 }))), camo: 'olive', camoPicked: true };
    expect(parseCommand(old)).toEqual(withStars({ c1m1: 3 }));
  });

  it('every world has a scheme of its own, and its missions are fought on its land', () => {
    const own = Object.values(WORLD_CAMO);
    expect(new Set(own).size).toBe(own.length);
    for (const id of own) expect(schemeOf(id).id).toBe(id);
    expect([worldScheme('desert').id, worldScheme('jungle').id, worldScheme('steppe').id]).toEqual(['desert', 'jungle', 'steppe']);
    expect(schemeOf('nope')).toBe(CAMO_SCHEMES[0]);
    for (const m of MISSIONS) expect(worldOf(m.map), m.id).toBe(landOf(m.world));
  });

  it('opens missions one after another by a star', () => {
    expect(missionOpen(freshCommand(), 'c1m1')).toBe(true);
    expect(missionOpen(freshCommand(), 'c1m2')).toBe(false);
    expect(missionOpen(withStars({ c1m1: 1 }), 'c1m2')).toBe(true);
    expect(missionOpen(withStars({ c1m1: 1 }), 'c1m3')).toBe(false);
    expect(nextMission(freshCommand())).toBe('c1m1');
    expect(nextMission(withStars({ c1m1: 2 }))).toBe('c1m2');
    const almost = withStars({ c1m1: 3, c1m2: 3, c1m3: 3, c1m4: 3, c1m5: 3 });
    expect(nextMission(almost)).toBe('c1m6');
    expect(missionOpen(almost, 'c2m1')).toBe(false);
    const desert = withStars({ ...almost.stars, c1m6: 1 });
    expect(missionOpen(desert, 'c2m1')).toBe(true);
    expect(missionOpen(desert, 'c2m2')).toBe(false);
    expect(nextMission(desert)).toBe('c2m1');
    expect(missionOpen(withStars({ c2m1: 1 }), 'c2m2')).toBe(true);
    expect(missionOpen(withStars({ c2m1: 1 }), 'c2m1')).toBe(false);
  });

  it('keeps the best stars and ends the play', () => {
    let c: CommandSave = { ...freshCommand(), play };
    c = recordResult(c, 'c1m1', 2);
    expect([c.stars.c1m1, c.play]).toEqual([2, null]);
    c = recordResult(c, 'c1m1', 1);
    expect(c.stars.c1m1).toBe(2);
    c = recordResult(c, 'c1m1', 3);
    expect(c.stars.c1m1).toBe(3);
    expect(recordResult(freshCommand(), 'c1m2', 0).stars).toEqual({});
    expect(commandStars(withStars({ c1m1: 3, c1m2: 2 }))).toBe(5);
  });

  it('parses a play; any bad part drops it', () => {
    expect(parsePlay(JSON.parse(JSON.stringify(play)))).toEqual(play);
    expect(parsePlay({ ...play, mission: 'c9m9' })).toBeNull();
    expect(parsePlay({ ...play, tick: -1 })).toBeNull();
    expect(parsePlay({ ...play, log: [...play.log, { t: 1.5, d: 'easy' }] })).toBeNull();
    expect(parsePlay({ ...play, log: [{ t: 2, c: 'move' }] })).toBeNull();
  });

  it('the cloud copy leaves the play out; the save round-trips the field', () => {
    const save = { ...defaultSave(), command: { ...freshCommand(), stars: { c1m1: 2 }, play } };
    expect(cloudCopy(save).command).toEqual({ ...save.command, play: null });
    expect(cloudCopy(defaultSave())).toEqual(defaultSave());
    const back = parseSave(JSON.parse(JSON.stringify(save)));
    expect(back?.command).toEqual(save.command);
  });
});
