import { describe, expect, it } from 'vitest';
import { BROODS, NEST_WAKES } from '../../src/data/rts/cold';
import { BUILDINGS } from '../../src/data/rts/match-kinds';
import { addBuilding, type Building, type Match } from '../../src/game/rts/match';
import { armyOf, buildingsOf } from '../../src/game/rts/brain-kit';
import { issue } from '../../src/game/rts/match-orders';
import { supply } from '../../src/game/rts/match-power';
import { stirring } from '../../src/game/rts/sleepers';
import { put, run, snow, winter } from './rts-winter-kit';

// The Swarm's frozen nests (doc 269): cold and quiet they sleep, warmth or noise wakes them.

const ONE = snow({}, { sleepers: [{ cx: 40, cy: 40, brood: 'mixed' }] });
const nestOf = (m: Match): Building | undefined => m.buildings.find((b) => b.kind === 'cocoon');

describe('Frozen nests (doc 269)', () => {
  it('lie where the map says and sleep on in the cold, whatever family holds the map', () => {
    for (const family of ['swarm', 'warpack', 'steward'] as const) {
      const m = winter(ONE, 1, { family });
      run(m, 60);
      expect([nestOf(m)?.hp, m.cold!.nests.length, m.units.length]).toEqual([BUILDINGS.cocoon.hp, 1, 0]);
      expect([m.grid.blocked[40 * 64 + 40], buildingsOf(m, 1).some((b) => b.kind === 'cocoon')]).toEqual([1, false]);
    }
  });

  it('wake after eight seconds beside a parked kitchen; the brood goes for who lit the fire', () => {
    const m = winter(ONE);
    const k = put(m, 0, 'kitchen', 36.5, 41);
    run(m, NEST_WAKES.warmth + 1);
    expect(nestOf(m)).toBeDefined();
    expect(stirring(m, nestOf(m)!.id)).toBeGreaterThan(0.5);
    run(m, 4);
    expect([nestOf(m), m.cold!.woken]).toEqual([undefined, 1]);
    const brood = m.units.filter((u) => u.side === 1);
    expect(brood.map((u) => u.kind).sort()).toEqual([...BROODS.mixed].sort());
    expect(brood.every((u) => u.wild)).toBe(true);
    run(m, 20);
    expect(k.hp).toBeLessThan(220);
    expect([armyOf(m, 1).length, supply(m, 1).used]).toEqual([0, 0]);
  });

  it('sleep on when the kitchen only drives past', () => {
    const m = winter(ONE);
    const k = put(m, 0, 'kitchen', 30, 38.5);
    issue(m, 0, { type: 'move', ids: [k.id], x: 58, y: 38.5 });
    run(m, 30);
    expect([m.cold!.woken, m.cold!.nests.length]).toEqual([0, 1]);
  });

  it('wake by a shot, but a salvo that breaks one in a blow lets nobody out', () => {
    const shot = winter(ONE);
    nestOf(shot)!.hp -= NEST_WAKES.noise;
    run(shot, 1);
    expect(shot.cold!.woken).toBe(1);
    const salvo = winter(ONE);
    nestOf(salvo)!.hp = 0;
    run(salvo, 1);
    expect([salvo.cold!.woken, salvo.cold!.nests.length, salvo.units.length]).toEqual([0, 0, 0]);
  });

  it('are not woken by the enemy\'s fire, and nobody of ours shoots at them unasked', () => {
    const m = winter(ONE, 1, { family: 'warpack' });
    addBuilding(m, 1, 'pit', 43, 40, true);
    run(m, 20);
    expect(m.cold!.woken).toBe(0);
    const quiet = winter(ONE);
    put(quiet, 0, 'rifleman', 38, 41);
    run(quiet, 20);
    expect(nestOf(quiet)?.hp).toBe(BUILDINGS.cocoon.hp);
  });
});
