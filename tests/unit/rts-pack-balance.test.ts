import { describe, expect, it } from 'vitest';
import type { Difficulty } from '../../src/data/rts/difficulty';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { BOT_PASSIVE, BOT_STEADY, commanderBot, type BotParams } from '../../src/game/rts/bot-commander';
import { enemyBrain } from '../../src/game/rts/enemy-brain';
import { makeMatch, type Match } from '../../src/game/rts/match';
import { tickMatch } from '../../src/game/rts/match-step';

// The Warpacks' balance by bot playtests (doc 158), the ends of its measured table like the Swarm's (doc 144): the
// steady bot beats Easy quickly and does not beat Brutal; an undefended base lasts on Easy and falls fast on Brutal.

function play(level: Difficulty, bot: BotParams, minutes: number): Match {
  const m = makeMatch(SKIRMISH_MAP, 1, { family: 'warpack' });
  const brains = [commanderBot(bot), enemyBrain('warpack', () => level)];
  while (!m.result && m.time < minutes * 60) tickMatch(m, brains);
  return m;
}

describe('Warpack difficulty balance (doc 158)', () => {
  it('the steady bot wins seed 1 on Easy inside 15 minutes', () => {
    expect(play('easy', BOT_STEADY, 15).result).toBe('won');
  }, 60_000);

  it('the steady bot does not win seed 1 on Brutal inside 20 minutes', () => {
    expect(play('brutal', BOT_STEADY, 20).result).not.toBe('won');
  }, 60_000);

  it('an undefended base holds 8 minutes on Easy and falls inside 6 on Brutal', () => {
    expect(play('easy', BOT_PASSIVE, 8).result).toBeNull();
    expect(play('brutal', BOT_PASSIVE, 6).result).toBe('lost');
  }, 60_000);
});
