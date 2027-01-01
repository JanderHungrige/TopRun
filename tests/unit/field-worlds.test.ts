import { describe, expect, it } from 'vitest';
import { ALL_MISSIONS } from '../../src/data/missions';
import { MISSION_IDS, missionOf } from '../../src/data/rts/missions';
import {
  FIELD_WORLDS, fieldNo, isFieldWorld, missionNumber, onFieldNow, opensAfter, WORLD_IDS, worldIdOf, worldOpen,
} from '../../src/game/field-worlds';
import { adminView } from '../../src/game/admin';
import { defaultSave, type SaveData } from '../../src/game/save';
import { tapeRoute, tapeShelf, tapeSides } from '../../src/game/tapes';
import { chipRect, lockedNote } from '../../src/scenes/map-globe';
import { WORLD_TITLE } from '../../src/scenes/map-top';

// The Ground Command's worlds are the campaign's worlds 8 to 11 (docs 253, 264, 271).

const flown = (n: number): SaveData => ({ ...defaultSave(), progress: Object.fromEntries(ALL_MISSIONS.slice(0, n).map((m) => [m.id, { stars: 1 }])) as SaveData['progress'] });
const desertWon = (s: SaveData): SaveData => ({ ...s, command: { ...s.command, opened: true, stars: { c1m1: 1, c1m2: 1, c1m3: 1, c1m4: 1, c1m5: 1, c1m6: 1 } } });
const jungleWon = (s: SaveData): SaveData => ({ ...s, command: { ...s.command, stars: { ...s.command.stars, c2m1: 1, c2m2: 1, c2m3: 1, c2m4: 1, c2m5: 1, c2m6: 1 } } });

const steppeWon = (s: SaveData): SaveData => ({ ...s, command: { ...s.command, stars: { ...s.command.stars, c3m1: 1, c3m2: 1, c3m3: 1, c3m4: 1, c3m5: 1, c3m6: 1 } } });

describe('Worlds 8 to 11 (docs 253, 264, 271)', () => {
  it('stand on the globe after the seven flown ones, each with a chip and a name', () => {
    expect(WORLD_IDS).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(FIELD_WORLDS.map(fieldNo)).toEqual([1, 2, 3, 4]);
    expect(([1, 2, 3, 4] as const).map(worldIdOf)).toEqual([8, 9, 10, 11]);
    WORLD_IDS.forEach((w, i) => {
      const [a, b] = [chipRect(w), WORLD_IDS[i + 1]];
      if (b) expect(a.x + a.w).toBeLessThan(chipRect(b).x);
      expect(a.x).toBeGreaterThan(0);
      expect(WORLD_TITLE[w]).toBeTruthy();
    });
    expect(chipRect(11).x + chipRect(11).w).toBeLessThan(1280);
    expect(WORLD_IDS.filter(isFieldWorld)).toEqual([8, 9, 10, 11]);
  });

  it('open one after the other: the desert after the steppe, the jungle after the desert, the ground campaign\'s own steppe after the jungle, the winter after that', () => {
    const open = (s: SaveData): boolean[] => FIELD_WORLDS.map((w) => worldOpen(s, w));
    expect(open(defaultSave())).toEqual([false, false, false, false]);
    expect(open(flown(209))).toEqual([false, false, false, false]);
    expect(open(flown(210))).toEqual([true, false, false, false]);
    expect(open(desertWon(flown(210)))).toEqual([true, true, false, false]);
    expect(open(jungleWon(desertWon(flown(210))))).toEqual([true, true, true, false]);
    expect(open(steppeWon(jungleWon(desertWon(flown(210)))))).toEqual([true, true, true, true]);
    expect(open(adminView(defaultSave()))).toEqual([true, true, true, true]);
    expect(WORLD_IDS.map(lockedNote).slice(-5).map((s) => s.replace(/\D/g, ''))).toEqual(['180', '210', '216', '222', '228']);
    expect(FIELD_WORLDS.map(opensAfter)).toEqual([210, 216, 222, 228]);
  });

  it('stay open for a pilot who had begun them while they stood apart, who still flies on', () => {
    const early = { ...flown(12), command: { ...defaultSave().command, opened: true } };
    expect(worldOpen(early, 8)).toBe(true);
    expect(onFieldNow(early)).toBe(false);
    expect(onFieldNow(flown(210))).toBe(true);
    expect(onFieldNow(adminView(defaultSave()))).toBe(false);
  });

  it('number their missions on from the campaign\'s last one', () => {
    expect(MISSION_IDS.filter((id) => !missionOf(id).extra).map(missionNumber)).toEqual(Array.from({ length: 24 }, (_, i) => 211 + i));
  });

  it('have their reels on the hangar TV\'s shelf', () => {
    const s = desertWon(flown(210));
    const shelf = tapeShelf({ ...s, command: { ...s.command, reels: ['welcome', 'desert'] } });
    expect(shelf.map((tp) => tp.world)).toEqual([...WORLD_IDS]);
    expect(shelf.slice(-4).map(tapeSides)).toEqual([['welcome', 'victory'], [], [], []]);
    expect(tapeRoute(8, 'welcome')).toEqual({ to: 'newsreel', reel: 'welcome', then: { to: 'tapes' } });
    expect(tapeRoute(9, 'welcome')).toEqual({ to: 'newsreel', reel: 'jwelcome', then: { to: 'tapes' } });
    expect(tapeRoute(10, 'welcome')).toEqual({ to: 'newsreel', reel: 'steppew', then: { to: 'tapes' } });
    expect(tapeRoute(11, 'welcome')).toEqual({ to: 'newsreel', reel: 'winterw', then: { to: 'tapes' } });
    expect(tapeRoute(3, 'victory')).toEqual({ to: 'celebration', world: 3, then: { to: 'tapes' } });
  });
});
