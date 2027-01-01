import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { burstSheet, burstSheets, craterSheet, LOOKS } from '../../src/data/rts/burst-art';
import { BURST_FPS, CALIBRE, CALIBRES } from '../../src/data/rts/calibres';
import type { World } from '../../src/data/rts/match-map';
import { burstFrame, craterFrame } from '../../src/render/rts/burst-look';
import { parseSheet, type SheetManifest } from '../../src/render/rts/sheet';

// Doc 277: which picture of a burst shows when, which crater belongs to it, and which sheets a world fetches.

const sheet = (names: string[]): SheetManifest => ({
  image: 'x.webp', width: 10, height: 10, dirs: 1, pxPerCell: 64, frames: names.map((name) => ({ x: 0, y: 0, w: 1, h: 1, ax: 0, ay: 0, name })),
});

describe('a burst on the screen', () => {
  it('shows the last picture its age has reached, and holds it where one is left out', () => {
    const m = sheet(['00', '01', '03']);
    expect([0, 1 / 18, 2 / 18, 3 / 18, 2].map((age) => burstFrame(m, age + 0.001))).toEqual([0, 1, 1, 2, 2]);
  });

  it('has a crater that is bare until the clods are down', () => {
    const c = sheet(['tank0', 'tank0_bare', 'tank1', 'tank1_bare']);
    expect(craterFrame(c, 'tank', 1, CALIBRE.tank.life - 0.1)).toBe(3);
    expect(craterFrame(c, 'tank', 1, CALIBRE.tank.life + 0.1)).toBe(2);
  });
});

describe('the sheets', () => {
  it('are the world\'s own ground, and water only where there is some', () => {
    expect(burstSheets('winter', [])).toContain('bursts/snow_gun155_0');
    expect(burstSheets('winter', []).some((id) => /ice|water/.test(id))).toBe(false);
    expect(burstSheets('winter', ['ice'])).toContain('bursts/ice_mortar_0');
    expect(craterSheet('desert')).toBe('bursts/sand_craters');
  });

  it('throw up each river\'s own water', () => {
    expect((['desert', 'jungle', 'steppe', 'winter'] as const).map((w) => burstSheet(w, 'tank', 'water', 1)))
      .toEqual(['bursts/brine_tank_1', 'bursts/mud_tank_1', 'bursts/water_tank_1', 'bursts/water_tank_1']);
  });

  it('lend water the calibres nobody fires into it', () => {
    expect(burstSheet('steppe', 'mine', 'water', 2)).toBe('bursts/water_mortar_2');
    expect(new Set(burstSheets('jungle', ['water'])).size).toBe(burstSheets('jungle', ['water']).length);
  });
});

describe('the pictures', () => {
  const ROOT = 'src/assets/rts';
  const WORLDS: readonly World[] = ['desert', 'jungle', 'steppe', 'winter'];
  const read = (id: string): SheetManifest => {
    const m = parseSheet(JSON.parse(readFileSync(join(ROOT, `${id}.json`), 'utf8')));
    expect(existsSync(join(ROOT, 'bursts', m.image)), id).toBe(true);
    return m;
  };

  it('are there for every look of every calibre, on every ground, on water and on ice', () => {
    for (const world of WORLDS) {
      for (const wet of [null, 'water', 'ice'] as const) {
        for (const c of CALIBRES) {
          for (let look = 0; look < LOOKS; look++) {
            const m = read(burstSheet(world, c, wet, look));
            const numbers = m.frames.map((f) => Number(f.name));
            expect(numbers[0], m.image).toBe(0);
            expect(numbers, m.image).toEqual([...numbers].sort((a, b) => a - b));
            expect((numbers.at(-1) ?? 99) / BURST_FPS, m.image).toBeLessThan(CALIBRE[c].life);
          }
        }
      }
    }
  });

  it('show every look\'s crater bare and with its clods', () => {
    for (const world of WORLDS) {
      const m = read(craterSheet(world));
      for (const c of CALIBRES) {
        for (let look = 0; look < LOOKS; look++) for (const age of [0, 99]) expect(craterFrame(m, c, look, age), `${world} ${c}`).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('add less than 8 MB to what one world downloads', () => {
    const size = (ground: string): number => readdirSync(join(ROOT, 'bursts')).filter((f) => f.startsWith(`${ground}_`)).reduce((n, f) => n + statSync(join(ROOT, 'bursts', f)).size, 0);
    const wet = Math.max(...['water', 'mud', 'brine', 'ice'].map(size));
    for (const ground of ['sand', 'jungle', 'steppe', 'snow']) expect(size(ground) + wet, ground).toBeLessThan(8 * 2 ** 20);
  });
});
