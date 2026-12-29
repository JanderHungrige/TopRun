import { describe, expect, it } from 'vitest';
import { isOpen } from '../../src/game/rts/flow';
import { addUnit } from '../../src/game/rts/match';
import { issue } from '../../src/game/rts/match-orders';
import { canPlace } from '../../src/game/rts/match-sites';
import { kindAt, sightAt } from '../../src/game/rts/terrain';
import { hill, run } from './rts-terrain-kit';

// Height terrain (doc 184): cliffs, ramps, canyons, rivers, fords and bridges as cells, and what they do to moving and
// building.

describe('Height terrain: the ground (doc 184)', () => {
  it('a plateau’s edge cells are cliff and blocked, its ramp open; canyon and river blocked, ford and bridge open', () => {
    const m = hill();
    const g = m.ground;
    const at = (x: number, y: number): string => kindAt(g, m.cells, x, y);
    expect([at(4, 4), at(8, 4), at(15, 8), at(8, 15)]).toEqual(['cliff', 'cliff', 'cliff', 'cliff']);
    expect([at(8, 8), at(10, 15), at(21, 5), at(21, 13), at(1, 27), at(6, 27), at(2, 2)]).toEqual(
      ['open', 'ramp', 'canyon', 'bridge', 'river', 'ford', 'open'],
    );
    for (const [x, y] of [[4, 4], [8, 15], [21, 5], [1, 27]] as const) expect(isOpen(m.grid, x, y)).toBe(false);
    for (const [x, y] of [[10, 15], [21, 13], [6, 27], [8, 8]] as const) expect(isOpen(m.grid, x, y)).toBe(true);
  });

  it('the top counts as level 1 for sight, its cliff and ramp as 0', () => {
    const m = hill();
    expect([sightAt(m.ground, m.cells, 8.5, 8.5), sightAt(m.ground, m.cells, 10.5, 15.5), sightAt(m.ground, m.cells, 8.5, 15.5)]).toEqual([1, 0, 0]);
  });

  it('building: on the top and the low ground yes; on a ramp, a ford or a bridge no', () => {
    const m = hill();
    expect(canPlace(m, 0, 'generator', 7, 7)).toBe(true);
    expect(canPlace(m, 0, 'generator', 10, 19)).toBe(true);
    expect(canPlace(m, 0, 'wall', 10, 15)).toBe(false);
    expect(canPlace(m, 0, 'wall', 6, 27)).toBe(false);
    expect(canPlace(m, 0, 'wall', 21, 13)).toBe(false);
    expect(canPlace(m, 0, 'wall', 8, 15)).toBe(false);
  });

  it('a ground unit climbs the plateau by its ramp only; a flier crosses the cliff', () => {
    const m = hill(false);
    const r = addUnit(m, 0, 'rifleman', 4.5, 20.5);
    const gun = addUnit(m, 0, 'gunship', 4.5, 20.5);
    expect(issue(m, 0, { type: 'move', ids: [r.id], x: 7.5, y: 8.5 })).toBeNull();
    expect(issue(m, 0, { type: 'move', ids: [gun.id], x: 7.5, y: 8.5 })).toBeNull();
    const rows: number[] = [];
    let flierOverCliff = false;
    for (let i = 0; i < 30 * 20; i++) {
      run(m, 0.05);
      if (Math.floor(r.y) === 15) rows.push(Math.floor(r.x));
      if (kindAt(m.ground, m.cells, gun.x, gun.y) === 'cliff') flierOverCliff = true;
    }
    expect(Math.hypot(r.x - 7.5, r.y - 8.5)).toBeLessThan(1.5);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((x) => x >= 9 && x <= 11)).toBe(true);
    expect(flierOverCliff).toBe(true);
  });

  it('a ford halves a ground unit’s pace', () => {
    const pace = (y: number): number => {
      const m = hill(false);
      const r = addUnit(m, 0, 'rifleman', 6.5, y);
      issue(m, 0, { type: 'move', ids: [r.id], x: 6.5, y: y + 6 });
      run(m, 1);
      const y0 = r.y;
      run(m, 0.5);
      return r.y - y0;
    };
    const open = pace(17.5);
    const ford = pace(25.2);
    expect(ford).toBeGreaterThan(open * 0.4);
    expect(ford).toBeLessThan(open * 0.6);
  });
});
