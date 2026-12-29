import { describe, expect, it } from 'vitest';
import { FIELD_AMBIENT, FIELD_AREA_IDS, FIELD_AREAS } from '../../src/data/rts/field-base';
import { areaRoute } from '../../src/game/base-hangar';
import { COMMAND_RIBBONS, fieldAction, fieldArea, fieldAreaAt, stepArea } from '../../src/game/rts/field-base';
import { COMMAND_LINES_DE } from '../../src/i18n/lines-command-de';
import { COMMAND_LINES_EN } from '../../src/i18n/lines-command-en';

// Camp Promise (doc 220): the areas on the picture, ←/→, where each leads, Brennan's lines.

const inside = (r: { x: number; y: number; w: number; h: number }) => r.x >= 0 && r.y >= 0 && r.x + r.w <= 1280 && r.y + r.h <= 720;

describe('Camp Promise (doc 220)', () => {
  it('is where the base\'s command post leads', () => {
    expect(areaRoute('command')).toEqual({ to: 'commandBase' });
  });

  it('has the ribbon board, the map table and the billboard left to right, on screen and not overlapping', () => {
    expect(FIELD_AREA_IDS).toEqual(['ribbons', 'map', 'reels']);
    for (const a of FIELD_AREAS) expect(inside(a.hot)).toBe(true);
    for (let i = 1; i < FIELD_AREAS.length; i++) {
      const a = FIELD_AREAS[i - 1]!.hot;
      const b = FIELD_AREAS[i]!.hot;
      expect(a.x + a.w <= b.x || a.y + a.h <= b.y || b.y + b.h <= a.y).toBe(true);
    }
    for (const p of [...FIELD_AMBIENT.chimneys, FIELD_AMBIENT.lamp, FIELD_AMBIENT.radar]) {
      expect(inside({ ...p, w: 0, h: 0 })).toBe(true);
    }
  });

  it('finds the area under a tap, and none on the open sand', () => {
    for (const id of FIELD_AREA_IDS) {
      const r = fieldArea(id).hot;
      expect(fieldAreaAt({ x: r.x + r.w / 2, y: r.y + r.h / 2 })).toBe(id);
    }
    expect(fieldAreaAt({ x: 100, y: 700 })).toBeNull();
  });

  it('steps through the areas with ←/→, stopping at the ends', () => {
    expect(stepArea('map', -1)).toBe('ribbons');
    expect(stepArea('ribbons', -1)).toBe('ribbons');
    expect(stepArea('map', 1)).toBe('reels');
    expect(stepArea('reels', 1)).toBe('reels');
  });

  it('opens the campaign map from the table, the reel shelf from the billboard and the ribbon board', () => {
    expect(fieldAction('map')).toEqual({ kind: 'go', route: { to: 'command' } });
    expect(fieldAction('reels')).toEqual({ kind: 'panel', panel: 'reels' });
    expect(fieldAction('ribbons')).toEqual({ kind: 'panel', panel: 'ribbons' });
  });

  it('boards the Ground Command\'s ribbons', () => {
    expect(COMMAND_RIBBONS).toEqual(['frontier1']);
  });

  it('gives Brennan his lines in English and German', () => {
    for (const k of ['cmd.base.first', 'cmd.base.hello', 'cmd.base.reels', 'cmd.base.ribbons', 'cmd.base.ribbon1'] as const) {
      expect(COMMAND_LINES_EN[k].length).toBeGreaterThan(0);
      expect(COMMAND_LINES_DE[k].length).toBe(COMMAND_LINES_EN[k].length);
    }
  });
});
