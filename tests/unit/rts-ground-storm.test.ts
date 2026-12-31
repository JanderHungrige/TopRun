import { describe, expect, it } from 'vitest';
import { frontAt, marksLeft, newGroundStorm, startStorm, stormAge, STORM_TIME, tailAt, thickness, wipeDue } from '../../src/game/rts/ground-storm';
import { GroundWear, WEAR_STEP } from '../../src/game/rts/ground-wear';

// The storm that wipes the tracks (doc 248).

const DT = 1 / 20;
const times = Array.from({ length: Math.ceil(STORM_TIME / DT) + 20 }, (_, i) => i * DT);

describe('RTS ground storm (doc 248)', () => {
  it('blows for five seconds, and no second one meanwhile', () => {
    const s = newGroundStorm();
    expect(stormAge(s, 30)).toBeNull();
    expect(startStorm(s, 30)).toBe(true);
    expect(startStorm(s, 32)).toBe(false);
    expect(stormAge(s, 34.9)).toBeCloseTo(4.9);
    expect(stormAge(s, 35)).toBeNull();
    expect(startStorm(s, 36)).toBe(true);
    expect(stormAge(s, 37)).toBeCloseTo(1);
  });

  it('sinks the marks to nothing before it wipes them, exactly once', () => {
    const s = newGroundStorm();
    startStorm(s, 0);
    let [before, wipes] = [1, 0];
    for (const now of times) {
      const left = marksLeft(s, now);
      if (wipes === 0) {
        expect(left).toBeLessThanOrEqual(before);
        before = left;
      } else expect(left).toBe(1);
      if (wipeDue(s, now)) {
        expect(left).toBeLessThan(0.02);
        wipes += 1;
      }
    }
    expect(wipes).toBe(1);
  });

  it('rolls in, stands thick over the ground when it is wiped, and is gone at the end', () => {
    expect(thickness(0)).toBe(0);
    expect(thickness(STORM_TIME)).toBe(0);
    const s = newGroundStorm();
    startStorm(s, 0);
    const at = times.find((now) => wipeDue(s, now)) ?? 0;
    expect(thickness(at)).toBeGreaterThan(0.95);
    for (const age of times) {
      expect(frontAt(age)).toBeGreaterThanOrEqual(tailAt(age));
      expect(thickness(age)).toBeLessThanOrEqual(1);
    }
  });

  it('leaves the worn ways fresh ground', () => {
    const w = new GroundWear(8);
    for (let i = 0; i < 5; i++) w.press(3, 3, WEAR_STEP);
    expect(w.at(3, 3)).toBeGreaterThan(0);
    w.clear();
    expect(w.at(3, 3)).toBe(0);
    expect(w.press(3, 3, 1).strength).toBe(1);
  });
});
