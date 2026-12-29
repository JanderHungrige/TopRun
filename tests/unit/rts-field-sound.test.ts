import { describe, expect, it } from 'vitest';
import { compileSong, type CompiledSong } from '../../src/core/music-patterns';
import { FIELD_SFX, type FieldSfx } from '../../src/core/sfx-field';
import { GAP, HEAVY, lowestHz, SPAM, thumpCount } from '../../src/core/sfx-recipes';
import { WORLD_SOUND } from '../../src/data/rts/world-sound';
import { EARSHOT, heardAt } from '../../src/game/rts/earshot';
import type { MatchEvent } from '../../src/game/rts/match';
import { soundOf } from '../../src/scenes/rts/match-events';

// The battlefield's sound (doc 233): every world's songs compile and loop, guns are limited, sounds sit where they are.

/** Bars in which nothing starts and nothing held from before still sounds. */
function silentBars(s: CompiledSong): number[] {
  let until = 0;
  return s.bars.flatMap((bar, b) => {
    const held = until > b * 16;
    bar.forEach((step, i) => step.forEach((n) => (until = Math.max(until, b * 16 + i + n.d))));
    return held || bar.some((step) => step.length > 0) ? [] : [b];
  });
}

const cam = { x: 30, y: 30, zoom: 1 };

describe('the field songs (doc 233)', () => {
  for (const [world, w] of Object.entries(WORLD_SOUND)) {
    it(`${world}: a calm and a faster fighting song, both looping`, () => {
      const [field, fight] = [compileSong(w.field), compileSong(w.fight)];
      expect(field.loop && fight.loop).toBe(true);
      expect(fight.bpm).toBeGreaterThan(field.bpm);
      expect(field.bars.length).toBeGreaterThanOrEqual(16);
      for (const s of [field, fight]) expect(silentBars(s)).toEqual([]);
    });
  }

  it('the jungle walks slower and duller than the desert (the mood sinks world by world)', () => {
    const [d, j] = [compileSong('desertField'), compileSong('jungleField')];
    expect(j.bpm).toBeLessThan(d.bpm);
    expect(j.bright).toBeLessThan(d.bright);
  });
});

describe('the field effects (doc 233)', () => {
  it('limits every gun, and gives the heavy ones a bass punch', () => {
    for (const g of ['rifle', 'mgBurst', 'tankGun', 'flakGun', 'slugs', 'claw', 'spit'] as const) expect(SPAM[g], g).toBeGreaterThan(0.05);
    for (const h of ['tankGun', 'flakGun', 'collapse'] as const) {
      expect([HEAVY.has(h), thumpCount(h) >= 1, lowestHz(h) <= 90], h).toEqual([true, true, true]);
    }
    expect(GAP['baseAlarm']).toBeGreaterThanOrEqual(3);
  });

  it('keeps every volume and time sane', () => {
    for (const k of Object.keys(FIELD_SFX) as FieldSfx[]) {
      for (const l of FIELD_SFX[k]) expect(l.v > 0 && l.v <= 0.75 && l.d > 0 && l.f.every((f) => f >= 30), k).toBe(true);
    }
  });
});

describe('where a sound is heard (doc 233)', () => {
  it('is full and centred in the middle, to the side on the side, gone far away', () => {
    expect(heardAt(cam, 30, 30)).toEqual({ volume: 1, pan: 0 });
    expect(heardAt(cam, 24, 30)?.pan).toBeLessThan(-0.3);
    expect(heardAt(cam, 36, 30)?.pan).toBeGreaterThan(0.3);
    expect(heardAt(cam, 30 + (EARSHOT + 700) / 64, 30)).toBeNull();
    const [near, far] = [heardAt(cam, 42, 30), heardAt(cam, 50, 30)];
    expect(near && far && near.volume > far.volume).toBe(true);
  });

  it('is quieter from high up', () => {
    expect(heardAt({ ...cam, zoom: 0.5 }, 30, 30)?.volume).toBeLessThan(0.9);
  });
});

describe('what the commander is told by a sound (doc 233)', () => {
  const at = { x: 3, y: 4 };
  it('hears its own work, units, ranks and the base alarm, not the enemy\u2019s', () => {
    const own = (side: 0 | 1): MatchEvent[] => [
      { type: 'built', side, kind: 'barracks', id: 1 }, { type: 'trained', side, kind: 'rifleman', id: 2 },
      { type: 'attacked', side, ...at, base: true }, { type: 'attacked', side, ...at, base: false },
      { type: 'ranked', side, kind: 'rifleman', ...at, rank: 1 },
    ];
    expect(own(0).map((e) => soundOf(e, true))).toEqual(['built', 'ready', 'baseAlarm', null, 'promoted']);
    expect(own(1).map((e) => soundOf(e, true))).toEqual([null, null, null, null, null]);
  });

  it('hears buildings and vehicles fall where it sees them', () => {
    const death = { type: 'death', side: 1, ...at, size: 2 } as const;
    expect(soundOf({ ...death, kind: 'hive', building: true }, true)).toBe('collapse');
    expect(soundOf({ ...death, kind: 'hive', building: true }, false)).toBeNull();
    expect(soundOf({ ...death, kind: 'warrior', building: false }, true)).toBeNull();
    expect(soundOf({ ...death, side: 0, kind: 'tank', building: false }, true)).toBe('explosionSmall');
  });
});
