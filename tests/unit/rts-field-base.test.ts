import { describe, expect, it } from 'vitest';
import { RULES_VERSION } from '../../src/data/rts/rules-version';
import { FIELD_CAMPS, type FieldAreaId } from '../../src/data/rts/field-base';
import { MISSIONS } from '../../src/data/rts/missions';
import { freshCommand, type CommandSave, type MissionPlay } from '../../src/game/command-save';
import { campOf, COMMAND_RIBBONS, fieldAction, fieldArea, fieldAreaAt, greetingKey, ribbonLine, stepArea } from '../../src/game/rts/field-base';
import { PANEL, ribbonRow } from '../../src/render/rts/field-base';
import { COMMAND_LINES_DE } from '../../src/i18n/lines-command-de';
import { COMMAND_LINES_EN } from '../../src/i18n/lines-command-en';

// Camp Promise (doc 220): the areas on the picture, ←/→, where each leads, Brennan's lines.

const inside = (r: { x: number; y: number; w: number; h: number }) => r.x >= 0 && r.y >= 0 && r.x + r.w <= 1280 && r.y + r.h <= 720;

describe('Camp Promise (doc 220)', () => {
  it('has the reels, the map table and the ribbon board in every camp, left to right, on screen and not overlapping', () => {
    expect(FIELD_CAMPS.promise.areas.map((a) => a.id)).toEqual(['ribbons', 'reels', 'map']);
    expect(FIELD_CAMPS.patience.areas.map((a) => a.id)).toEqual(['ribbons', 'map', 'reels']);
    for (const camp of Object.values(FIELD_CAMPS)) {
      for (const a of camp.areas) expect(inside(a.hot), `${camp.id} ${a.id}`).toBe(true);
      camp.areas.forEach(({ hot: a }, i) => camp.areas.slice(i + 1).forEach(({ hot: b }) => {
        expect(a.x).toBeLessThan(b.x);
        expect(a.x + a.w <= b.x || a.y + a.h <= b.y || b.y + b.h <= a.y, camp.id).toBe(true);
      }));
      for (const p of [...camp.wisps, camp.lamp, camp.beacon, ...camp.tentGlows, ...(camp.screen ? [camp.screen] : [])]) expect(inside({ w: 0, h: 0, ...p })).toBe(true);
    }
  });

  it('lays each camp out its own way (owner, 2026-12-30)', () => {
    const [desert, jungle] = [FIELD_CAMPS.promise, FIELD_CAMPS.patience];
    for (const a of desert.areas) expect(a.hot).not.toEqual(fieldArea(jungle, a.id).hot);
  });

  it('finds the area under a tap, and none on the open sand', () => {
    for (const camp of Object.values(FIELD_CAMPS)) {
      for (const { id, hot: r } of camp.areas) expect(fieldAreaAt(camp, { x: r.x + r.w / 2, y: r.y + r.h / 2 })).toBe(id);
      expect(fieldAreaAt(camp, { x: 100, y: 700 })).toBeNull();
    }
  });

  it('steps through the areas with ←/→, stopping at the ends', () => {
    for (const camp of Object.values(FIELD_CAMPS)) {
      const [left, middle, right] = camp.areas.map((a) => a.id) as [FieldAreaId, FieldAreaId, FieldAreaId];
      expect([stepArea(camp, middle, -1), stepArea(camp, left, -1)]).toEqual([left, left]);
      expect([stepArea(camp, middle, 1), stepArea(camp, right, 1)]).toEqual([right, right]);
    }
  });

  it('runs the film inside the screen the reels open from (doc 220)', () => {
    const { screen } = FIELD_CAMPS.promise;
    const r = fieldArea(FIELD_CAMPS.promise, 'reels').hot;
    expect(screen && screen.x >= r.x && screen.y >= r.y && screen.x + screen.w <= r.x + r.w && screen.y + screen.h <= r.y + r.h).toBe(true);
  });

  it('opens the campaign map from the table, the reel shelf from the billboard and the ribbon board', () => {
    expect(fieldAction('map', 2)).toEqual({ kind: 'go', route: { to: 'command', world: 2 } });
    expect(fieldAction('reels', 1)).toEqual({ kind: 'panel', panel: 'reels' });
    expect(fieldAction('ribbons', 1)).toEqual({ kind: 'panel', panel: 'ribbons' });
  });

  it('boards the Ground Command\'s ribbons; Brennan speaks of the newest one', () => {
    expect(COMMAND_RIBBONS).toEqual(['frontier1', 'frontier2', 'frontier3', 'frontier4']);
    expect(ribbonLine([])).toBe('cmd.base.ribbons');
    expect(ribbonLine(['pacific', 'frontier1'])).toBe('cmd.base.ribbon1');
    expect(ribbonLine(['frontier1', 'frontier2'])).toBe('cmd.base.ribbon2');
  });

  it('fits every ribbon on the board, now and with all five worlds', () => {
    for (const count of [1, COMMAND_RIBBONS.length, 5]) {
      const last = ribbonRow(count - 1, count);
      expect(last.y + last.medal).toBeLessThanOrEqual(PANEL.y + PANEL.h - 12);
      expect(ribbonRow(1, count).y - ribbonRow(0, count).y).toBeGreaterThan(last.medal);
    }
  });

  it('is each world\'s own base (doc 253), the jungle\'s with its first greeting until a mission there is begun (doc 227)', () => {
    const desert = Object.fromEntries(MISSIONS.filter((m) => m.world === 1).map((m) => [m.id, 1]));
    const fresh = freshCommand();
    expect([campOf(1).id, greetingKey(fresh, 1)]).toEqual(['promise', 'cmd.base.first']);
    expect(greetingKey({ ...fresh, opened: true }, 1)).toBe('cmd.base.hello');
    const won: CommandSave = { ...fresh, opened: true, stars: desert };
    expect([campOf(2).id, greetingKey(won, 2)]).toEqual(['patience', 'cmd.base.jfirst']);
    expect(greetingKey({ ...won, stars: { ...desert, c2m1: 1 } }, 2)).toBe('cmd.base.jhello');
    const play: MissionPlay = { rules: RULES_VERSION, mission: 'c2m1', seed: 1, difficulty: 'normal', doctrine: null, log: [], tick: 9, check: 1 };
    expect(greetingKey({ ...won, play }, 2)).toBe('cmd.base.jhello');
    expect(FIELD_CAMPS.patience).toMatchObject({ prefix: 'jungle-', weather: 'rain' });
  });

  it('gives Brennan his lines in English and German', () => {
    const keys = ['cmd.base.first', 'cmd.base.hello', 'cmd.base.reels', 'cmd.base.ribbons', 'cmd.base.ribbon1', 'cmd.base.jfirst', 'cmd.base.jhello', 'cmd.base.ribbon2'] as const;
    expect(COMMAND_LINES_EN['cmd.base.jhello']).toHaveLength(3);
    for (const k of keys) {
      expect(COMMAND_LINES_EN[k].length).toBeGreaterThan(0);
      expect(COMMAND_LINES_DE[k].length).toBe(COMMAND_LINES_EN[k].length);
    }
  });
});
