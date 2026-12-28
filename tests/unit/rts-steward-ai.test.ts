import { describe, expect, it } from 'vitest';
import { STEWARDS } from '../../src/data/rts/difficulty-stewards';
import { MAPS } from '../../src/data/rts/maps';
import { BOT_PASSIVE, BOT_STEADY, commanderBot, type BotParams } from '../../src/game/rts/bot-commander';
import { addUnit, makeMatch, type Brain, type Match } from '../../src/game/rts/match';
import { tickMatch } from '../../src/game/rts/match-step';
import { litAt } from '../../src/game/rts/glow';
import { pullBack } from '../../src/game/rts/steward-ground';
import { stewardBrain } from '../../src/game/rts/steward-ai';
import type { Difficulty } from '../../src/data/rts/difficulty';

// The Stewards' brain (doc 164): it builds up, spreads its glow, climbs, opens rifts, walks hurt units back onto its
// glow, and holds the difficulty table's ends against the bots on the salt pan.

interface Played {
  m: Match;
  kinds: Set<string>;
  events: Set<string>;
}

function play(d: Difficulty, bot: BotParams, seed: number, limit: number): Played {
  const m = makeMatch(MAPS.saltpan, seed);
  const brains: Brain[] = [commanderBot(bot), stewardBrain(STEWARDS[d])];
  const [kinds, events] = [new Set<string>(), new Set<string>()];
  while (!m.result && m.time < limit) {
    tickMatch(m, brains);
    for (const e of m.events) {
      events.add(e.type);
      if (e.type === 'trained' && e.side === 1) kinds.add(e.kind);
    }
    m.events.length = 0;
  }
  return { m, kinds, events };
}

describe('Steward brain (doc 164)', () => {
  it('builds up against the turtle: spires, chambers, ascension, every unit of its tier, rifts and renewals', () => {
    const { m, kinds, events } = play('normal', { ...BOT_PASSIVE, fortify: 2 }, 1, 14 * 60);
    const own = (k: string): number => m.buildings.filter((b) => b.side === 1 && b.kind === k).length;
    expect(own('spire')).toBeGreaterThanOrEqual(3);
    expect(own('chamber')).toBeGreaterThanOrEqual(2);
    expect(own('cradle') + own('renewal')).toBeGreaterThanOrEqual(2);
    expect(m.levels[1].ascension).toBeGreaterThanOrEqual(1);
    expect(m.lit).toBeGreaterThan(350);
    for (const k of ['gleaner', 'lancer', 'seer', 'caller', 'skimmer']) expect(kinds.has(k), k).toBe(true);
    expect(events.has('rift')).toBe(true);
    expect(events.has('renewed')).toBe(true);
  }, 60000);

  it('walks a hurt fighter with its shield gone back onto the glow, and lets it go once the shield is full', () => {
    const m = makeMatch(MAPS.saltpan, 1, { fog: false });
    const lancer = addUnit(m, 1, 'lancer', 30, 40);
    Object.assign(lancer, { shield: 0, hp: 20 });
    const resting = new Set<number>();
    pullBack(m, STEWARDS.normal, resting, [lancer]);
    expect(resting.has(lancer.id)).toBe(true);
    expect(lancer.order.type).toBe('move');
    expect(litAt(m, lancer.sx, lancer.sy)).toBe(true); // its slot of the move
    lancer.shield = 60;
    pullBack(m, STEWARDS.normal, resting, [lancer]);
    expect(resting.has(lancer.id)).toBe(false);
    const easy = new Set<number>();
    Object.assign(lancer, { shield: 0, order: { type: 'idle' } });
    pullBack(m, STEWARDS.easy, easy, [lancer]);
    expect(easy.size).toBe(0);
  });

  it('Easy is beaten by the steady bot inside 15 minutes; an undefended base lasts 8 minutes there', () => {
    const won = play('easy', BOT_STEADY, 1, 15 * 60);
    expect(won.m.result).toBe('won');
    const open = play('easy', BOT_PASSIVE, 1, 8 * 60);
    expect(open.m.result).toBeNull();
  }, 60000);

  it('Brutal is not beaten inside 20 minutes and takes an undefended base inside 6', () => {
    expect(play('brutal', BOT_STEADY, 1, 20 * 60).m.result).not.toBe('won');
    expect(play('brutal', BOT_PASSIVE, 1, 6 * 60).m.result).toBe('lost');
  }, 60000);
});
