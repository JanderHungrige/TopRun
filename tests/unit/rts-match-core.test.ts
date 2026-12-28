import { describe, expect, it } from 'vitest';
import { BUILDINGS, UNITS, type Side } from '../../src/data/rts/match-kinds';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { isOpen } from '../../src/game/rts/flow';
import { addBuilding, addUnit, makeMatch, type Building, type Match } from '../../src/game/rts/match';
import { supply } from '../../src/game/rts/match-power';
import { issue } from '../../src/game/rts/match-orders';
import { stepMatch, tickMatch } from '../../src/game/rts/match-step';

// The match core (docs 123, 167): start, mining, building, production, power, orders, movement, determinism, win and loss.
// The commander mines with crawlers and builds with a pioneer team (kind `engineer`) since doc 167.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20; i++) stepMatch(m);
};
const main = (m: Match, side: Side): Building => {
  const b = m.buildings.find((x) => x.side === side && x.kind === (side === 0 ? 'hq' : 'hive'));
  if (!b) throw new Error('no main building');
  return b;
};
const workers = (m: Match, side: Side): number[] => m.units.filter((u) => u.side === side && u.kind !== 'engineer').map((u) => u.id);
const pioneer = (m: Match): number => m.units.find((u) => u.side === 0 && u.kind === 'engineer')?.id ?? 0;
const nearestPatch = (m: Match, x: number, y: number): number => {
  const p = [...m.patches].sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  if (!p) throw new Error('no patch');
  return p.id;
};

describe('Match core: the start (doc 123)', () => {
  it('opens with both bases, four crawlers and a pioneer team against five drones, 200 minerals and supply 5/10', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    expect(m.buildings.map((b) => [b.kind, b.cx, b.cy, b.done])).toEqual([['hq', 8, 51, true], ['hive', 53, 10, true]]);
    expect(m.units.filter((u) => u.kind === 'crawler')).toHaveLength(4);
    expect(m.units.filter((u) => u.kind === 'engineer')).toHaveLength(1);
    expect(m.units.filter((u) => u.kind === 'drone')).toHaveLength(5);
    expect(m.minerals).toEqual([200, 200]);
    expect([supply(m, 0), supply(m, 1)]).toEqual([{ used: 5, cap: 10 }, { used: 5, cap: 10 }]);
    expect(m.patches).toHaveLength(28);
    for (const u of m.units) expect(isOpen(m.grid, Math.floor(u.x), Math.floor(u.y))).toBe(true);
  });
});

describe('Match core: mining (doc 123)', () => {
  it('brings 10 minerals a trip, and twelve crawlers on eight patches earn 500–900 a minute', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    const hq = main(m, 0);
    const [first] = workers(m, 0);
    issue(m, 0, { type: 'gather', ids: [first ?? 0], patch: nearestPatch(m, hq.x, hq.y) });
    run(m, 12);
    expect(m.minerals[0]).toBeGreaterThanOrEqual(210);
    for (let i = 0; i < 8; i++) addUnit(m, 0, 'crawler', hq.x - 2.1, hq.y + 2);
    issue(m, 0, { type: 'gather', ids: workers(m, 0), patch: nearestPatch(m, hq.x, hq.y) });
    run(m, 20);
    const before = m.minerals[0];
    run(m, 60);
    expect(m.minerals[0] - before).toBeGreaterThan(500);
    expect(m.minerals[0] - before).toBeLessThan(900);
  });

  it('a depleted patch opens its cell and its workers move on', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    const hq = main(m, 0);
    const id = nearestPatch(m, hq.x, hq.y);
    const p = m.patches.find((q) => q.id === id);
    if (!p) throw new Error('no patch');
    p.amount = 10;
    issue(m, 0, { type: 'gather', ids: workers(m, 0).slice(0, 2), patch: id });
    run(m, 30);
    expect(m.patches.some((q) => q.id === id)).toBe(false);
    expect(isOpen(m.grid, p.cx, p.cy)).toBe(true);
    expect(m.minerals[0]).toBeGreaterThan(215);
  });
});

describe('Match core: building and training (doc 123)', () => {
  it('quarters cost 100, grow only while a pioneer team is there, then give 8 supply', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    const e1 = pioneer(m);
    expect(issue(m, 0, { type: 'build', id: e1 ?? 0, kind: 'quarters', cx: 14, cy: 50 })).toBeNull();
    expect(m.minerals[0]).toBe(100);
    run(m, 6);
    const site = m.buildings.find((b) => b.kind === 'quarters');
    expect(site?.done).toBe(false);
    issue(m, 0, { type: 'move', ids: [e1 ?? 0], x: 20, y: 56 });
    const at = site?.progress ?? 0;
    run(m, 5);
    expect(site?.progress).toBeCloseTo(at, 2);
    issue(m, 0, { type: 'resume', ids: [e1 ?? 0], site: site?.id ?? 0 });
    run(m, BUILDINGS.quarters.time + 6);
    expect(site?.done).toBe(true);
    expect(supply(m, 0).cap).toBe(18);
  });

  it('refuses sites on rocks and patches, and pays back a site that never started', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    const e1 = pioneer(m);
    expect(issue(m, 0, { type: 'build', id: e1 ?? 0, kind: 'generator', cx: 6, cy: 30 })).toBe('place');
    expect(issue(m, 0, { type: 'build', id: e1 ?? 0, kind: 'generator', cx: 3, cy: 50 })).toBe('place');
    expect(issue(m, 0, { type: 'build', id: e1 ?? 0, kind: 'hq', cx: 14, cy: 48 })).toBe('cost');
    issue(m, 0, { type: 'build', id: e1 ?? 0, kind: 'generator', cx: 30, cy: 50 });
    issue(m, 0, { type: 'stop', ids: [e1 ?? 0] });
    expect(m.minerals[0]).toBe(200);
  });

  it('a drone becomes its nest, which grows by itself', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    const [d1] = workers(m, 1);
    m.minerals[1] = 400;
    expect(issue(m, 1, { type: 'build', id: d1 ?? 0, kind: 'nest', cx: 48, cy: 14 })).toBeNull();
    run(m, 8);
    expect(m.units.some((u) => u.id === d1)).toBe(false);
    run(m, BUILDINGS.nest.time);
    expect(m.buildings.find((b) => b.kind === 'nest')?.done).toBe(true);
    expect(supply(m, 1).cap).toBe(18);
  });

  it('trains at most five, pays back a cancel, waits for supply and walks to the rally point', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    const hq = main(m, 0);
    m.minerals[0] = 1000;
    for (let i = 0; i < 5; i++) expect(issue(m, 0, { type: 'train', id: hq.id, kind: 'crawler' })).toBeNull();
    expect(issue(m, 0, { type: 'train', id: hq.id, kind: 'crawler' })).toBe('queue');
    expect(issue(m, 0, { type: 'train', id: hq.id, kind: 'tank' })).toBe('kind');
    issue(m, 0, { type: 'cancel', id: hq.id });
    expect(m.minerals[0]).toBe(800);
    issue(m, 0, { type: 'rally', id: hq.id, x: 16, y: 48, patch: 0 });
    run(m, UNITS.crawler.time * 4 + 10);
    expect(m.units.filter((u) => u.kind === 'crawler')).toHaveLength(8);
    const fresh = m.units.filter((u) => u.kind === 'crawler').slice(4);
    for (const u of fresh) expect(Math.hypot(u.x - 16, u.y - 48)).toBeLessThan(2.5);
    issue(m, 0, { type: 'train', id: hq.id, kind: 'crawler' });
    issue(m, 0, { type: 'train', id: hq.id, kind: 'crawler' });
    run(m, UNITS.crawler.time * 2 + 1);
    expect(supply(m, 0)).toEqual({ used: 10, cap: 10 });
    expect(m.events.filter((e) => e.type === 'supply')).toHaveLength(1);
  });

  it("ignores orders for the other side's things", () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    const hive = main(m, 1);
    expect(issue(m, 0, { type: 'train', id: hive.id, kind: 'drone' })).toBe('kind');
    const drone = m.units.find((u) => u.side === 1);
    issue(m, 0, { type: 'move', ids: [drone?.id ?? 0], x: 30, y: 30 });
    expect(drone?.order.type).toBe('idle');
  });
});

describe('Match core: movement (doc 123)', () => {
  it('a group reaches its slots without overlapping, and units under a new building step out', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    const ids = Array.from({ length: 12 }, (_, i) => addUnit(m, 0, 'tank', 14 + (i % 4), 44 + Math.floor(i / 4)).id);
    issue(m, 0, { type: 'move', ids, x: 32, y: 40 });
    run(m, 30);
    const tanks = m.units.filter((u) => u.kind === 'tank');
    for (const t of tanks) expect(Math.hypot(t.x - 32, t.y - 40)).toBeLessThan(5);
    for (const a of tanks) for (const b of tanks) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(0.9);
    const u = addUnit(m, 0, 'rifleman', 41, 41);
    addBuilding(m, 0, 'barracks', 40, 40, true);
    stepMatch(m);
    expect(isOpen(m.grid, Math.floor(u.x), Math.floor(u.y))).toBe(true);
  });
});

describe('Match core: determinism, win and loss (doc 123)', () => {
  const play = (): string => {
    const m = makeMatch(SKIRMISH_MAP, 7);
    const hq = main(m, 0);
    issue(m, 0, { type: 'gather', ids: workers(m, 0), patch: nearestPatch(m, hq.x, hq.y) });
    issue(m, 1, { type: 'gather', ids: workers(m, 1), patch: nearestPatch(m, 54, 11) });
    issue(m, 0, { type: 'train', id: hq.id, kind: 'engineer' });
    run(m, 100);
    return JSON.stringify([m.minerals, m.units.map((u) => [u.id, u.x.toFixed(6), u.y.toFixed(6), u.order.type])]);
  };

  it('plays the same 2 000 ticks the same way', () => {
    expect(play()).toBe(play());
  });

  it("is won when the hive falls and lost when the commander's last HQ falls", () => {
    const won = makeMatch(SKIRMISH_MAP, 1);
    main(won, 1).hp = 0;
    stepMatch(won);
    expect(won.result).toBe('won');
    expect(isOpen(won.grid, 54, 11)).toBe(true);
    const lost = makeMatch(SKIRMISH_MAP, 1);
    main(lost, 0).hp = 0;
    stepMatch(lost);
    expect(lost.result).toBe('lost');
  });

  it('starts every tick with no events, so the scene sees each shot and death once', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    addUnit(m, 0, 'rifleman', 30, 30);
    addUnit(m, 1, 'warrior', 31, 30);
    let seen = 0;
    for (let i = 0; i < 200; i++) {
      tickMatch(m, []);
      seen += m.events.filter((e) => e.type === 'shot').length;
      expect(m.events.every((e) => e.type !== 'shot' || e.x0 !== undefined)).toBe(true);
    }
    expect(seen).toBeGreaterThan(5);
    expect(m.events.length).toBeLessThan(10);
  });
});
