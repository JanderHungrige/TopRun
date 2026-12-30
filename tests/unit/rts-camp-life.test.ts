import { describe, expect, it } from 'vitest';
import { CLUTTER, CLUTTER_SHEET, LEFT_ABOUT, BETWEEN, type ClutterKind } from '../../src/data/rts/camp-clutter';
import { MAPS } from '../../src/data/rts/maps';
import { FADE_IN, GROW, MOST, newCamp, pieceAlpha, roomFor, stepCamp, wallGap, wanted, type CampLife } from '../../src/game/rts/camp-life';
import { campSteps, newWays, wayAt, waysOf } from '../../src/game/rts/camp-ways';
import { GroundWear } from '../../src/game/rts/ground-wear';
import { addBuilding, addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { frameIndex, parseSheet } from '../../src/render/rts/sheet';
import { existsSync, readFileSync } from 'node:fs';

// The camp that grows (doc 239): clutter gathers where buildings stand together, keeps out of the way and gives way;
// ways wear in between the doors. None of it touches the match.

const open = (): Match => makeMatch(MAPS.dunes, 7);

function camp(m: Match): void {
  const hq = m.buildings.find((b) => b.side === 0 && b.kind === 'hq');
  if (!hq) throw new Error('no HQ');
  for (const [kind, dx, dy] of [['barracks', 5, -4], ['depot', 9, -4], ['generator', 5, 1], ['quarters', 9, 1]] as const) addBuilding(m, 0, kind, hq.cx + dx, hq.cy + dy, true);
}

function run(m: Match, c: CampLife, wear: GroundWear, seconds: number): void {
  const end = m.time + seconds;
  while (m.time < end) {
    m.time += 0.05;
    stepCamp(m, c, wear);
  }
}

const standing = (c: CampLife): CampLife['pieces'] => c.pieces.filter((p) => p.gone === Infinity);

describe('camp life (doc 239)', () => {
  it('has a picture for every piece, and pieces for every kind that leaves something about', () => {
    const file = `src/assets/rts/${CLUTTER_SHEET}.json`;
    expect(existsSync(file)).toBe(true);
    const sheet = parseSheet(JSON.parse(readFileSync(file, 'utf8')));
    for (const k of Object.keys(CLUTTER) as ClutterKind[]) expect(frameIndex(sheet, k), k).toBeGreaterThanOrEqual(0);
    for (const list of Object.values(LEFT_ABOUT)) expect(new Set(list).size).toBeGreaterThanOrEqual(5);
    expect(new Set(BETWEEN).size).toBe(BETWEEN.length);
  });

  it('gathers more where buildings stand together, slowly, and never past its measure', () => {
    const lone = open();
    const m = open();
    camp(m);
    const wear = new GroundWear(m.cells);
    const [a, b] = [newCamp(), newCamp()];
    run(lone, a, wear, 1);
    run(m, b, wear, 1);
    const early = standing(b).length;
    run(lone, a, wear, GROW * 12);
    run(m, b, wear, GROW * 12);
    expect(standing(a).length).toBeLessThanOrEqual(wanted(0));
    expect(standing(b).length).toBeGreaterThan(early + 5);
    const homes = new Map<number, number>();
    for (const p of standing(b)) homes.set(p.home, (homes.get(p.home) ?? 0) + 1);
    for (const n of homes.values()) expect(n).toBeLessThanOrEqual(MOST);
  });

  it('stands clear of walls, of each other and of worn ways', () => {
    const m = open();
    camp(m);
    const wear = new GroundWear(m.cells);
    const c = newCamp();
    run(m, c, wear, GROW * 10);
    const all = standing(c);
    for (const p of all) {
      const r = CLUTTER[p.kind];
      for (const [dx, dy] of [[-r, -r], [r, -r], [-r, r], [r, r]] as const) expect(m.grid.blocked[Math.floor(p.y + dy) * m.cells + Math.floor(p.x + dx)]).toBe(0);
      for (const o of all) if (o !== p) expect(Math.hypot(o.x - p.x, o.y - p.y)).toBeGreaterThan(CLUTTER[p.kind] + CLUTTER[o.kind]);
    }
    const spot = { x: 20.5, y: 20.5 };
    const free = newCamp();
    m.units = [];
    const clear = roomFor(m, free, wear, spot.x, spot.y, 0.2);
    for (let i = 0; i < 60; i++) wear.press(spot.x, spot.y, 1);
    expect([clear, roomFor(m, free, wear, spot.x, spot.y, 0.2)]).toEqual([true, false]);
  });

  it('gives way to a unit that comes through and to a new building, and goes with its home', () => {
    const m = open();
    camp(m);
    const wear = new GroundWear(m.cells);
    const c = newCamp();
    run(m, c, wear, GROW * 6);
    const [first, second] = standing(c);
    if (!first || !second) throw new Error('no clutter');
    addUnit(m, 0, 'tank', first.x, first.y);
    run(m, c, wear, 1);
    expect(first.gone).toBeLessThan(Infinity);
    expect(roomFor(m, c, wear, first.x, first.y, 0.1)).toBe(false);
    m.grid.blocked[Math.floor(second.y) * m.cells + Math.floor(second.x)] = 1;
    run(m, c, wear, 1);
    expect(second.gone).toBeLessThan(Infinity);
    const left = standing(c)[0];
    if (!left) throw new Error('nothing left');
    m.byId.delete(left.home);
    m.buildings = m.buildings.filter((b) => b.id !== left.home);
    run(m, c, wear, 1);
    expect(standing(c).some((p) => p.home === left.home)).toBe(false);
  });

  it('is the same every time and leaves the match alone', () => {
    const make = (): [Match, CampLife] => {
      const m = open();
      camp(m);
      const c = newCamp();
      const wear = new GroundWear(m.cells);
      const ways = newWays();
      for (let i = 0; i < 2000; i++) {
        m.time += 0.05;
        stepCamp(m, c, wear);
        for (const p of campSteps(m, ways)) wear.press(p.x, p.y, p.weight);
      }
      return [m, c];
    };
    const [m, a] = make();
    const [, b] = make();
    expect(a.pieces).toEqual(b.pieces);
    const untouched = open();
    camp(untouched);
    expect(m.rng.next()).toBe(untouched.rng.next());
    expect([m.minerals, m.units.length, m.nextId]).toEqual([untouched.minerals, untouched.units.length, untouched.nextId]);
  });

  it('furnishes a match taken up again at once, and fades pieces in and out', () => {
    const m = open();
    camp(m);
    m.time = 900;
    const c = newCamp();
    stepCamp(m, c, new GroundWear(m.cells));
    expect(standing(c).length).toBeGreaterThan(12);
    expect(pieceAlpha({ kind: 'crate', x: 0, y: 0, home: 1, born: 10, gone: Infinity }, 10 + FADE_IN / 2)).toBeCloseTo(0.5);
    expect(pieceAlpha({ kind: 'crate', x: 0, y: 0, home: 1, born: 0, gone: 20 }, 21)).toBe(0);
  });

  it('wears ways between neighbouring doors, never through a wall', () => {
    const m = open();
    camp(m);
    const list = waysOf(m);
    expect(list.length).toBeGreaterThanOrEqual(3);
    for (const w of list) {
      for (let i = 0; i <= 20; i++) {
        const p = wayAt(w, i / 20);
        expect(m.grid.blocked[Math.floor(p.y) * m.cells + Math.floor(p.x)]).toBe(0);
      }
    }
    const ways = newWays();
    const wear = new GroundWear(m.cells);
    for (let i = 0; i < 1200 * 4; i++) {
      m.time += 0.05;
      for (const p of campSteps(m, ways)) wear.press(p.x, p.y, p.weight);
    }
    const w = list[0];
    if (!w) throw new Error('no way');
    const mid = wayAt(w, 0.5);
    expect(wear.at(mid.x, mid.y)).toBeGreaterThan(0.05);
  });

  it('measures the gap between walls, not middles', () => {
    const m = open();
    const a = addBuilding(m, 0, 'quarters', 10, 10, true);
    const b = addBuilding(m, 0, 'quarters', 15, 10, true);
    expect(wallGap(a, b)).toBe(3);
  });
});
