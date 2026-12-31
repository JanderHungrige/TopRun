import { describe, expect, it } from 'vitest';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { UNITS } from '../../src/data/rts/match-kinds';
import { addBuilding, addUnit, makeMatch, type Building, type Match } from '../../src/game/rts/match';
import { coverOf } from '../../src/game/rts/match-combat';
import { refreshCover } from '../../src/game/rts/match-defence';
import { intentAt } from '../../src/game/rts/match-intent';
import { issue } from '../../src/game/rts/match-orders';
import { stepMatch } from '../../src/game/rts/match-step';
import { DUG_COVER, dugIn, trenchNear } from '../../src/game/rts/trench-duty';
import { BANK, dugSpots, DugFigures, LEAN, standAt } from '../../src/render/rts/trench-figures';
import { dugAct, FLOOR_SINK, STEP_SINK } from '../../src/render/rts/dug-poses';
import { panelButtons } from '../../src/scenes/rts/match-panel';

// Infantry holding a trench (doc 252).

const plain = { attack: false, command: false };
const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20; i++) stepMatch(m);
};

/** A trench of three cells running east–west at (30…32, 46), open ground round it. */
function setup(): { m: Match; cells: Building[] } {
  const m = makeMatch(SKIRMISH_MAP, 1, { fog: false });
  m.units = m.units.filter((u) => u.side === 0);
  const cells = [30, 31, 32].map((cx) => addBuilding(m, 0, 'trench', cx, 46, true));
  refreshCover(m);
  return { m, cells };
}
const cell = (cells: readonly Building[], i: number): Building => {
  const b = cells[i];
  if (!b) throw new Error('cell');
  return b;
};

describe('RTS trench duty (doc 252)', () => {
  it('a tap on a trench sends infantry in, a squad to a cell, the rest behind it', () => {
    const { m, cells } = setup();
    const squads = [0, 1, 2, 3].map((i) => addUnit(m, 0, 'rifleman', 29 + i, 49));
    const ids = squads.map((u) => u.id);
    const mid = cell(cells, 1);
    const tap = intentAt(m, 0, ids, mid.x, mid.y, plain);
    expect(tap).toEqual({ type: 'order', command: { type: 'man', ids, trench: mid.id } });
    if (tap.type === 'order') expect(issue(m, 0, tap.command)).toBeNull();
    run(m, 6);
    const held = squads.map((u) => dugIn(m, u)?.id).filter((id) => id !== undefined);
    expect(new Set(held).size).toBe(3);
    expect(squads.filter((u) => !dugIn(m, u))).toHaveLength(1);
  });

  it('vehicles still drive over a trench, and nobody but infantry is sent in', () => {
    const { m, cells } = setup();
    const tank = addUnit(m, 0, 'tank', 31, 49);
    const at = cell(cells, 0);
    expect(intentAt(m, 0, [tank.id], at.x, at.y, plain)).toMatchObject({ command: { type: 'move' } });
    expect(issue(m, 0, { type: 'man', ids: [tank.id], trench: at.id })).toBe('kind');
    expect(trenchNear(m, [tank])).toBeNull();
  });

  it('holds the trench: shoots what comes in range, never runs after it, and takes less than in the open', () => {
    const { m, cells } = setup();
    const u = addUnit(m, 0, 'rifleman', 31.5, 47.5);
    const at = cell(cells, 1);
    issue(m, 0, { type: 'man', ids: [u.id], trench: at.id });
    run(m, 3);
    const w = UNITS.rifleman.weapon;
    expect(coverOf(m, { ...w, range: 5 }, u)).toBe(DUG_COVER);
    const foe = addUnit(m, 1, 'warrior', at.x, at.y - UNITS.rifleman.weapon.range - 3);
    foe.order = { type: 'stop' };
    run(m, 4);
    expect([u.x, u.y, foe.hp]).toEqual([at.x, at.y, UNITS.warrior.hp]);
    foe.y = foe.py = at.y - 3;
    run(m, 2);
    expect(foe.hp).toBeLessThan(UNITS.warrior.hp);
    expect(dugIn(m, u)?.id).toBe(at.id);
  });

  it('climbs out on the button, stays on STOP, and leaves for any other order', () => {
    const { m, cells } = setup();
    const u = addUnit(m, 0, 'rifleman', 31.5, 47.5);
    expect(panelButtons(m, [u.id], { type: 'normal' }).map((b) => b.id)).toContain('man');
    issue(m, 0, { type: 'man', ids: [u.id], trench: cell(cells, 1).id });
    run(m, 3);
    const ids = panelButtons(m, [u.id], { type: 'normal' }).map((b) => b.id);
    expect(ids).toContain('climb');
    expect(ids).not.toContain('man');
    issue(m, 0, { type: 'stop', ids: [u.id] });
    expect(u.order.type).toBe('man');
    issue(m, 0, { type: 'climb', ids: [u.id] });
    run(m, 4);
    expect(dugIn(m, u)).toBeNull();
    expect(m.cover[Math.floor(u.y) * m.cells + Math.floor(u.x)]).not.toBe(0.5);
    issue(m, 0, { type: 'man', ids: [u.id], trench: cell(cells, 1).id });
    run(m, 4);
    issue(m, 0, { type: 'move', ids: [u.id], x: 34, y: 52 });
    run(m, 4);
    expect(u.y).toBeGreaterThan(48);
  });
});

describe('RTS figures in a trench (doc 252)', () => {
  it('line up along the channel, the near bank before them unless it runs toward the camera', () => {
    expect([0, 1, 2].map((i) => standAt(10, i, 3))).toEqual([{ x: -0.4, y: 0, hid: true }, { x: 0, y: 0, hid: true }, { x: 0.4, y: 0, hid: true }]);
    expect(standAt(5, 2, 3)).toMatchObject({ x: 0, y: 0.4, hid: false });
    expect(standAt(6, 0, 3)).toMatchObject({ x: 0.4, hid: true });
  });

  it('climb down and up again', () => {
    const { m, cells } = setup();
    const u = addUnit(m, 0, 'rifleman', 31.5, 46.5);
    const dug = new DugFigures();
    dug.update(m);
    expect(dug.of(u.id)).toBeNull();
    u.order = { type: 'man', trench: cell(cells, 1).id };
    m.time += 1;
    dug.update(m);
    expect(dug.of(u.id)).toEqual({ x: 31.5, y: 46.5, mask: 10, down: 1 });
    const d = dug.of(u.id);
    if (d) for (const s of dugSpots(u, u.x, u.y, 0, d)) {
      expect(Math.abs(s.y - 46.5)).toBeLessThanOrEqual(LEAN);
      expect(s).toMatchObject({ bank: 46.5 + BANK, pose: expect.any(String) as string });
    }
    u.order = { type: 'idle' };
    m.time += 0.1;
    dug.update(m);
    expect(dug.of(u.id)?.down).toBeLessThan(1);
    m.time += 1;
    dug.update(m);
    expect(dug.of(u.id)).toBeNull();
  });
});

describe('RTS what soldiers do in a trench (doc 256)', () => {
  const at = (over: Partial<Parameters<typeof dugAct>[0]>, slot = 0, time = 0): ReturnType<typeof dugAct> =>
    dugAct({ id: 7, kind: 'rifleman', target: 0, cooldown: 0, heals: 0, ...over }, slot, time);
  const clock = Array.from({ length: 340 }, (_, i) => i / 10);

  it('fires standing on the step, and a slow gun is loaded down on the floor before the next shot', () => {
    const c = UNITS.sniper.weapon.cooldown;
    const sniper = (cooldown: number): ReturnType<typeof dugAct> => at({ kind: 'sniper', target: 9, cooldown });
    expect(sniper(c - 0.05)).toEqual({ pose: 'fire', sink: STEP_SINK });
    expect(sniper(c / 2)).toEqual({ pose: 'load', sink: FLOOR_SINK });
    expect(sniper(0.1)).toEqual({ pose: 'aim', sink: STEP_SINK });
    expect(sniper(0)).toEqual({ pose: 'aim', sink: STEP_SINK });
  });

  it('a squad never ducks all at once while it has a target, and each ducks now and then', () => {
    const seen = clock.map((t) => [0, 1, 2, 3, 4].map((slot) => at({ target: 9 }, slot, t).pose));
    for (const poses of seen) expect(poses.filter((p) => p === 'aim').length).toBeGreaterThanOrEqual(2);
    for (const slot of [0, 1, 2, 3, 4]) expect(seen.some((p) => p[slot] === 'load')).toBe(true);
  });

  it('with nothing in sight somebody keeps a lookout while others rest or see to their guns', () => {
    const seen = clock.map((t) => [0, 1, 2, 3, 4].map((slot) => at({}, slot, t).pose));
    for (const poses of seen) expect(poses).toContain('aim');
    const all = new Set(seen.flat());
    expect([...all].sort()).toEqual(['aim', 'load', 'rest']);
  });

  it('rises and sinks smoothly', () => {
    const fine = Array.from({ length: 4000 }, (_, i) => at({}, 1, i / 60).sink);
    fine.reduce((a, b) => {
      expect(Math.abs(a - b)).toBeLessThan(0.02);
      return b;
    });
  });
});
