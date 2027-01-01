import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MISSIONS } from '../../src/data/rts/missions';
import { REEL_IDS, REELS, reelLineKey } from '../../src/data/rts/reels';
import { freshCommand, parseCommand, type CommandSave } from '../../src/game/command-save';
import { INTRO } from '../../src/game/intro';
import {
  afterDebrief, desertWon, LEADER, markReelSeen, reelAfterMission, reelBeat, reelCamera, reelDue, reelNext, REEL_LENGTH, reelSeen, shelfReels,
} from '../../src/game/rts/newsreel';
import { COMMAND_LINES_DE } from '../../src/i18n/lines-command-de';
import { COMMAND_LINES_EN } from '../../src/i18n/lines-command-en';

// The Frontier Reel (doc 221): the signal test, the four shots and the card; which reel is due, the shelf, the save.

const desert = MISSIONS.filter((m) => m.world === 1);
const starred = (n: number): CommandSave => ({ ...freshCommand(), stars: Object.fromEntries(desert.slice(0, n).map((m) => [m.id, 1])) });

describe('Frontier Reel timing (doc 221)', () => {
  it('counts the signal test down 3, 2, 1 under the first shot, then runs the welcome films\' beats', () => {
    expect(reelBeat(0).count).toBe(3);
    expect(reelBeat(LEADER * 0.5).count).toBe(2);
    expect(reelBeat(LEADER * 0.9).count).toBe(1);
    expect(reelBeat(LEADER).count).toBe(0);
    expect(reelBeat(0).line).toBe(false);
    expect(REEL_LENGTH).toBe(LEADER + INTRO.length);
    expect(reelBeat(REEL_LENGTH + 1).end).toBe(true);
  });

  it('skips out of the signal test to the first shot, then shot by shot to the end', () => {
    expect(reelNext(0.3)).toBe(LEADER);
    let t = LEADER;
    for (let i = 0; i < 8 && !reelBeat(t).end; i++) t = reelNext(t) + 0.01;
    expect(reelBeat(t).end).toBe(true);
  });

  it('pans each shot inside the 320 × 180 plate, eased from start to end', () => {
    for (const id of REEL_IDS) {
      REELS[id].pans.forEach((p, shot) => {
        for (const v of [p[0], p[2]]) expect(v).toBeGreaterThanOrEqual(0), expect(v).toBeLessThanOrEqual(64);
        for (const v of [p[1], p[3]]) expect(v).toBeGreaterThanOrEqual(0), expect(v).toBeLessThanOrEqual(36);
        expect(reelCamera(id, shot, 0)).toEqual({ x: p[0], y: p[1] });
        expect(reelCamera(id, shot, 1)).toEqual({ x: p[2], y: p[3] });
      });
    }
  });

  it('has a line for every shot of every reel, in English and German', () => {
    for (const id of REEL_IDS) {
      for (let s = 0; s < 4; s++) {
        const key = reelLineKey(id, s);
        expect(COMMAND_LINES_EN[key as keyof typeof COMMAND_LINES_EN]).toBeDefined();
        expect(COMMAND_LINES_DE[key as keyof typeof COMMAND_LINES_DE]?.length).toBeGreaterThan(0);
      }
    }
  });
});

describe('Frontier Reel key frames (doc 221)', () => {
  const file = (name: string): Buffer => readFileSync(new URL(`../../src/assets/rts/reels/${name}.png`, import.meta.url));

  it('has four 320 × 180 key frames a reel', () => {
    for (const id of REEL_IDS) {
      for (const s of 'abcd') expect([file(`${id}${s}`).readUInt32BE(16), file(`${id}${s}`).readUInt32BE(20)]).toEqual([320, 180]);
    }
  });

  it('keeps every fire on its plate and in sight at some point of the pan', () => {
    for (const id of REEL_IDS) {
      REELS[id].air.forEach((a, shot) => a.fires.forEach(([x, y, r]) => {
        expect(r).toBeGreaterThan(0);
        const seen = [0, 0.5, 1].some((u) => {
          const c = reelCamera(id, shot, u);
          return x > c.x && x < c.x + 256 && y > c.y && y < c.y + 144;
        });
        expect(seen).toBe(true);
      }));
    }
  });
});

describe('Which reel plays (doc 221)', () => {
  it('plays each world its own welcome reel on the way in until it was seen (docs 221, 259)', () => {
    expect(reelDue(freshCommand(), 1)).toBe('welcome');
    expect(reelDue(freshCommand(), 2)).toBe('jwelcome');
    const seen = markReelSeen(freshCommand(), 'welcome');
    expect(reelDue(seen, 1)).toBeNull();
    expect(reelDue(seen, 2)).toBe('jwelcome');
    expect(reelDue(markReelSeen(seen, 'jwelcome'), 2)).toBeNull();
  });

  it('brings the desert special edition with the win that first took the whole desert', () => {
    expect(desertWon(starred(desert.length - 1))).toBe(false);
    expect(desertWon(starred(desert.length))).toBe(true);
    expect(reelAfterMission(starred(desert.length - 1), starred(desert.length))).toBe('desert');
    expect(reelAfterMission(starred(desert.length), starred(desert.length))).toBeNull();
    expect(reelAfterMission(starred(2), starred(3))).toBeNull();
    const seen = markReelSeen(starred(desert.length), 'desert');
    expect(reelAfterMission(starred(desert.length - 1), seen)).toBeNull();
  });

  it('leads the debrief through the reel and the ribbon ceremony on the parade ground back to Camp Promise', () => {
    const map = { to: 'command', select: 'c1m6' } as const;
    expect(afterDebrief(null, map)).toEqual(map);
    expect(afterDebrief('desert', map)).toEqual({
      to: 'newsreel', reel: 'desert',
      then: { to: 'ceremony', medals: ['frontier1'], stage: 'field', then: { to: 'commandBase', world: 2 } },
    });
  });

  it('keeps the seen reels in order in the save and parses them back, dropping unknown ones', () => {
    const c = markReelSeen(markReelSeen(freshCommand(), 'desert'), 'welcome');
    expect(c.reels).toEqual(['welcome', 'desert']);
    expect(markReelSeen(c, 'desert')).toBe(c);
    expect(reelSeen(c, 'welcome')).toBe(true);
    expect(parseCommand({ ...c, reels: ['desert', 'nope', 3] }).reels).toEqual(['desert']);
    expect(parseCommand({ ...c, reels: 'x' }).reels).toEqual([]);
  });

  it('shelves the reels seen; the admin sees every one', () => {
    expect(shelfReels(freshCommand())).toEqual([]);
    expect(shelfReels(markReelSeen(freshCommand(), 'welcome'))).toEqual(['welcome']);
    expect(shelfReels({ ...freshCommand(), admin: true })).toEqual(['welcome', 'desert', 'jwelcome', 'jungle', 'steppew', 'steppe', 'winterw', 'winter']);
  });

  it('brings the jungle special edition with the win that first took the jungle, then its ribbon on Camp Patience (doc 227)', () => {
    const jungle = MISSIONS.filter((m) => m.world === 2);
    const won = starred(desert.length);
    const upTo = (n: number): CommandSave => ({ ...won, stars: { ...won.stars, ...Object.fromEntries(jungle.slice(0, n).map((m) => [m.id, 2])) } });
    expect(reelAfterMission(upTo(jungle.length - 1), upTo(jungle.length))).toBe('jungle');
    expect(reelAfterMission(upTo(jungle.length), upTo(jungle.length))).toBeNull();
    expect(reelAfterMission(upTo(2), upTo(3))).toBeNull();
    expect(reelAfterMission(upTo(jungle.length - 1), markReelSeen(upTo(jungle.length), 'jungle'))).toBeNull();
    expect(afterDebrief('jungle', { to: 'command', select: 'c2m6' })).toEqual({
      to: 'newsreel', reel: 'jungle',
      then: { to: 'ceremony', medals: ['frontier2'], stage: 'patience', then: { to: 'commandBase', world: 3 } },
    });
    expect(REELS.jungle).toMatchObject({ issue: 'reel.special2', slogan: 'reel.slogan.jungle' });
  });
});
