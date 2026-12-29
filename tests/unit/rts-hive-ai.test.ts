import { describe, expect, it } from 'vitest';
import { flowField } from '../../src/game/rts/flow';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { armyOf, buildingsOf, mainOf, unitsOf } from '../../src/game/rts/brain-kit';
import { BOT_PASSIVE, commanderBot } from '../../src/game/rts/bot-commander';
import { HIVE_NORMAL, hiveBrain } from '../../src/game/rts/hive-ai';
import { dronesWanted } from '../../src/game/rts/hive-tiers';
import { addUnit, makeMatch, type Brain, type Match } from '../../src/game/rts/match';
import { supply } from '../../src/game/rts/match-power';
import { issue } from '../../src/game/rts/match-orders';
import { tickMatch } from '../../src/game/rts/match-step';
import { figureHp } from '../../src/game/rts/squads';

// The hive's brain on Normal (doc 125), against a commander who only mines and builds generators.

const passive = (): Brain => commanderBot(BOT_PASSIVE);

function play(m: Match, brains: readonly Brain[], seconds: number, each?: () => void): void {
  for (let i = 0; i < seconds * 20 && !m.result; i++) {
    tickMatch(m, brains);
    each?.();
    m.events.length = 0;
  }
}

describe('Hive AI on Normal (doc 125)', () => {
  it('grows drones, nests and an army, and keeps to its minerals and supply', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    let broke = false;
    play(m, [passive(), hiveBrain()], 290, () => {
      const { used, cap } = supply(m, 1);
      if (m.minerals[1] < 0 || m.fuel[1] < 0 || used > cap) broke = true;
    });
    expect(broke).toBe(false);
    // since doc 229 it mines a tenth less: the last drone may still be growing
    expect(unitsOf(m, 1, 'drone').length).toBeGreaterThanOrEqual(dronesWanted(m, HIVE_NORMAL.drones) - 1);
    expect(dronesWanted(m, HIVE_NORMAL.drones)).toBeGreaterThan(HIVE_NORMAL.drones);
    expect(buildingsOf(m, 1, 'nest').length).toBeGreaterThanOrEqual(1);
    expect(armyOf(m, 1).length).toBeGreaterThanOrEqual(HIVE_NORMAL.minWave);
  });

  it('sends its first wave after five minutes, which reaches the HQ', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    const brains = [passive(), hiveBrain()];
    play(m, brains, 295);
    const hq = mainOf(m, 0);
    const far = (): number => Math.min(...armyOf(m, 1).map((u) => Math.hypot(u.x - (hq?.x ?? 0), u.y - (hq?.y ?? 0))));
    expect(far()).toBeGreaterThan(30);
    play(m, brains, 75);
    expect(m.result === 'lost' || (mainOf(m, 0)?.hp ?? 0) < 1500 || far() < 8).toBe(true);
  });

  it('draws its whole army to enemies in its base', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    const brains = [passive(), hiveBrain()];
    play(m, brains, 200);
    const hive = mainOf(m, 1);
    const scout = addUnit(m, 0, 'rifleman', (hive?.x ?? 0) - 6, (hive?.y ?? 0) + 6);
    scout.hp = figureHp('rifleman'); // the last man of a squad
    issue(m, 0, { type: 'stop', ids: [scout.id] });
    // the way on foot, not the straight line: on its plateau some come round by the ramp (doc 187)
    const field = flowField(m.grid, scout.x, scout.y);
    const way = (u: { x: number; y: number }): number => (field.dist[Math.floor(u.y) * field.w + Math.floor(u.x)] ?? 0) / 10;
    const before = armyOf(m, 1).map(way);
    play(m, brains, 3);
    expect(scout.hp).toBeLessThanOrEqual(0);
    const after = armyOf(m, 1).map(way);
    expect(after.length).toBeGreaterThan(0);
    expect(after.every((d, i) => d < 4 || d < (before[i] ?? 0))).toBe(true);
  });

  it('gives the same orders for the same seed', () => {
    const run = (): string => {
      const m = makeMatch(SKIRMISH_MAP, 3);
      play(m, [passive(), hiveBrain()], 240);
      return JSON.stringify([m.minerals, m.units.map((u) => [u.kind, u.x.toFixed(5), u.y.toFixed(5)])]);
    };
    expect(run()).toBe(run());
  });
});
