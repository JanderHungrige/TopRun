import { describe, expect, it } from 'vitest';
import { BUILDINGS, type BuildingKind } from '../../src/data/rts/match-kinds';
import { ARMS, TIERS } from '../../src/data/rts/site-art';
import { bays, CRANE_ROUND, craneAt, siteStage, worked } from '../../src/game/rts/site-stage';

const STEPS = Array.from({ length: 101 }, (_, i) => i / 100);

describe('building sites (doc 249)', () => {
  it('goes from the ground over the frame to the walls, and nothing ever shrinks', () => {
    for (const kind of Object.keys(BUILDINGS) as BuildingKind[]) {
      const all = STEPS.map((p) => siteStage(kind, p));
      for (const key of ['ground', 'frame', 'walls', 'tiers'] as const) {
        all.forEach((s, i) => i && expect(s[key], `${kind} ${key}`).toBeGreaterThanOrEqual((all[i - 1] ?? s)[key]));
      }
      expect(all[0]).toMatchObject({ ground: 0, frame: 0, walls: 0, tiers: 0 });
      expect(all[100]).toMatchObject({ ground: 1, walls: 1, tiers: TIERS[kind] ?? 0 });
    }
    expect(siteStage('barracks', 0.2)).toMatchObject({ walls: 0, tiers: 1, scaffold: true, crane: true });
    expect(siteStage('depot', 0.6)).toMatchObject({ frame: 1, tiers: 2 });
  });

  it('gives low works no scaffold and the Warpacks no crane', () => {
    for (const kind of ['mg', 'bunker', 'flak', 'net', 'wall', 'trench'] as const) {
      expect(siteStage(kind, 0.8), kind).toMatchObject({ scaffold: false, tiers: 0, frame: 0, crane: false });
    }
    expect(siteStage('camp', 0.8)).toMatchObject({ scaffold: true, crane: false });
    expect(siteStage('generator', 0.8)).toMatchObject({ scaffold: true, crane: false });
  });

  it('closes the walls bay by bay in whole courses', () => {
    const rows = STEPS.map((w) => bays(7, w, 12, 8));
    rows.forEach((r, i) => r.forEach((h, k) => {
      expect(h * 8).toBeCloseTo(Math.round(h * 8));
      if (i) expect(h).toBeGreaterThanOrEqual(rows[i - 1]?.[k] ?? 0);
    }));
    expect(new Set(rows[50]).size).toBeGreaterThan(2);
    expect(rows[0]?.every((h) => h === 0)).toBe(true);
    expect(rows[100]?.every((h) => h === 1)).toBe(true);
  });

  it('swings the crane within its frames and without a jump', () => {
    let last = craneAt(0, 3, 0.4);
    for (let t = 0; t < CRANE_ROUND * 3; t += 0.05) {
      const c = craneAt(t, 3, 0.4);
      expect(c.arm).toBeGreaterThanOrEqual(0);
      expect(c.arm).toBeLessThan(ARMS);
      expect(Math.abs(c.arm - last.arm)).toBeLessThanOrEqual(2);
      expect(Math.abs(c.hook - last.hook)).toBeLessThan(0.12);
      last = c;
    }
  });

  it('knows a site nobody works on', () => {
    expect(worked(100, 99)).toBe(true);
    expect(worked(100, 60)).toBe(false);
    expect(worked(3, -1)).toBe(false);
  });
});
