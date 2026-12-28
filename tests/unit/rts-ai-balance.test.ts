import { describe, expect, it } from 'vitest';
import { HIVES, type Difficulty } from '../../src/data/rts/difficulty';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { BOT_PASSIVE, BOT_STEADY, commanderBot, type BotParams } from '../../src/game/rts/bot-commander';
import { hiveBrain } from '../../src/game/rts/hive-ai';
import { makeMatch, type Match } from '../../src/game/rts/match';
import { tickMatch } from '../../src/game/rts/match-step';

// Balance by bot playtests (doc 144): the ends of the scale, as the measured table has them — the steady bot beats Easy
// quickly and does not beat Brutal; an undefended base lasts on Easy and falls fast on Brutal.

function play(level: Difficulty, bot: BotParams, minutes: number): Match {
  const m = makeMatch(SKIRMISH_MAP, 1);
  const brains = [commanderBot(bot), hiveBrain(HIVES[level])];
  while (!m.result && m.time < minutes * 60) tickMatch(m, brains);
  return m;
}

describe('Difficulty balance (doc 144)', () => {
  it('the steady bot wins seed 1 on Easy inside 15 minutes', () => {
    const m = play('easy', BOT_STEADY, 15);
    expect(m.result).toBe('won');
  }, 60000);

  it('the steady bot does not win seed 1 on Brutal inside 20 minutes', () => {
    expect(play('brutal', BOT_STEADY, 20).result).not.toBe('won');
  }, 60000);

  it('an undefended base holds 8 minutes on Easy and falls inside 6 on Brutal', () => {
    expect(play('easy', BOT_PASSIVE, 8).result).toBeNull();
    expect(play('brutal', BOT_PASSIVE, 6).result).toBe('lost');
  }, 60000);
});
