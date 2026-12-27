import { describe, expect, it } from 'vitest';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { BOT_STEADY, commanderBot } from '../../src/game/rts/bot-commander';
import { hiveBrain } from '../../src/game/rts/hive-ai';
import { makeMatch, type Match } from '../../src/game/rts/match';
import { tickMatch } from '../../src/game/rts/match-step';

// Headless bot matches (doc 126): the steady commander against the hive on Normal, to the end.

const LIMIT = 40 * 60;

interface Outcome {
  result: Match['result'];
  minutes: number;
  tick: number;
  broke: boolean;
}

function match(seed: number, passive = false): Outcome {
  const m = makeMatch(SKIRMISH_MAP, seed);
  const brains = [commanderBot({ ...BOT_STEADY, passive }), hiveBrain()];
  let broke = false;
  while (!m.result && m.time < LIMIT) {
    tickMatch(m, brains);
    m.events.length = 0;
    if (m.minerals[0] < 0 || m.minerals[1] < 0) broke = true;
  }
  return { result: m.result, minutes: m.time / 60, tick: m.tick, broke };
}

describe('Bot match on Normal (doc 126)', () => {
  it('the steady bot beats the hive within 5–15 minutes, the same way every run, never in debt', () => {
    const a = match(1);
    const b = match(1);
    expect(a.result).toBe('won');
    expect(a.minutes).toBeGreaterThan(5);
    expect(a.minutes).toBeLessThan(15);
    expect(a.broke).toBe(false);
    expect(b).toEqual(a);
  });

  it('a commander who never builds an army loses within 8 minutes', () => {
    const o = match(1, true);
    expect(o.result).toBe('lost');
    expect(o.minutes).toBeLessThan(8);
  });

  it('the steady bot wins at least five of eight seeds, and every match ends', () => {
    const outcomes = [2, 3, 4, 5, 6, 7, 8, 9].map((s) => match(s));
    expect(outcomes.every((o) => o.result !== null)).toBe(true);
    expect(outcomes.filter((o) => o.result === 'won').length).toBeGreaterThanOrEqual(5);
  }, 30000);
});
