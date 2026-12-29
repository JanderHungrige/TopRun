import { describe, expect, it } from 'vitest';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { BOT_PASSIVE, BOT_STEADY, commanderBot, type BotParams } from '../../src/game/rts/bot-commander';
import { hiveBrain } from '../../src/game/rts/hive-ai';
import { makeMatch, type Match } from '../../src/game/rts/match';
import { tickMatch } from '../../src/game/rts/match-step';

// Headless bot matches (docs 126, 131, 137): the steady commander against the hive on Normal, to the end.

const LIMIT = 40 * 60;

interface Outcome {
  result: Match['result'];
  minutes: number;
  tick: number;
  broke: boolean;
  /** Unit kinds the commander trained. */
  kinds: Set<string>;
}

function match(seed: number, bot: BotParams = BOT_STEADY, limit = LIMIT): Outcome & { m: Match } {
  const m = makeMatch(SKIRMISH_MAP, seed);
  const brains = [commanderBot(bot), hiveBrain()];
  let broke = false;
  const kinds = new Set<string>();
  while (!m.result && m.time < limit) {
    tickMatch(m, brains);
    for (const e of m.events) if (e.type === 'trained' && e.side === 0) kinds.add(e.kind);
    m.events.length = 0;
    if (Math.min(m.minerals[0], m.minerals[1], m.fuel[0], m.fuel[1]) < 0) broke = true;
  }
  return { result: m.result, minutes: m.time / 60, tick: m.tick, broke, kinds, m };
}

describe('Bot match on Normal (doc 126)', () => {
  it('the steady bot beats the hive within 5–30 minutes, never in debt, with research and a new unit', () => {
    const a = match(1);
    expect(a.result).toBe('won');
    expect(a.minutes).toBeGreaterThan(5);
    expect(a.minutes).toBeLessThan(30);
    expect(a.broke).toBe(false);
    expect(Object.values(a.m.levels[0]).some((l) => l > 0)).toBe(true);
    expect(a.kinds.has('rocket') || a.kinds.has('artillery') || a.kinds.has('gunship')).toBe(true);
    expect(a.m.fuel[0] + a.m.levels[0].vehicleWeapons).toBeGreaterThan(0);
  }, 20000);

  it('plays the same way every run', () => {
    const snap = (o: Outcome & { m: Match }) => [o.m.minerals, o.m.units.map((u) => [u.kind, u.x, u.y, u.hp])];
    expect(snap(match(1, BOT_STEADY, 240))).toEqual(snap(match(1, BOT_STEADY, 240)));
  }, 20000); // two four-minute matches with the height's routes (doc 187)

  it('a commander who never builds an army loses within 8 minutes', () => {
    const o = match(1, BOT_PASSIVE);
    expect(o.result).toBe('lost');
    expect(o.minutes).toBeLessThan(8);
  });

  it('the steady bot wins at least five of eight seeds, and every match ends', () => {
    const outcomes = [2, 3, 4, 5, 6, 7, 8, 9].map((s) => match(s));
    expect(outcomes.every((o) => o.result !== null && !o.broke)).toBe(true);
    expect(outcomes.filter((o) => o.result === 'won').length).toBeGreaterThanOrEqual(5);
  }, 180_000); // eight whole matches: ~30 s here, ~70 s on the CI runner
});
