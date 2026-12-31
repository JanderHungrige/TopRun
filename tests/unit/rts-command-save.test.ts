import { describe, expect, it } from 'vitest';
import { CAMO_SCHEMES, schemeOf, WORLD_CAMO } from '../../src/data/rts/camo';
import { worldOf } from '../../src/data/rts/art';
import { MISSIONS } from '../../src/data/rts/missions';
import { RULES_VERSION } from '../../src/data/rts/rules-version';
import {
  camoOpen, camoOpened, cloudCopy, commandStars, freshCommand, missionOpen, nextMission, parseCommand, parsePlay, pickCamo,
  recordResult, unpickCamo, wornCamo, type CommandSave, type MissionPlay,
} from '../../src/game/command-save';
import { landOf } from '../../src/game/field-worlds';
import { defaultSave, parseSave } from '../../src/game/save';

// The pilot's COMMAND progress (doc 175): parsing, opening missions and camo by stars, the play, the cloud copy.

const play: MissionPlay = {
  rules: RULES_VERSION, mission: 'c1m2', seed: 7, difficulty: 'easy', doctrine: null, tick: 1200, check: -42,
  log: [{ t: 3, c: { type: 'stop', ids: [4] } }, { t: 90, d: 'hard' }],
};
const withStars = (stars: CommandSave['stars']): CommandSave => ({ ...freshCommand(), stars });

describe('the COMMAND save (doc 175)', () => {
  it('a fresh pilot has no difficulty, no camo picked, no stars, no play', () => {
    expect(defaultSave().command).toEqual({ difficulty: null, camo: 'desert', camoPicked: false, doctrine: null, stars: {}, opened: false, play: null, reels: [], records: {} });
  });

  it('parses junk, missing and partial fields to defaults, keeps what is good', () => {
    expect(parseCommand(undefined)).toEqual(freshCommand());
    expect(parseCommand('x')).toEqual(freshCommand());
    const c = parseCommand({ difficulty: 'hard', camo: 'nope', stars: { c1m1: 3, c1m2: 9, c1m3: 0, x: 2 }, opened: true, play: 4 });
    expect(c).toEqual({ difficulty: 'hard', camo: 'desert', camoPicked: false, doctrine: null, stars: { c1m1: 3 }, opened: true, play: null, reels: [], records: {} });
    expect(parseCommand({ difficulty: 'mega' }).difficulty).toBeNull();
  });

  it('a camo scheme not open yet reads as the desert', () => {
    expect(parseCommand({ camo: 'winter', stars: { c1m1: 3 } }).camo).toBe('desert');
    expect(parseCommand({ camo: 'olive' }).camo).toBe('olive');
    const rich = { c1m1: 3, c1m2: 3, c1m3: 3, c1m4: 3, c1m5: 2 } as const;
    expect(parseCommand({ camo: 'winter', stars: rich }).camo).toBe('winter');
  });

  it('troops wear their world\'s own camo until the pilot picks one, and again after the pick is taken back', () => {
    const fresh = freshCommand();
    expect([wornCamo(fresh, 'desert'), wornCamo(fresh, 'jungle')]).toEqual(['desert', 'jungle']);
    const olive = pickCamo(fresh, 'olive');
    expect([wornCamo(olive, 'desert'), wornCamo(olive, 'jungle')]).toEqual(['olive', 'olive']);
    expect(wornCamo(pickCamo(fresh, 'desert'), 'jungle')).toBe('desert');
    expect(wornCamo(pickCamo(fresh, 'winter'), 'jungle')).toBe('jungle');
    expect(unpickCamo(olive)).toEqual(fresh);
  });

  it('a pick survives the save; an old save counts as picked only with another scheme than the desert\'s', () => {
    const stored = (c: CommandSave): CommandSave => parseCommand(JSON.parse(JSON.stringify(c)));
    expect(wornCamo(stored(pickCamo(freshCommand(), 'desert')), 'jungle')).toBe('desert');
    expect(wornCamo(stored(freshCommand()), 'jungle')).toBe('jungle');
    expect(wornCamo(parseCommand({ camo: 'desert' }), 'jungle')).toBe('jungle');
    expect(wornCamo(parseCommand({ camo: 'sand' }), 'jungle')).toBe('sand');
    expect(wornCamo(parseCommand({ camo: 'winter', camoPicked: true }), 'jungle')).toBe('jungle');
    expect(parseCommand({ camo: 'nope', camoPicked: true })).toEqual(freshCommand());
  });

  it('every world has a scheme of its own, and its missions are fought on its land', () => {
    const own = Object.values(WORLD_CAMO);
    expect(new Set(own).size).toBe(own.length);
    for (const id of own) expect(schemeOf(id).id).toBe(id);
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

  it('three camo schemes open at once, the others at 3, 6, 10 and 14 stars', () => {
    const open = (n: number): string[] => {
      const stars = { c1m1: Math.min(3, n), c1m2: Math.min(3, Math.max(0, n - 3)), c1m3: Math.min(3, Math.max(0, n - 6)),
        c1m4: Math.min(3, Math.max(0, n - 9)), c1m5: Math.min(3, Math.max(0, n - 12)), c1m6: Math.min(3, Math.max(0, n - 15)) };
      const c = withStars(Object.fromEntries(Object.entries(stars).filter(([, v]) => v > 0)));
      return ['desert', 'sand', 'olive', 'steppe', 'jungle', 'urban', 'winter'].filter((id) => camoOpen(c, id));
    };
    expect(open(0)).toEqual(['desert', 'sand', 'olive']);
    expect(open(3)).toContain('steppe');
    expect(open(5)).not.toContain('jungle');
    expect(open(6)).toContain('jungle');
    expect(open(10)).toContain('urban');
    expect(open(13)).not.toContain('winter');
    expect(open(14)).toContain('winter');
    expect(pickCamo(freshCommand(), 'winter').camo).toBe('desert');
    expect(pickCamo(freshCommand(), 'sand').camo).toBe('sand');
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

  it('names the schemes a result opened, for the debrief (doc 176)', () => {
    expect(camoOpened(withStars({ c1m1: 1 }), withStars({ c1m1: 3 }))).toEqual(['steppe']);
    expect(camoOpened(withStars({ c1m1: 3 }), withStars({ c1m1: 3, c1m2: 3 }))).toEqual(['jungle']);
    expect(camoOpened(withStars({ c1m1: 3 }), withStars({ c1m1: 3 }))).toEqual([]);
    const many = camoOpened(freshCommand(), withStars({ c1m1: 3, c1m2: 3, c1m3: 3, c1m4: 3, c1m5: 2 }));
    expect([...many].sort()).toEqual(['jungle', 'steppe', 'urban', 'winter']);
  });
});
