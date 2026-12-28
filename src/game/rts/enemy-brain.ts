import type { Difficulty } from '../../data/rts/difficulty';
import { HIVES } from '../../data/rts/difficulty';
import { PACKS } from '../../data/rts/difficulty-packs';
import { STEWARDS } from '../../data/rts/difficulty-stewards';
import type { Family } from '../../data/rts/families';
import { hiveBrain } from './hive-ai';
import type { Brain } from './match';
import { packBrain } from './pack-ai';
import { stewardBrain } from './steward-ai';

// The enemy's brain for a family (doc 154), on the difficulty `level` gives at each think (it may change mid-match).

export function enemyBrain(family: Family, level: () => Difficulty): Brain {
  switch (family) {
    case 'swarm':
      return hiveBrain(() => HIVES[level()]);
    case 'warpack':
      return packBrain(() => PACKS[level()]);
    case 'steward':
      return stewardBrain(() => STEWARDS[level()]);
    default:
      throw new Error(`unhandled: ${family satisfies never}`);
  }
}
