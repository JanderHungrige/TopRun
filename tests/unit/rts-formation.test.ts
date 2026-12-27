import { describe, expect, it } from 'vitest';
import { blockRect, flowField, makeGrid } from '../../src/game/rts/flow';
import { assignSlots, formationSlots, SLOT_SPACING } from '../../src/game/rts/formation';

// Parking slots for a group move (doc 122).

describe('Formation slots (doc 122)', () => {
  it('gives n slots around the goal, a lattice step apart, nearest first', () => {
    const g = makeGrid(32, 32);
    const slots = formationSlots(g, null, 16, 16, 9);
    expect(slots).toHaveLength(9);
    expect(slots[0]).toEqual({ x: 16, y: 16 });
    for (const a of slots) {
      for (const b of slots) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(SLOT_SPACING - 1e-9);
      expect(Math.hypot(a.x - 16, a.y - 16)).toBeLessThan(SLOT_SPACING * 1.5);
    }
  });

  it('skips blocked cells, the map edge and cells the field cannot reach', () => {
    const g = makeGrid(12, 12);
    blockRect(g, 0, 5, 12, 6); // a wall across row 5: the top half is cut off
    const field = flowField(g, 6, 8);
    const slots = formationSlots(g, field, 6, 8, 20);
    expect(slots).toHaveLength(20);
    for (const s of slots) {
      expect(s.y).toBeGreaterThan(6);
      expect(s.x).toBeGreaterThanOrEqual(0.5);
      expect(s.x).toBeLessThanOrEqual(11.5);
    }
  });

  it('returns what fits when the map is too small', () => {
    expect(formationSlots(makeGrid(3, 3), null, 1.5, 1.5, 50).length).toBeLessThan(50);
  });

  it("keeps each unit's place in the group and never shares a slot", () => {
    const units = [{ x: 2, y: 4 }, { x: 2, y: 8 }, { x: 2, y: 12 }];
    const slots = formationSlots(makeGrid(32, 32), null, 20, 8, 3);
    const pick = assignSlots(units, slots, 20, 8);
    expect(new Set(pick).size).toBe(3);
    const ys = pick.map((i) => slots[i]?.y ?? 0);
    expect(ys[0]).toBeLessThanOrEqual(ys[1] ?? 0); // the northern unit parks north of the others
    expect(ys[1]).toBeLessThanOrEqual(ys[2] ?? 0);
    expect(ys[0]).toBeLessThan(ys[2] ?? 0);
  });
});
