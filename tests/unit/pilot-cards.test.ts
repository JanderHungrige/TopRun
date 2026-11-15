import { describe, it, expect } from 'vitest';
import { CARD_ORDER, cardCell, GRID_GAP, GRID_MARGIN, gridCard, moveCard, NEW_PILOT_COLS } from '../../src/game/pilot-cards';
import { AVATAR_IDS, parseStore } from '../../src/game/profiles';
import { defaultSave } from '../../src/game/save';

describe('NEW PILOT cards (doc 08)', () => {
  it("lays the cards out in the owner's rows of five, CREATE YOUR OWN last", () => {
    expect(NEW_PILOT_COLS).toBe(5);
    const rows = [0, 5, 10, 15, 20].map((i) => CARD_ORDER.slice(i, i + NEW_PILOT_COLS));
    expect(rows).toEqual([
      ['pilot1', 'pilot2', 'pilot3', 'pilot4', 'pilot10'],
      ['pilot5', 'pilot6', 'pilot7', 'pilot8', 'pilot9'],
      ['pilot12', 'pilot13', 'pilot15', 'pilot19', 'pilot14'],
      ['pilot11', 'pilot16', 'pilot17', 'pilot18', 'pilot20'],
      ['pilot21', 'pilot22', 'pilot23', 'own'],
    ]);
    expect(CARD_ORDER.at(-1)).toBe('own');
    expect(cardCell(CARD_ORDER.indexOf('own'))).toEqual({ row: 4, col: 3 });
  });

  it('sizes the cards so every row fits the screen, in 5:6 and never above 135 × 162', () => {
    expect(gridCard(CARD_ORDER.length)).toEqual({ w: 110, h: 132, rows: 5 });
    expect(gridCard(20)).toEqual({ w: 135, h: 162, rows: 4 });
    expect(gridCard(6)).toEqual({ w: 135, h: 162, rows: 2 });
    for (let count = 1; count <= 40; count++) {
      const { w, h, rows } = gridCard(count);
      expect(w * 6).toBe(h * 5);
      expect(h * rows + GRID_GAP * (rows - 1)).toBeLessThanOrEqual(720 - 2 * GRID_MARGIN);
    }
  });

  it('shows every preset exactly once, plus CREATE YOUR OWN', () => {
    expect([...CARD_ORDER].filter((c) => c !== 'own').sort()).toEqual([...AVATAR_IDS].sort());
    expect(CARD_ORDER.filter((c) => c === 'own')).toHaveLength(1);
  });

  it('walks every card with ←/→, wrapping at both ends', () => {
    expect(moveCard(0, -1, 0, 20)).toBe(19);
    expect(moveCard(19, 1, 0, 20)).toBe(0);
    expect(moveCard(4, 1, 0, 20)).toBe(5);
  });

  it('changes row with ↑/↓ in the same column, clamped to the last card', () => {
    const count = CARD_ORDER.length;
    const own = CARD_ORDER.indexOf('own');
    for (let i = 15; i < 19; i++) expect(moveCard(i, 0, 1, count)).toBe(i + 5); // row 4 ↓ → the card below …
    expect(moveCard(19, 0, 1, count)).toBe(own); // … or, past row 5's end, CREATE YOUR OWN
    expect(CARD_ORDER[moveCard(16, 0, 1, count)]).toBe('pilot22');
    expect(moveCard(own, 0, -1, count)).toBe(18);
    expect(moveCard(2, 0, 1, 20)).toBe(7);
    expect(moveCard(19, 0, -1, 20)).toBe(14);
    expect(moveCard(14, 0, 1, 20)).toBe(19);
    expect(moveCard(19, 0, 1, 20)).toBe(19);
    expect(moveCard(13, 0, 1, 19)).toBe(18);
    expect(moveCard(2, 0, -1, 19)).toBe(2);
    expect(moveCard(4, 0, 1, 8)).toBe(7);
    expect(moveCard(0, 0, 1, 3)).toBe(0);
  });

  it('accepts every preset id in saved profiles', () => {
    expect(AVATAR_IDS).toHaveLength(23);
    const profile = (avatar: string, id: string): Record<string, unknown> =>
      ({ id, callsign: `ACE ${id.toUpperCase()}`, avatar, createdAt: 1, playedAt: 1, save: defaultSave() });
    const store = parseStore({ version: 1, activeId: null, profiles: [profile('pilot23', 'a'), profile('pilot24', 'b')] });
    expect(store?.profiles.map((p) => p.avatar)).toEqual(['pilot23', 'pilot1']);
  });
});
