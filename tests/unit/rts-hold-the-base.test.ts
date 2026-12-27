import { describe, expect, it } from 'vitest';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { BOT_PASSIVE, BOT_TURTLE, commanderBot, type BotParams } from '../../src/game/rts/bot-commander';
import { hiveBrain } from '../../src/game/rts/hive-ai';
import { makeMatch, type Match } from '../../src/game/rts/match';
import { tickMatch } from '../../src/game/rts/match-step';

// Holding the base (doc 131): defences without an army against the hive's growing waves.

function play(bot: BotParams, minutes: number): { m: Match; gliders: number } {
  const m = makeMatch(SKIRMISH_MAP, 1);
  const brains = [commanderBot(bot), hiveBrain()];
  let gliders = Infinity;
  while (!m.result && m.time < minutes * 60) {
    tickMatch(m, brains);
    if (gliders === Infinity && m.units.some((u) => u.kind === 'glider')) gliders = m.time / 60;
  }
  return { m, gliders };
}

describe('Hold the base (doc 131)', () => {
  it('a base with defences and no army holds out more than twice as long as one without', () => {
    const passive = play(BOT_PASSIVE, 20);
    const turtle = play(BOT_TURTLE, 15);
    expect(passive.m.result).toBe('lost');
    expect(turtle.m.result).toBeNull();
    expect(turtle.m.time).toBeGreaterThan(passive.m.time * 2);
    expect(turtle.m.buildings.filter((b) => b.side === 0 && ['mg', 'tower', 'flak'].includes(b.kind)).length).toBeGreaterThanOrEqual(5);
    expect(turtle.m.lowPower[0]).toBe(false);
  });

  it('the hive brings gliders from minute 7', () => {
    const { gliders } = play(BOT_TURTLE, 10);
    expect(gliders).toBeGreaterThanOrEqual(7);
    expect(gliders).toBeLessThan(9);
  });
});
