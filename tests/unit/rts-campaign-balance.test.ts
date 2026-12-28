import { describe, expect, it } from 'vitest';
import type { Difficulty } from '../../src/data/rts/difficulty';
import { MISSION_IDS, allowedIn, missionOf } from '../../src/data/rts/missions';
import type { MissionId } from '../../src/data/rts/mission-types';
import { commanderBot } from '../../src/game/rts/bot-commander';
import type { Match } from '../../src/game/rts/match';
import { tickMission } from '../../src/game/rts/mission';
import { parSeconds } from '../../src/game/rts/objectives';
import { startMission } from '../../src/game/rts/replay';

// The campaign's balance by bot playtests (doc 179): the steady commander bot plays world 1's missions as a player
// would (the mission's start, only what is unlocked so far) and wins every one on Easy and Normal inside the mission's
// par; the finale stays out of its reach on Brutal.

function play(id: MissionId, d: Difficulty, seed = 1): Match {
  const mission = missionOf(id);
  const live = startMission(mission, seed, d);
  const brains = [...live.brains, commanderBot()];
  const cap = parSeconds(mission, d);
  while (!live.m.result && live.m.time < cap) tickMission(live.m, brains, mission, live.run);
  return live.m;
}

describe('COMMAND world 1 balance (doc 179)', () => {
  for (const id of MISSION_IDS) {
    it(`the steady bot wins ${id} on Easy and Normal inside its par`, () => {
      expect(play(id, 'easy').result).toBe('won');
      expect(play(id, 'normal').result).toBe('won');
    }, 60_000);
  }

  it('the steady bot does not win the finale on Brutal', () => {
    expect(play('c1m6', 'brutal').result).not.toBe('won');
  }, 60_000);

  it('the bot keeps to what the mission has unlocked', () => {
    const m = play('c1m3', 'normal');
    const allowed: ReadonlySet<string> = allowedIn('c1m3');
    const made = [...m.units, ...m.buildings].filter((x) => x.side === 0).map((x) => x.kind);
    expect(made.filter((k) => !allowed.has(k))).toEqual([]);
  }, 60_000);
});
