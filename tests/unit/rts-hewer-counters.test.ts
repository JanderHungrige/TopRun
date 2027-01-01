import { describe, expect, it } from 'vitest';
import { BANDS, COUNTERS } from '../../src/data/rts/counters';
import type { UnitKind } from '../../src/data/rts/match-kinds';
import { bandBreaks, pairExchange, turnedByMoney } from '../../src/game/rts/counter-check';
import { matrix } from '../../src/game/rts/fight-lab';

// The Ice Hewers in the fight lab (docs 153, 275): on cold ground their designed counters hold and every other pair stays in the
// band; on warm ground, where their coat melts, the commander's do clearly better against every one of them.

const OURS: readonly UnitKind[] = ['rifleman', 'rocket', 'tank', 'artillery', 'gunship', 'stomper'];
/** The snuffers and the drift stalkers are held only to their listed counters: their worth is the fire and the hiding. */
const ICE: readonly UnitKind[] = ['axer', 'icethrower', 'stormcaller', 'sledge', 'stormbird', 'shagback', 'glacier'];
const SEEDS = [1, 2, 3, 4];
const both = (a: readonly UnitKind[], b: readonly UnitKind[], ground?: 'plain' | 'cold'): ReturnType<typeof matrix> =>
  [...matrix(a, b, 900, SEEDS, ground), ...matrix(b, a, 900, SEEDS, ground)];

describe('The Ice Hewers against the commander (doc 275)', () => {
  const theirs = COUNTERS.filter((c) => [...ICE, 'damper', 'driftstalker'].some((k) => k === c.winner || k === c.loser));
  const cold = both(OURS, ICE);

  it('hold the bands in the cold', () => {
    expect(bandBreaks(cold, OURS, ICE)).toEqual([]);
  });

  it('hold every listed counter', () => {
    const wrong = theirs.map((c) => ({ c, ex: pairExchange(both([c.winner], [c.loser]), c.winner, c.loser) }))
      .filter(({ ex }) => ex < BANDS.counter).map(({ c, ex }) => `${c.winner}>${c.loser} ${ex.toFixed(2)}`);
    expect(wrong).toEqual([]);
  }, 60_000);

  it('turn with twice the money, or do not', () => {
    const wrong = theirs.map((c) => ({ c, won: turnedByMoney(c) })).filter(({ c, won }) => (c.kind === 'soft' ? won < 4 : won > 2))
      .map(({ c, won }) => `${c.kind} ${c.winner}>${c.loser} ${won}/6`);
    expect(wrong).toEqual([]);
  }, 60_000);

  it('are much weaker where it is warm', () => {
    const warm = both(['rifleman', 'tank'], ['axer', 'icethrower', 'shagback'], 'plain');
    for (const a of ['rifleman', 'tank'] as const) {
      for (const b of ['axer', 'icethrower', 'shagback'] as const) {
        expect(pairExchange(warm, a, b) / pairExchange(cold, a, b), `${a} ${b}`).toBeGreaterThan(1.4);
        expect(pairExchange(warm, a, b), `${a} ${b}`).toBeGreaterThan(1);
      }
    }
  }, 60_000);
});
