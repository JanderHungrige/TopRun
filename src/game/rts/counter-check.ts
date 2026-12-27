import { BANDS, counterOf, type Counter } from '../../data/rts/counters';
import { canHit, UNITS, type UnitKind } from '../../data/rts/match-kinds';
import { armyOf, fight, SEEDS, valueOf, type PairResult } from './fight-lab';
import { effective, lanchester } from './lanchester';

// Checks the fight lab's matrix against the designed counters (doc 153). The counter tests and the balance report
// both read it.

/** A's exchange against B, both ways round: the geometric mean of A's exchange and the inverse of B's. */
export function pairExchange(results: readonly PairResult[], a: UnitKind, b: UnitKind): number {
  const ab = results.find((r) => r.a === a && r.b === b)?.exchange ?? NaN;
  const ba = results.find((r) => r.a === b && r.b === a)?.exchange ?? NaN;
  return Math.sqrt(ab / ba);
}

const hits = (a: UnitKind, b: UnitKind): boolean => canHit(UNITS[a].weapon, UNITS[b].air);

/** The pairs of `kinds` against `against` that break their band at equal value: a designed counter that does not
 * win clearly, or an unlisted pair outside 0.5 to 2. Pairs where one side cannot hit the other are left out. */
export function bandBreaks(results: readonly PairResult[], kinds: readonly UnitKind[], against: readonly UnitKind[]): string[] {
  const out: string[] = [];
  for (const a of kinds) {
    for (const b of against) {
      if (a === b || !hits(a, b) || !hits(b, a)) continue;
      const c = counterOf(a, b);
      const ex = c ? pairExchange(results, c.winner, c.loser) : pairExchange(results, a, b);
      const [lo, hi] = c ? [BANDS.counter, Infinity] : BANDS.even;
      if (ex < lo || ex > hi) out.push(`${c ? `${c.winner}>${c.loser}` : `${a}~${b}`} ${ex.toFixed(2)}`);
    }
  }
  return out;
}

/** How many of the seeds a counter's loser wins with `BANDS.money` times the winner's budget: most for a soft
 * counter, few for a hard one. */
export function turnedByMoney(c: Counter, budget = 900, seeds: readonly number[] = SEEDS): number {
  const [win, lose] = [armyOf(c.winner, budget), armyOf(c.loser, budget * BANDS.money)];
  return seeds.filter((s) => (s % 2 === 1 ? fight(lose, win, s).winner === 0 : fight(win, lose, s).winner === 1)).length;
}

/** Lanchester's estimate of A's exchange against B at equal value: the winner loses (1 − left) of its army, the
 * loser all of it. */
export function estimateExchange(a: UnitKind, b: UnitKind, budget = 900): number {
  const [na, nb] = [armyOf(a, budget)[0]?.n ?? 1, armyOf(b, budget)[0]?.n ?? 1];
  const [va, vb] = [na * valueOf(a), nb * valueOf(b)];
  const r = lanchester(effective(a, b, na), effective(b, a, nb));
  if (r.winner === null) return 1;
  return r.winner === 'a' ? vb / Math.max(va * (1 - r.left), valueOf(a) / 10) : (vb * (1 - r.left)) / va;
}
