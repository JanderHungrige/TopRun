import { DT, type Match } from './match';
import { mendIdle } from './match-works';
import { stepHealing } from './healing';
import { stepRecon } from './recon';

// The commander's wave-10 roles in the tick (docs 167–170): what they do by themselves, apart from their orders.

/** Ticks between the pioneers' looks for something to mend (once a second). */
const MEND_EVERY = 20;

export function stepRoles(m: Match): void {
  if (m.tick % MEND_EVERY === 3) mendIdle(m);
  stepHealing(m, DT);
  stepRecon(m, DT);
}
