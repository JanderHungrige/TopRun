import { describe, expect, it } from 'vitest';
import { BANDS, counterOf, COUNTERS } from '../../src/data/rts/counters';
import type { UnitKind } from '../../src/data/rts/match-kinds';
import { bandBreaks, pairExchange, turnedByMoney } from '../../src/game/rts/counter-check';
import { matrix } from '../../src/game/rts/fight-lab';

// The designed counters hold in the fight lab (docs 153, 158): at equal value a counter wins with an exchange of at least
// 1.2 and every other pair where both can hit each other stays between 0.5 and 2; with twice the money, a soft
// counter's loser turns the fight and a hard counter's does not. The new roles join (doc 172), and wave 14's
// specialists (doc 192), wave 15's (doc 198), wave 16's Warpacks (doc 203), wave 17's Stewards (doc 208) and wave 18's
// Swarm (doc 213).

const OURS: readonly UnitKind[] = ['rifleman', 'rocket', 'tank', 'artillery', 'gunship', 'stomper'];
// specialists (doc 172): held only to their listed counters
const SPECIALISTS: readonly UnitKind[] = [
  'sniper', 'buggy', 'flamer', 'mortar', 'carrier', 'flakTank', 'strafer', 'commando',
  'torch', 'skulker', 'racer', 'rattler', 'hauler',
  'glint', 'piercer', 'binder', 'dart', 'sail',
  'quill', 'spinner', 'borer', 'thorn', 'drifter',
];
const THEIRS: readonly UnitKind[] = ['warrior', 'spitter', 'glider', 'brute', 'bombard', 'burster', 'delver', 'maw'];
const PACKS: readonly UnitKind[] = ['brawler', 'lobber', 'ringleader', 'kite', 'walker', 'gunner', 'harpooner', 'blimp', 'hurler'];
// the caller is left out: its worth is the rift (doc 164)
const STEWARDS: readonly UnitKind[] = ['lancer', 'seer', 'skimmer', 'bulwark', 'duelist', 'luminary'];


describe('RTS counters (doc 153)', () => {
  const kinds = [...OURS, ...THEIRS, ...PACKS, ...STEWARDS];
  // every designed counter has one of the commander's kinds in it; the families never meet each other
  const results = [...matrix(OURS, kinds), ...matrix(kinds.filter((k) => !OURS.includes(k)), OURS)];

  it('lists every counter once, with a reason', () => {
    for (const c of COUNTERS) {
      expect(c.reason.length, `${c.winner}>${c.loser}`).toBeGreaterThan(10);
      expect(COUNTERS.filter((x) => counterOf(x.winner, x.loser) === counterOf(c.winner, c.loser))).toHaveLength(1);
    }
  });

  it('holds the bands for the commander against the Swarm, the Warpacks, the Stewards and itself', () => {
    expect(bandBreaks(results, OURS, [...THEIRS, ...PACKS, ...STEWARDS, ...OURS])).toEqual([]);
  });

  it('lets twice the money beat a soft counter, but not a hard one', () => {
    const wrong = COUNTERS.map((c) => ({ c, won: turnedByMoney(c) }))
      .filter(({ c, won }) => (c.kind === 'soft' ? won < 4 : won > 2))
      .map(({ c, won }) => `${c.kind} ${c.winner}>${c.loser} ${won}/6`);
    expect(wrong).toEqual([]);
  }, 120_000);

  it("holds the specialists' counters (doc 172)", () => {
    const listed = COUNTERS.filter((c) => SPECIALISTS.includes(c.winner) || SPECIALISTS.includes(c.loser));
    const pairs = listed.flatMap((c) => [...matrix([c.winner], [c.loser]), ...matrix([c.loser], [c.winner])]);
    const wrong = listed.map((c) => ({ c, ex: pairExchange(pairs, c.winner, c.loser) }))
      .filter(({ ex }) => ex < BANDS.counter).map(({ c, ex }) => `${c.winner}>${c.loser} ${ex.toFixed(2)}`);
    expect(wrong).toEqual([]);
  }, 120_000);

  it('lets anti-air beat fliers that cannot answer it', () => {
    const planes = [...matrix(['rifleman', 'rocket'], ['strafer']), ...matrix(['strafer'], ['rifleman', 'rocket'])];
    for (const [a, b] of [['rifleman', 'glider'], ['rocket', 'glider'], ['rifleman', 'gunship'], ['rocket', 'gunship']] as const) {
      expect(pairExchange(results, a, b), `${a}>${b}`).toBeGreaterThan(3);
    }
    for (const a of ['rifleman', 'rocket'] as const) {
      expect(pairExchange(planes, a, 'strafer'), `${a}>strafer`).toBeGreaterThan(3);
    }
  });
});
