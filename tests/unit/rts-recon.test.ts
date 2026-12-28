import { describe, expect, it } from 'vitest';
import { UNITS } from '../../src/data/rts/match-kinds';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { seesThing, sees } from '../../src/game/rts/fog';
import { addBuilding, addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { hitFor } from '../../src/game/rts/match-combat';
import { issue } from '../../src/game/rts/match-orders';
import { stepMatch } from '../../src/game/rts/match-step';
import { CAMO_AFTER, FLARE_EVERY, FLARE_LIFE, FLARE_REACH, flareWait } from '../../src/game/rts/recon';

// Recon (doc 169): long guns need sight of buildings too, the scout buggy's flares, the sniper team's camouflage.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < Math.max(1, seconds * 20) && !m.result; i++) stepMatch(m);
};
function arena(fog = true): Match {
  const m = makeMatch(SKIRMISH_MAP, 1, { fog });
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
}

describe('Recon: long guns need sight (doc 169)', () => {
  it('artillery ordered on a remembered building in the fog closes in instead of firing', () => {
    const m = arena();
    const nest = addBuilding(m, 1, 'nest', 29, 35, true);
    m.memory[0].set(nest.id, { ...nest, queue: [], rally: null });
    const a = addUnit(m, 0, 'artillery', 30, 47);
    expect(issue(m, 0, { type: 'attack', ids: [a.id], target: nest.id })).toBeNull();
    run(m, 1);
    expect(nest.hp).toBe(800);
    expect(a.y).toBeLessThan(46.8);
  });

  it('artillery holding its ground shells a building in the fog once a buggy sees it', () => {
    const m = arena();
    const nest = addBuilding(m, 1, 'nest', 29, 35, true);
    const a = addUnit(m, 0, 'artillery', 30, 47);
    a.order = { type: 'stop' };
    run(m, 4);
    expect(nest.hp).toBe(800);
    addUnit(m, 0, 'buggy', 30, 45);
    run(m, 4);
    expect(nest.hp).toBeLessThan(800);
  });
});

describe('Recon: flares (doc 169)', () => {
  it('a flare lights the fog round where it lands for its life; one aimed too far lands at reach', () => {
    const m = arena();
    const b = addUnit(m, 0, 'buggy', 30, 50);
    b.order = { type: 'stop' };
    run(m, 0.2);
    expect(sees(m, 0, 30, 50 - FLARE_REACH - 4)).toBe(false);
    expect(issue(m, 0, { type: 'flare', ids: [b.id], x: 30, y: 10 })).toBeNull();
    const f = m.flares[0];
    expect(f && Math.hypot(f.x - 30, f.y - (50 - FLARE_REACH))).toBeLessThan(0.01);
    expect(m.events.some((e) => e.type === 'flare')).toBe(true);
    run(m, 0.2);
    expect(sees(m, 0, 30, 50 - FLARE_REACH - 4)).toBe(true);
    run(m, FLARE_LIFE);
    expect(m.flares).toHaveLength(0);
    expect(sees(m, 0, 30, 50 - FLARE_REACH - 4)).toBe(false);
  });

  it('the buggy waits 30 s for the next one; no buggy, no flare', () => {
    const m = arena();
    const b = addUnit(m, 0, 'buggy', 30, 50);
    const r = addUnit(m, 0, 'rifleman', 31, 50);
    expect(issue(m, 0, { type: 'flare', ids: [r.id], x: 30, y: 40 })).toBe('kind');
    expect(flareWait(m, 0, [r.id])).toBeNull();
    expect(issue(m, 0, { type: 'flare', ids: [r.id, b.id], x: 30, y: 40 })).toBeNull();
    expect(issue(m, 0, { type: 'flare', ids: [b.id], x: 30, y: 40 })).toBe('wait');
    expect(flareWait(m, 0, [b.id])).toBe(FLARE_EVERY);
    run(m, FLARE_EVERY + 0.1);
    expect(flareWait(m, 0, [b.id])).toBe(0);
    expect(issue(m, 0, { type: 'flare', ids: [b.id], x: 30, y: 40 })).toBeNull();
  });
});

describe('Recon: the sniper team (doc 169)', () => {
  it('hides after standing still and holding fire, cannot then be seen or ordered on, and shows again when an enemy comes close', () => {
    const m = arena(false);
    const s = addUnit(m, 0, 'sniper', 30, 46);
    const w = addUnit(m, 1, 'warrior', 30, 35);
    [s.order, w.order] = [{ type: 'stop' }, { type: 'stop' }];
    run(m, CAMO_AFTER + 0.5);
    expect(s.hidden).toBe(true);
    expect(seesThing(m, 1, s)).toBe(false);
    expect(seesThing(m, 0, s)).toBe(true);
    expect(issue(m, 1, { type: 'attack', ids: [w.id], target: s.id })).toBe('kind');
    [w.x, w.y, w.px, w.py] = [30, 43.5, 30, 43.5];
    run(m, 0.25);
    expect(s.hidden).toBe(false);
  });

  it('shows itself by moving or by firing', () => {
    const m = arena(false);
    const s = addUnit(m, 0, 'sniper', 30, 46);
    s.order = { type: 'stop' };
    run(m, CAMO_AFTER + 0.5);
    expect(s.hidden).toBe(true);
    issue(m, 0, { type: 'move', ids: [s.id], x: 30, y: 49 });
    run(m, 0.1);
    expect(s.hidden).toBe(false);
    run(m, CAMO_AFTER + 2);
    expect(s.hidden).toBe(true);
    const w = addUnit(m, 1, 'warrior', 30, 42);
    w.order = { type: 'stop' };
    run(m, 0.5);
    expect(s.dealt).toBeGreaterThan(0);
    expect(s.hidden).toBe(false);
    expect(s.still).toBeLessThan(1);
  });

  it('its shot is deadly to infantry and hardly scratches a tank', () => {
    const m = arena(false);
    const gun = UNITS.sniper.weapon;
    const rifle = addUnit(m, 1, 'warrior', 30, 40);
    const tank = addUnit(m, 1, 'tank', 32, 40);
    expect(hitFor(m, gun, rifle)).toBeGreaterThan(5 * hitFor(m, gun, tank));
    expect(hitFor(m, gun, rifle)).toBeGreaterThanOrEqual(30);
  });
});
