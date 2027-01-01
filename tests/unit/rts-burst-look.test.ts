import { describe, expect, it } from 'vitest';
import { burstSheet, burstSheets, craterSheet } from '../../src/data/rts/burst-art';
import { CALIBRE } from '../../src/data/rts/calibres';
import { burstFrame, craterFrame } from '../../src/render/rts/burst-look';
import type { SheetManifest } from '../../src/render/rts/sheet';

// Doc 277: which picture of a burst shows when, which crater belongs to it, and which sheets a world fetches.

const sheet = (names: string[]): SheetManifest => ({
  image: 'x.webp', width: 10, height: 10, dirs: 1, pxPerCell: 64, frames: names.map((name) => ({ x: 0, y: 0, w: 1, h: 1, ax: 0, ay: 0, name })),
});

describe('a burst on the screen', () => {
  const m = sheet(['0_00', '0_01', '0_03', '1_00', '1_02', '2_00', '2_02']);

  it('shows the last picture its age has reached, and holds it where one is left out', () => {
    expect([0, 1 / 18, 2 / 18, 3 / 18, 2].map((age) => burstFrame(m, 0, age + 0.001))).toEqual([0, 1, 1, 2, 2]);
  });

  it('keeps to its own look', () => {
    expect([0.1, 0.5, 0.99].map((pick) => burstFrame(m, pick, 1))).toEqual([2, 4, 6]);
  });

  it('has a crater of the same look, bare until the clods are down', () => {
    const c = sheet(['tank0', 'tank0_bare', 'tank1', 'tank1_bare', 'tank2', 'tank2_bare']);
    const life = CALIBRE.tank.life;
    expect(craterFrame(c, { calibre: 'tank', pick: 0.5 }, life - 0.1)).toBe(3);
    expect(craterFrame(c, { calibre: 'tank', pick: 0.5 }, life + 0.1)).toBe(2);
  });
});

describe('the sheets', () => {
  it('are the world\'s own ground, and water only where there is some', () => {
    expect(burstSheets('winter', [])).toContain('bursts/snow_gun155');
    expect(burstSheets('winter', []).some((id) => /ice|water/.test(id))).toBe(false);
    expect(burstSheets('winter', ['ice'])).toContain('bursts/ice_mortar');
    expect(craterSheet('desert')).toBe('bursts/sand_craters');
  });

  it('lend water the calibres nobody fires into it', () => {
    expect(burstSheet('jungle', 'mine', 'water')).toBe('bursts/water_mortar');
    expect(new Set(burstSheets('jungle', ['water'])).size).toBe(burstSheets('jungle', ['water']).length);
  });
});
