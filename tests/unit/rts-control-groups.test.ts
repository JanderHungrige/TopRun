import { describe, expect, it } from 'vitest';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import {
  addToGroup, groupOf, hotkeyLabel, keyAction, middleOf, newGroups, setGroup, slotTakes,
} from '../../src/game/rts/control-groups';
import { addUnit, makeMatch } from '../../src/game/rts/match';

// Control groups and hotkeys (doc 143).

describe('Control groups (doc 143)', () => {
  it('stores, adds to and selects a group; the fallen and enemies drop out', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    const [a, b, c] = [addUnit(m, 0, 'rifleman', 20, 40), addUnit(m, 0, 'tank', 22, 40), addUnit(m, 0, 'rocket', 24, 40)];
    const w = addUnit(m, 1, 'warrior', 30, 40);
    const g = newGroups();
    expect(setGroup(m, g, 1, [a.id, w.id])).toBe(true);
    expect(groupOf(m, g, 1)).toEqual([a.id]);
    addToGroup(m, g, 1, [b.id, c.id]);
    expect(groupOf(m, g, 1)).toEqual([a.id, b.id, c.id]);
    b.hp = 0;
    expect(groupOf(m, g, 1)).toEqual([a.id, c.id]);
    expect(setGroup(m, g, 2, [w.id])).toBe(false);
    expect(groupOf(m, g, 2)).toEqual([]);
    expect(middleOf(m, groupOf(m, g, 1))).toEqual({ x: 22, y: 40 });
  });

  it('an empty slot takes the selected own units by a plain tap, a full one does not (doc 257)', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    const [a, w] = [addUnit(m, 0, 'rifleman', 20, 40), addUnit(m, 1, 'warrior', 30, 40)];
    const hq = m.buildings.find((b) => b.side === 0);
    const g = newGroups();
    expect(slotTakes(m, g, [a.id], 1)).toBe(true);
    expect(slotTakes(m, g, [], 1)).toBe(false);
    expect(slotTakes(m, g, [w.id, hq?.id ?? 0], 1)).toBe(false);
    setGroup(m, g, 1, [a.id]);
    expect([slotTakes(m, g, [a.id], 1), slotTakes(m, g, [a.id], 2)]).toEqual([false, true]);
    a.hp = 0;
    expect(slotTakes(m, g, [a.id], 1)).toBe(false);
  });

  it('keys: digits select, Ctrl stores, Shift adds, 0 is the army; hotkeys by place', () => {
    expect(keyAction({ code: 'Digit3', ctrl: false, shift: false })).toEqual({ type: 'group', n: 3, op: 'select' });
    expect(keyAction({ code: 'Digit3', ctrl: true, shift: false })).toEqual({ type: 'group', n: 3, op: 'set' });
    expect(keyAction({ code: 'Digit3', ctrl: false, shift: true })).toEqual({ type: 'group', n: 3, op: 'add' });
    expect(keyAction({ code: 'Digit0', ctrl: false, shift: false })).toEqual({ type: 'army' });
    expect(keyAction({ code: 'KeyA', ctrl: false, shift: false })).toEqual({ type: 'slot', i: 5 });
    expect(keyAction({ code: 'KeyZ', ctrl: false, shift: false })).toBeNull();
    expect([0, 4, 5, 9, 10].map(hotkeyLabel)).toEqual(['Q', 'T', 'A', 'G', null]);
  });
});
