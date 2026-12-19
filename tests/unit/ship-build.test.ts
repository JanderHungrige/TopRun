import { describe, it, expect } from 'vitest';
import { GRID, type ModuleId } from '../../src/data/ship-modules';
import { allModules, freshShip, isValidLayout, shipStats, type ShipKit } from '../../src/game/ship';
import { addPart, movePart, powerShort, snapCell, takeOff, type BuildResult } from '../../src/game/ship-build';

// The shipyard's drag and drop (doc 55): parts go on, move and come off at the free cell nearest the drop point that
// touches the ship; what hangs on nothing falls back into the tray; the power rule stays.

const { col: C, row: R } = GRID.core;
const stocked = (stock: Partial<Record<ModuleId, number>>): ShipKit => ({ ...freshShip(), modules: [], stock: { ...freshShip().stock, ...stock } });

/** The ship after a change that must work. */
function ok(r: BuildResult): ShipKit {
  if (!r.ok) throw new Error(`refused: ${r.reason}`);
  return r.ship;
}

describe('Shipyard drag and drop (doc 55)', () => {
  it('snaps a part dropped far off to the nearest free cell touching the ship, never onto a part', () => {
    const s = stocked({ plate: 3 });
    expect(snapCell(s, { col: C, row: R })).not.toEqual({ col: C, row: R }); // the core's own cell is taken
    expect(snapCell(s, { col: C + 6, row: R })).toEqual({ col: C + 1, row: R });
    expect(snapCell(s, { col: C, row: R - 8 })).toEqual({ col: C, row: R - 1 });
    expect(snapCell(s, { col: C - 0.4, row: R + 1.2 })).toEqual({ col: C, row: R + 1 });
    const one = ok(addPart(s, 'plate', { col: C + 5, row: R }));
    expect(one.modules).toEqual([{ id: 'plate', col: C + 1, row: R }]);
    const two = ok(addPart(one, 'plate', { col: C + 5, row: R }));
    expect(two.modules).toContainEqual({ id: 'plate', col: C + 2, row: R });
    expect(two.stock.plate).toBe(1);
    expect(isValidLayout(allModules(two))).toBe(true);
  });

  it('breaks a tie between equally near cells toward the front, then the left', () => {
    expect(snapCell(stocked({}), { col: C, row: R })).toEqual({ col: C, row: R - 1 });
    expect(snapCell(stocked({}), { col: C + 1, row: R - 1 })).toEqual({ col: C, row: R - 1 });
  });

  it('builds a ridiculously large ship, up to the grid edge', () => {
    let s = stocked({ plate: 99 });
    for (let i = 0; i < 30; i++) s = ok(addPart(s, 'plate', { col: C + 20, row: R }));
    expect(s.modules.every((m) => m.col <= GRID.maxCol)).toBe(true);
    expect(s.modules.filter((m) => m.row === R)).toHaveLength(GRID.maxCol - C);
    for (let i = 0; i < 30; i++) s = ok(addPart(s, 'plate', { col: C - 20, row: R - 20 }));
    expect(isValidLayout(allModules(s))).toBe(true);
    expect(shipStats(s).cells).toHaveLength(61);
  });

  it('refuses a part with none in the tray, a second capsule, and a part the power cannot feed', () => {
    expect(addPart(stocked({}), 'plate', { col: C + 1, row: R })).toEqual({ ok: false, reason: 'no-stock' });
    const nose = ok(addPart(stocked({ capsule: 2 }), 'capsule', { col: C, row: R - 1 }));
    expect(addPart(nose, 'capsule', { col: C, row: R - 3 })).toEqual({ ok: false, reason: 'no-room' });
    let s = stocked({ shield: 3 });
    s = ok(addPart(s, 'shield', { col: C - 1, row: R }));
    s = ok(addPart(s, 'shield', { col: C + 1, row: R }));
    expect(powerShort(s, 'shield')).toBe(true);
    expect(powerShort(s, 'plate')).toBe(false);
    expect(addPart(s, 'shield', { col: C, row: R + 1 })).toEqual({ ok: false, reason: 'power' });
  });

  it('moves a part to where it is dropped, snapped beside the rest of the ship', () => {
    let s = stocked({ laser: 1, plate: 1 });
    s = ok(addPart(s, 'laser', { col: C + 1, row: R }));
    s = ok(addPart(s, 'plate', { col: C - 1, row: R }));
    const moved = ok(movePart(s, { col: C + 1, row: R }, { col: C, row: R - 4 }));
    expect(moved.modules).toContainEqual({ id: 'laser', col: C, row: R - 1 });
    expect(moved.modules).toHaveLength(2);
    expect(moved.stock.laser).toBe(0);
    const stay = movePart(s, { col: C + 1, row: R }, { col: C + 1.2, row: R });
    expect(stay).toEqual({ ok: true, ship: s, fell: 0 });
  });

  it('takes a part off into the tray, and whatever hung only on it falls off too', () => {
    let s = stocked({ plate: 3 });
    for (let i = 0; i < 3; i++) s = ok(addPart(s, 'plate', { col: C + 9, row: R }));
    const r = takeOff(s, { col: C + 1, row: R });
    expect(r).toMatchObject({ ok: true, fell: 2 });
    expect(ok(r).modules).toEqual([]);
    expect(ok(r).stock.plate).toBe(3);
    expect(takeOff(s, { col: C, row: R })).toEqual({ ok: false, reason: 'no-room' }); // never the core
  });

  it('lets a moved part take what hung on it along only if it stays connected, else that falls off', () => {
    let s = stocked({ plate: 2 });
    s = ok(addPart(s, 'plate', { col: C + 1, row: R }));
    s = ok(addPart(s, 'plate', { col: C + 2, row: R }));
    const r = movePart(s, { col: C + 1, row: R }, { col: C - 3, row: R });
    expect(r).toMatchObject({ ok: true, fell: 1 });
    expect(ok(r).modules).toEqual([{ id: 'plate', col: C - 1, row: R }]);
    expect(ok(r).stock.plate).toBe(1);
  });

  it('keeps a reactor on when the other parts need its power, also when it would only fall off', () => {
    let s = stocked({ reactor: 1, plate: 1, shield: 4 });
    s = ok(addPart(s, 'plate', { col: C + 1, row: R }));
    s = ok(addPart(s, 'reactor', { col: C + 2, row: R }));
    for (const at of [{ col: C - 1, row: R }, { col: C, row: R - 1 }, { col: C, row: R + 1 }, { col: C - 1, row: R - 1 }]) s = ok(addPart(s, 'shield', at));
    expect(shipStats(s).power).toBe(0);
    expect(takeOff(s, { col: C + 2, row: R })).toEqual({ ok: false, reason: 'power' });
    expect(takeOff(s, { col: C + 1, row: R })).toEqual({ ok: false, reason: 'power' });
    expect(movePart(s, { col: C + 1, row: R }, { col: C - 2, row: R })).toEqual({ ok: false, reason: 'power' });
  });

  it('takes the starter ship apart and puts it back together', () => {
    let s = freshShip();
    for (const m of [...s.modules]) s = ok(takeOff(s, m));
    expect(s.modules).toEqual([]);
    expect(s.stock).toMatchObject({ laser: 2, engine: 1 });
    s = ok(addPart(s, 'laser', { col: C - 1, row: R }));
    s = ok(addPart(s, 'laser', { col: C + 1, row: R }));
    s = ok(addPart(s, 'engine', { col: C, row: R + 1 }));
    expect(shipStats(s)).toEqual(shipStats(freshShip()));
  });
});
