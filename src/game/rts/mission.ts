import type { Difficulty } from '../../data/rts/difficulty';
import { HIVES } from '../../data/rts/difficulty';
import { HEWERS } from '../../data/rts/difficulty-hewers';
import { PACKS } from '../../data/rts/difficulty-packs';
import { STEWARDS } from '../../data/rts/difficulty-stewards';
import { MAPS } from '../../data/rts/maps';
import type { DoctrineId } from '../../data/rts/doctrines';
import type { EnemyTune, Mission } from '../../data/rts/mission-types';
import { allowedIn, newIn } from '../../data/rts/missions';
import { campBrain } from './allies';
import { putIdleToWork } from './brain-kit';
import { adopt } from './doctrine';
import { seedGlow } from './glow';
import { stampHeat } from './heat';
import { hewerBrain } from './hewer-ai';
import { hiveBrain } from './hive-ai';
import { addBuilding, addUnit, makeMatch, type Brain, type Match } from './match';
import { tickMatch } from './match-step';
import { stepMission, type Run } from './objectives';
import { raiseOutpost } from './outpost';
import { packBrain } from './pack-ai';
import { stewardBrain } from './steward-ai';

// A COMMAND mission's match (doc 173): its map and start, what side 0 may make, the enemy brain tamed for it, and the
// tick that runs the mission's objectives after the match's.

/** The mission's match at its start: the map's, with the mission's minerals, buildings and units, its unlocks, and the
 * doctrine picked (doc 234). */
export function makeMissionMatch(mission: Mission, seed: number, doctrine: DoctrineId | null = null): Match {
  // In mission 1 everything is new, so nothing is tagged.
  const fresh = mission.number > 1 ? newIn(mission.id) : new Set<never>();
  const m = makeMatch(MAPS[mission.map], seed, { family: mission.enemy.family, ally: mission.ally?.family, allowed: allowedIn(mission.id), fresh, byGoals: true });
  const s = mission.start;
  if (s.minerals !== undefined) m.minerals[0] = s.minerals;
  if (s.fuel !== undefined) m.fuel[0] = s.fuel;
  for (const b of s.buildings ?? []) addBuilding(m, 0, b.kind, b.cx, b.cy, true);
  for (const u of s.units ?? []) addUnit(m, 0, u.kind, u.x, u.y);
  if (mission.outpost) raiseOutpost(m, mission.outpost);
  m.minerals[1] += mission.guard?.minerals ?? 0;
  for (const b of mission.guard?.buildings ?? []) addBuilding(m, 1, b.kind, b.cx, b.cy, true);
  for (const u of mission.guard?.units ?? []) addUnit(m, 1, u.kind, u.x, u.y).held = u.stays === true;
  airOf(m, mission);
  if (m.cold) lightUp(m);
  adopt(m, doctrine);
  m.fields.clear();
  putIdleToWork(m, 0);
  return m;
}

/** In the winter the lights a mission has placed have burnt as long as the beacon: their rounds are green at once (doc 267). */
function lightUp(m: Match): void {
  seedGlow(m);
  stampHeat(m);
}

/** A winter mission's own air (doc 271). */
function airOf(m: Match, mission: Mission): void {
  const c = m.cold;
  if (!c || !mission.cold) return;
  const { degrees = c.degrees, fall = 0, boilerOut = false } = mission.cold;
  Object.assign(c, { degrees, fall, boiler: !boilerOut });
}

/** The family's brain on the table of the difficulty picked now, tuned for the mission. */
export function missionBrain(mission: Mission, level: () => Difficulty): Brain {
  return tunedBrain(mission.enemy, level);
}

/** The mission's enemy brains: one, or one a camp of the two allies (doc 261). */
export const missionBrains = (mission: Mission, level: () => Difficulty): Brain[] =>
  (mission.ally ? [mission.enemy, mission.ally].map((e, k) => campBrain(k, tunedBrain(e, level))) : [missionBrain(mission, level)]);

function tunedBrain(e: EnemyTune, level: () => Difficulty): Brain {
  switch (e.family) {
    case 'warpack':
      return packBrain(() => e.tune(PACKS[level()], level()));
    case 'steward':
      return stewardBrain(() => e.tune(STEWARDS[level()], level()));
    case 'swarm':
      return hiveBrain(() => e.tune(HIVES[level()], level()));
    case 'hewer':
      return hewerBrain(() => e.tune(HEWERS[level()], level()));
    default:
      throw new Error(`unhandled: ${e satisfies never}`);
  }
}

/** One tick of a mission: the match's, then its objectives. */
export function tickMission(m: Match, brains: readonly Brain[], mission: Mission, run: Run): void {
  tickMatch(m, brains);
  stepMission(m, mission, run);
}
