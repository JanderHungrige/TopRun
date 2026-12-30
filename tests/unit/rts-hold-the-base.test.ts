import { describe, expect, it } from 'vitest';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { BOT_PASSIVE, BOT_TURTLE, commanderBot, type BotParams } from '../../src/game/rts/bot-commander';
import { hiveBrain } from '../../src/game/rts/hive-ai';
import { bledDry } from '../../src/game/rts/hive-expand';
import { makeMatch, type Match } from '../../src/game/rts/match';
import { tickMatch } from '../../src/game/rts/match-step';

// Holding the base (docs 131, 137): defences without an army against the hive's growing, evolving waves.

const DEFENCES = ['mg', 'tower', 'flak'];

interface Played {
  m: Match;
  gliders: number;
  /** Finished defences at minute 10, and when the hive evolved to level 2. */
  at10: number;
  evolved: number;
}

function play(bot: BotParams, minutes: number): Played {
  const m = makeMatch(SKIRMISH_MAP, 1);
  const brains = [commanderBot(bot), hiveBrain()];
  const out: Played = { m, gliders: Infinity, at10: 0, evolved: Infinity };
  while (!m.result && m.time < minutes * 60) {
    tickMatch(m, brains);
    if (out.gliders === Infinity && m.units.some((u) => u.kind === 'glider')) out.gliders = m.time / 60;
    if (out.evolved === Infinity && m.levels[1].evolution >= 2) out.evolved = m.time / 60;
    if (m.tick === 10 * 60 * 20) out.at10 = m.buildings.filter((b) => b.side === 0 && b.done && DEFENCES.includes(b.kind)).length;
  }
  return out;
}

// The long game with defences only, played once for both checks: a match with one seed always runs the same way.
let held: Played | null = null;
const turtleGame = (): Played => (held ??= play(BOT_TURTLE, 40));

describe('Hold the base (docs 131, 137)', () => {
  it('a base with defences and no army holds out more than twice as long as one without, and is decided: it falls, or it bleeds the hive dry (doc 229)', () => {
    const passive = play(BOT_PASSIVE, 20);
    const turtle = turtleGame();
    expect(passive.m.result).toBe('lost');
    expect(passive.m.time).toBeLessThan(8 * 60);
    expect(turtle.m.time).toBeGreaterThan(passive.m.time * 2);
    expect(turtle.at10).toBeGreaterThanOrEqual(5);
    expect(turtle.m.time / 60).toBeGreaterThan(turtle.evolved);
    expect(turtle.m.result === 'lost' || bledDry(turtle.m)).toBe(true);
  }, 120000);

  it('the hive brings gliders once it has evolved, from minute 7', () => {
    const { gliders } = turtleGame();
    expect(gliders).toBeGreaterThanOrEqual(7);
    expect(gliders).toBeLessThan(9);
  }, 120000);
});
