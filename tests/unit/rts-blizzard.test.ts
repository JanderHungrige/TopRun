import { describe, expect, it } from 'vitest';
import { BLIZZARD } from '../../src/data/rts/cold';
import { blizzardIn, blowing } from '../../src/game/rts/blizzard';
import { biteOf } from '../../src/game/rts/cold';
import { stepMatch } from '../../src/game/rts/match-step';
import { winter } from './rts-winter-kit';

// Blizzards (doc 267): foretold, half a minute long, by the match's seeded chance.

interface Blow {
  phase: string;
  at: number;
}
function weather(seed: number, seconds: number): Blow[] {
  const m = winter(undefined, seed);
  const out: Blow[] = [];
  for (let i = 0; i < seconds * 20; i++) {
    m.events.length = 0;
    stepMatch(m);
    for (const e of m.events) if (e.type === 'blizzard') out.push({ phase: e.phase, at: m.time });
  }
  return out;
}

describe('Blizzards (doc 267)', () => {
  it('come the same for the same seed, announced twenty seconds before, and blow thirty-five', () => {
    const w = weather(3, 800);
    expect(w).toEqual(weather(3, 800));
    expect(w).not.toEqual(weather(4, 800));
    expect(w.slice(0, 3).map((x) => x.phase)).toEqual(['soon', 'on', 'over']);
    const [soon, on, over] = w;
    expect(on!.at).toBeGreaterThanOrEqual(BLIZZARD.first[0]);
    expect(on!.at).toBeLessThanOrEqual(BLIZZARD.first[1] + 0.1);
    expect(on!.at - soon!.at).toBeCloseTo(BLIZZARD.told, 0);
    expect(over!.at - on!.at).toBeCloseTo(BLIZZARD.lasts, 0);
  });

  it('bite twice as hard while they blow', () => {
    const m = winter();
    const calm = biteOf(m);
    m.cold!.storm = { next: m.time, left: 5, told: true };
    expect([blowing(m), biteOf(m)]).toEqual([true, calm * 2]);
    expect(blizzardIn(m)).toBe(0);
  });
});
