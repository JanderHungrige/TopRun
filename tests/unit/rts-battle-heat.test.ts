import { describe, expect, it } from 'vitest';
import { CALM_AFTER, newHeat, stepHeat, type Heat } from '../../src/game/rts/battle-heat';

// The heat that picks the music (doc 233).

/** `seconds` of `rate` shots a second, 20 looks a second. */
function run(h: Heat, seconds: number, rate: number): Heat {
  for (let i = 0; i < seconds * 20; i++) h = stepHeat(h, 0.05, rate / 20);
  return h;
}

describe('battle heat (doc 233)', () => {
  it('a real fight turns the music within a few seconds, a lone sniper never does', () => {
    expect(run(newHeat(), 4, 6).fight).toBe(true);
    expect(run(newHeat(), 60, 0.5).fight).toBe(false);
  });

  it('the calm song returns only after a while without shots, not at every pause', () => {
    const hot = run(newHeat(), 10, 8);
    expect(run(hot, 5, 0).fight).toBe(true);
    expect(run(run(hot, 5, 0), 3, 8).fight).toBe(true);
    expect(run(hot, CALM_AFTER + 12, 0).fight).toBe(false);
  });

  it('stays between 0 and 1', () => {
    expect(run(newHeat(), 30, 200).level).toBe(1);
    expect(run(newHeat(), 5, 0).level).toBe(0);
  });
});
