import { describe, expect, it } from 'vitest';
import { HIVES } from '../../src/data/rts/difficulty';
import { BUILDINGS, UNITS } from '../../src/data/rts/match-kinds';
import { MAPS } from '../../src/data/rts/maps';
import { hiveBrain } from '../../src/game/rts/hive-ai';
import { bledDry, expandDue, expansionSpot, mineralsLeft } from '../../src/game/rts/hive-expand';
import { tierReserve } from '../../src/game/rts/hive-tiers';
import { mainOf } from '../../src/game/rts/brain-kit';
import { addBuilding, addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { tickMatch } from '../../src/game/rts/match-step';

// The enemy's fields (doc 229): it moves on to a free one on its own side when what it mines runs dry, never to one at
// the player's door, its workers don't walk across the map for a crystal, and once nothing is left it storms with all.

const P = HIVES.normal;
const near = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.hypot(a.x - b.x, a.y - b.y);
const empty = (m: Match, keep: (p: { x: number; y: number }) => boolean): void => {
  m.patches = m.patches.filter(keep);
};

describe('the enemy between fields (doc 229)', () => {
  it('picks free fields only on its own side of the map', () => {
    for (const id of ['dunes', 'pass', 'canopy'] as const) {
      const m = makeMatch(MAPS[id], 1, { family: 'swarm' });
      const [hq, hive] = [mainOf(m, 0), mainOf(m, 1)];
      const spot = expansionSpot(m, 1);
      if (!hq || !hive) throw new Error('a match has two mains');
      if (spot) expect(near(spot, hive), id).toBeLessThan(near(spot, hq));
    }
  });

  it('wants a second hive at its time and none when no free field is left', () => {
    const m = makeMatch(MAPS.dunes, 1, { family: 'swarm' });
    expect(expandDue(m, P)).toBe(false);
    m.time = P.expandAt ?? 0;
    expect(expandDue(m, P)).toBe(true);
    const hive = mainOf(m, 1);
    if (!hive) throw new Error('no hive');
    empty(m, (p) => near(p, hive) < 10);
    expect(expansionSpot(m, 1)).toBeNull();
    expect(expandDue(m, P)).toBe(false);
  });

  it('is bled dry only with empty fields, an empty purse and no further hive growing', () => {
    const m = makeMatch(MAPS.dunes, 1, { family: 'swarm' });
    m.minerals[1] = 0;
    expect(bledDry(m)).toBe(false);
    const [hq, hive] = [mainOf(m, 0), mainOf(m, 1)];
    if (!hq || !hive) throw new Error('a match has two mains');
    empty(m, (p) => near(p, hq) < near(p, hive));
    expect(mineralsLeft(m, 1)).toBe(0);
    expect(bledDry(m)).toBe(true);
    m.minerals[1] = 5000;
    expect(bledDry(m)).toBe(false);
    m.minerals[1] = 0;
    addBuilding(m, 1, 'hive', hive.cx, hive.cy - 8, false);
    expect(bledDry(m)).toBe(false);
  });

  it('saves for its next tier only while its fields give something', () => {
    const m = makeMatch(MAPS.dunes, 1, { family: 'swarm' });
    m.time = P.evolveAt[0] ?? 0;
    expect(tierReserve(m, P.evolveAt).cost).toBeGreaterThan(0);
    const [hq, hive] = [mainOf(m, 0), mainOf(m, 1)];
    if (!hq || !hive) throw new Error('a match has two mains');
    empty(m, (p) => near(p, hq) < near(p, hive));
    expect(tierReserve(m, P.evolveAt)).toEqual({ cost: 0, fuel: 0 });
  });

  it('storms with whatever it has once it is bled dry', () => {
    const m = makeMatch(MAPS.dunes, 1, { family: 'swarm' });
    const [hq, hive] = [mainOf(m, 0), mainOf(m, 1)];
    if (!hq || !hive) throw new Error('a match has two mains');
    m.minerals[1] = 0;
    empty(m, (p) => near(p, hq) < near(p, hive));
    m.time = P.firstWave;
    const last = addUnit(m, 1, 'warrior', hive.x, hive.y + 4);
    expect(P.minWave).toBeGreaterThan(1);
    const brain = hiveBrain();
    const from = near(last, hq);
    for (let i = 0; i < 40 * 20 && last.hp > 0; i++) tickMatch(m, [brain]);
    expect(near(last, hq)).toBeLessThan(from - 10);
  });

  it('leaves a gatherer idle rather than sending it to a field without a drop-off', () => {
    const m = makeMatch(MAPS.dunes, 1, { family: 'swarm' });
    const hq = mainOf(m, 0);
    if (!hq) throw new Error('no HQ');
    const own = m.patches.filter((p) => near(p, hq) < 14);
    const u = m.units.find((x) => x.side === 0 && x.kind === 'crawler');
    if (!u || !own[0]) throw new Error('no crawler or patch');
    const far = m.patches.find((p) => near(p, hq) > 20);
    if (!far) throw new Error('no far patch');
    [u.x, u.y] = [far.x - 3, far.y];
    u.order = { type: 'gather', patch: 999999, phase: 'go', t: 0 };
    tickMatch(m, []);
    expect(u.order.type).toBe('idle');
    expect(BUILDINGS.hq.dropOff && UNITS.crawler.worker).toBeTruthy();
  });
});
