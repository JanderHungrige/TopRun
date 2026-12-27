import { describe, it } from 'vitest';
import type { UnitKind } from '../../src/data/rts/match-kinds';
import { bandBreaks, estimateExchange } from '../../src/game/rts/counter-check';
import { matrix, SEEDS, valueOf, type PairResult } from '../../src/game/rts/fight-lab';

// The balance report (doc 153): the counter matrix of the commander's kinds against the Swarm's and against each
// other, at equal value. Skipped unless RTS_REPORT=1; tuning runs read it.

const OURS: readonly UnitKind[] = ['rifleman', 'rocket', 'tank', 'artillery', 'gunship'];
const THEIRS: readonly UnitKind[] = ['warrior', 'spitter', 'glider', 'brute', 'bombard'];

function table(rows: readonly PairResult[], cols: readonly UnitKind[]): string {
  const head = ['A \\ B', ...cols].map((c) => c.padStart(10)).join('');
  const lines = [...new Set(rows.map((r) => r.a))].map((a) => {
    const cells = cols.map((b) => {
      const r = rows.find((x) => x.a === a && x.b === b);
      return r ? `${r.exchange.toFixed(2)}/${r.wins}`.padStart(10) : ''.padStart(10);
    });
    return [a.padStart(10), ...cells].join('');
  });
  return [head, ...lines].join('\n');
}

describe.skipIf(!process.env['RTS_REPORT'])('RTS balance report (doc 153)', () => {
  it('prints the counter matrix', () => {
    const budget = Number(process.env['RTS_BUDGET'] ?? 900);
    const values = [...OURS, ...THEIRS].map((k) => `${k} ${valueOf(k)}`).join(', ');
    const vsSwarm = matrix(OURS, THEIRS, budget, SEEDS);
    const vsOurs = matrix(OURS, OURS, budget, SEEDS);
    const all = [...vsSwarm, ...vsOurs];
    const guess = all.map((r) => ({ ...r, exchange: estimateExchange(r.a, r.b, budget), wins: 0 }));
    const back = matrix(THEIRS, OURS, budget, SEEDS);
    const breaks = bandBreaks([...all, ...back], OURS, [...THEIRS, ...OURS]);
    console.log([
      `values: ${values}`, `exchange/wins of ${SEEDS.length}, budget ${budget}`, table(vsSwarm, THEIRS), table(vsOurs, OURS),
      'Lanchester estimates (/0):', table(guess, [...THEIRS, ...OURS]), `bands broken: ${breaks.join(', ') || 'none'}`,
    ].join('\n\n'));
  }, 600_000);
});
