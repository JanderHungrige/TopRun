import type { Difficulty } from '../../data/rts/difficulty';
import { HIVES } from '../../data/rts/difficulty';
import { PACKS } from '../../data/rts/difficulty-packs';
import { STEWARDS } from '../../data/rts/difficulty-stewards';
import { MAPS } from '../../data/rts/maps';
import type { DoctrineId } from '../../data/rts/doctrines';
import type { Mission } from '../../data/rts/mission-types';
import { allowedIn, newIn } from '../../data/rts/missions';
import { putIdleToWork } from './brain-kit';
import { adopt } from './doctrine';
import { hiveBrain } from './hive-ai';
import { addBuilding, addUnit, makeMatch, type Brain, type Match } from './match';
import { tickMatch } from './match-step';
import { stepMission, type Run } from './objectives';
import { packBrain } from './pack-ai';
import { stewardBrain } from './steward-ai';

// A COMMAND mission's match (doc 173): its map and start, what side 0 may make, the enemy brain tamed for it, and the
// tick that runs the mission's objectives after the match's.

/** The mission's match at its start: the map's, with the mission's minerals, buildings and units, its unlocks, and the
 * doctrine picked (doc 234). */
export function makeMissionMatch(mission: Mission, seed: number, doctrine: DoctrineId | null = null): Match {
  // In mission 1 everything is new, so nothing is tagged.
  const fresh = mission.number > 1 ? newIn(mission.id) : new Set<never>();
  const m = makeMatch(MAPS[mission.map], seed, { family: mission.enemy.family, allowed: allowedIn(mission.id), fresh, byGoals: true });
  const s = mission.start;
  if (s.minerals !== undefined) m.minerals[0] = s.minerals;
  for (const b of s.buildings ?? []) addBuilding(m, 0, b.kind, b.cx, b.cy, true);
  for (const u of s.units ?? []) addUnit(m, 0, u.kind, u.x, u.y);
  adopt(m, doctrine);
  m.fields.clear();
  putIdleToWork(m, 0);
  return m;
}

/** The family's brain on the table of the difficulty picked now, tuned for the mission. */
export function missionBrain(mission: Mission, level: () => Difficulty): Brain {
  const e = mission.enemy;
  switch (e.family) {
    case 'warpack':
      return packBrain(() => e.tune(PACKS[level()], level()));
    case 'steward':
      return stewardBrain(() => e.tune(STEWARDS[level()], level()));
    case 'swarm':
      return hiveBrain(() => e.tune(HIVES[level()], level()));
    default:
      throw new Error(`unhandled: ${e satisfies never}`);
  }
}

/** One tick of a mission: the match's, then its objectives. */
export function tickMission(m: Match, brains: readonly Brain[], mission: Mission, run: Run): void {
  tickMatch(m, brains);
  stepMission(m, mission, run);
}
