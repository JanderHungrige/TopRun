import { describe, expect, it } from 'vitest';
import { MAP_IDS, MAPS, mapFrom } from '../../src/data/rts/maps';
import type { MatchMap } from '../../src/data/rts/match-map';
import { BOT_STEADY, commanderBot } from '../../src/game/rts/bot-commander';
import { flowField } from '../../src/game/rts/flow';
import { makeMatch } from '../../src/game/rts/match';
import { tickMatch } from '../../src/game/rts/match-step';
import { enemyBrain } from '../../src/game/rts/enemy-brain';

// The map table and the salt pan (doc 165): fair, open and playable.

const key = (xs: readonly (readonly number[])[]): string[] => xs.map((x) => x.join(',')).sort();

/** Rocks, patches and vents; heaps too where `heaps` (the dunes' heaps lie mostly by the Warpacks, doc 157). */
function turnedAboutMiddle(map: MatchMap, heaps: boolean): void {
  const n = map.cells;
  const rocks = map.rocks.map((r) => [...r]);
  expect(key(rocks)).toEqual(key(rocks.map(([x0, y0, x1, y1]) => [n - 1 - x1!, n - 1 - y1!, n - 1 - x0!, n - 1 - y0!])));
  const patches = map.patches.map((p) => [p.cx, p.cy, p.amount]);
  expect(key(patches)).toEqual(key(patches.map(([x, y, a]) => [n - 1 - x!, n - 1 - y!, a!])));
  const vents = map.vents.map((v) => [v.cx, v.cy]);
  expect(key(vents)).toEqual(key(vents.map(([x, y]) => [n - 2 - x!, n - 2 - y!])));
  if (!heaps) return;
  const spots = (map.heaps ?? []).map((h) => [h.x, h.y, h.amount]);
  expect(spots.length).toBeGreaterThan(0);
  expect(key(spots)).toEqual(key(spots.map(([x, y, a]) => [n - x!, n - y!, a!])));
}

describe('maps (doc 165)', () => {
  it('holds the dunes, the salt pan, the campaign maps (doc 174) and the mesas (doc 187), read from a URL parameter', () => {
    expect(MAP_IDS).toEqual(['dunes', 'saltpan', 'landing', 'pass', 'vents', 'flats', 'mesas', 'canopy', 'firebreak', 'delta', 'hollow', 'stilts', 'heart',
      'longgrass', 'cutoff', 'granary', 'deadline', 'cause', 'horizon',
      'snowfall', 'firelight', 'boiler', 'thinice', 'hatchery', 'sunwell', 'laststove']);
    expect(MAPS.mesas.family).toBe('swarm');
    expect(mapFrom('pass')).toBe('pass');
    expect(MAPS.saltpan.family).toBe('steward');
    expect(MAPS.dunes.family).toBeUndefined();
    expect(mapFrom('saltpan')).toBe('saltpan');
    expect(mapFrom('nonsense')).toBe('dunes');
    expect(mapFrom(null)).toBe('dunes');
  });

  it('the three skirmish maps are turned about their middle', () => {
    turnedAboutMiddle(MAPS.dunes, false);
    turnedAboutMiddle(MAPS.saltpan, true);
    turnedAboutMiddle(MAPS.mesas, true);
  });

  it('on the salt pan both starts stand free and reach every patch, vent and each other', () => {
    const m = makeMatch(MAPS.saltpan, 1);
    expect(m.family).toBe('steward');
    expect(m.map).toBe('saltpan');
    const [hq, beacon] = [m.buildings[0]!, m.buildings[1]!];
    expect([hq.kind, beacon.kind]).toEqual(['hq', 'beacon']);
    for (const home of [hq, beacon]) {
      const f = flowField(m.grid, home.x, home.y + 2.5);
      const reached = (x: number, y: number): boolean =>
        [[0, -1], [0, 2], [-1, 0], [2, 0], [0, 1], [1, 0]].some(([dx, dy]) => (f.dist[(Math.floor(y) + dy!) * m.cells + Math.floor(x) + dx!] ?? -1) >= 0);
      for (const p of m.patches) expect(reached(p.x, p.y), `patch ${p.x},${p.y}`).toBe(true);
      for (const v of m.vents) expect(reached(v.x, v.y), `vent ${v.x},${v.y}`).toBe(true);
      const other = home === hq ? beacon : hq;
      expect(reached(other.x, other.y + 1)).toBe(true);
    }
  });

  it('the river makes the way between the bases longer than the straight line', () => {
    const m = makeMatch(MAPS.saltpan, 1);
    const [hq, beacon] = [m.buildings[0]!, m.buildings[1]!];
    const f = flowField(m.grid, hq.x, hq.y + 2.5);
    const steps = f.dist[Math.floor(beacon.y + 2.5) * m.cells + Math.floor(beacon.x)] ?? -1;
    const straight = Math.hypot(beacon.x - hq.x, beacon.y - hq.y);
    expect(steps).toBeGreaterThan(0);
    expect(steps / 10).toBeGreaterThan(straight * 1.05); // costs count 10 a straight step
  });

  it('a Warpack match may be played on the salt pan, and the steady bot plays a whole Steward match there', () => {
    expect(makeMatch(MAPS.saltpan, 1, { family: 'warpack' }).buildings[1]!.kind).toBe('camp');
    const m = makeMatch(MAPS.saltpan, 3);
    const brains = [commanderBot(BOT_STEADY), enemyBrain('steward', () => 'normal')];
    while (!m.result && m.time < 6 * 60) {
      tickMatch(m, brains);
      m.events.length = 0;
    }
    expect(m.units.filter((u) => u.side === 0).length).toBeGreaterThan(10);
  }, 20000);
});
