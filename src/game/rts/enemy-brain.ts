import type { Difficulty } from '../../data/rts/difficulty';
import { HIVES } from '../../data/rts/difficulty';
import { HEWERS } from '../../data/rts/difficulty-hewers';
import { PACKS } from '../../data/rts/difficulty-packs';
import { STEWARDS } from '../../data/rts/difficulty-stewards';
import type { Family } from '../../data/rts/families';
import { campBrain } from './allies';
import { hewerBrain } from './hewer-ai';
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
    case 'hewer':
      return hewerBrain(() => HEWERS[level()]);
    default:
      throw new Error(`unhandled: ${family satisfies never}`);
  }
}

/** Two allied families mine this much of what each would alone (doc 261). */
export const ALLIED_PAY = 0.75;

/** The brains of a free battle's enemies: one, or one a camp of two allies. */
export function enemyBrains(family: Family, ally: Family | null, level: () => Difficulty): Brain[] {
  if (!ally) return [enemyBrain(family, level)];
  return [family, ally].map((f, k) => {
    const think = enemyBrain(f, level);
    return campBrain(k, (m) => {
      think(m);
      m.income[1] = Math.min(m.income[1], INCOME(f, level()) * ALLIED_PAY);
    });
  });
}

const PARAMS: Readonly<Record<Family, Readonly<Record<Difficulty, { income: number }>>>> = { swarm: HIVES, warpack: PACKS, steward: STEWARDS, hewer: HEWERS };
const INCOME = (f: Family, d: Difficulty): number => PARAMS[f][d].income;
