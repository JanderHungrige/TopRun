import { describe, expect, it } from 'vitest';
import { offersReduced, sheetMemory } from '../../src/game/rts/pictures';
import { defaultSettings, parseSettings } from '../../src/game/settings';
import { overlayButtons, picturesOf } from '../../src/scenes/rts/match-menu';

// The picture quality (doc 235): the setting, what a sheet unpacks to, the MENU's switch and when reduced is offered.

describe('RTS picture quality (doc 235)', () => {
  it('is full until picked, survives a round trip and falls back from nonsense', () => {
    expect([defaultSettings().pictures, defaultSettings().matchOpen]).toEqual(['full', false]);
    expect(parseSettings({ pictures: 'reduced', matchOpen: true })).toMatchObject({ pictures: 'reduced', matchOpen: true });
    expect(parseSettings({ pictures: 'tiny', matchOpen: 1 })).toMatchObject({ pictures: 'full', matchOpen: false });
    expect(parseSettings({})).toMatchObject({ pictures: 'full', matchOpen: false });
  });

  it('counts 4 bytes a pixel, the mask like the picture and the shadow at half its size', () => {
    const plain = { width: 100, height: 50 };
    expect(sheetMemory(plain, 'full')).toBe(20_000);
    expect(sheetMemory({ ...plain, mask: 'a.mask.webp' }, 'full')).toBe(40_000);
    expect(sheetMemory({ ...plain, shadow: 'a.shadow.webp' }, 'full')).toBe(25_000);
  });

  it('needs a quarter of the memory when reduced', () => {
    const m = { width: 640, height: 480, mask: 'a.mask.webp', shadow: 'a.shadow.webp' };
    expect(sheetMemory(m, 'reduced') * 4).toBe(sheetMemory(m, 'full'));
  });

  it('offers reduced pictures only after a match that broke off with full ones', () => {
    expect(offersReduced({ pictures: 'full', matchOpen: true })).toBe(true);
    expect(offersReduced({ pictures: 'full', matchOpen: false })).toBe(false);
    expect(offersReduced({ pictures: 'reduced', matchOpen: true })).toBe(false);
  });

  it('puts the switch in the MENU alone, the quality in use marked, clear of the other buttons', () => {
    const menu = overlayButtons('menu', 'normal', true, 'reduced');
    const pics = menu.filter((b) => picturesOf(b.id));
    expect(pics.map((b) => [b.id, b.primary])).toEqual([['pic:full', false], ['pic:reduced', true]]);
    for (const a of pics) for (const b of menu) if (a !== b) {
      expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${a.id} ${b.id}`).toBe(true);
    }
    expect(overlayButtons('choose', 'normal', true, 'full').some((b) => picturesOf(b.id))).toBe(false);
    expect(picturesOf('d:easy')).toBeUndefined();
  });
});
