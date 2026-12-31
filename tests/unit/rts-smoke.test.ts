import { describe, expect, it } from 'vitest';
import { MAPS } from '../../src/data/rts/maps';
import { seesThing, updateVision } from '../../src/game/rts/fog';
import { addUnit, makeMatch, type Match, type Unit } from '../../src/game/rts/match';
import { issue } from '../../src/game/rts/match-orders';
import { tickMatch } from '../../src/game/rts/match-step';
import { orderSmoke, SMOKE_EVERY, SMOKE_LIFE, smokeWait, stepSmoke } from '../../src/game/rts/smoke';
import { SMOKE_RADIUS } from '../../src/game/rts/veil';

// Smoke shells (doc 260): a researched shell of the mortars and the artillery; hides both sides, drifts, thins out.

function match(smoke = 1): { m: Match; gun: Unit } {
  const m = makeMatch(MAPS.longgrass, 1);
  m.levels[0].smoke = smoke;
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return { m, gun: addUnit(m, 0, 'mortar', 20, 44) };
}

describe('Smoke shells (doc 260)', () => {
  it('need their research and a gun that has them', () => {
    const { m, gun } = match(0);
    expect(orderSmoke(m, 0, [gun.id], 25, 44)).toBe('kind');
    const other = match();
    const rifle = addUnit(other.m, 0, 'rifleman', 20, 45);
    expect(orderSmoke(other.m, 0, [rifle.id], 25, 44)).toBe('kind');
  });

  it('one shell a command, from the nearest gun that is ready; then the gun waits', () => {
    const { m, gun } = match();
    const far = addUnit(m, 0, 'mortar', 12, 44);
    expect(issue(m, 0, { type: 'smoke', ids: [gun.id, far.id], x: 25, y: 44 })).toBeNull();
    expect([gun.order.type, far.order.type]).toEqual(['smoke', 'idle']);
    for (let i = 0; i < 40; i++) tickMatch(m, []);
    expect(m.smokes).toHaveLength(1);
    expect(m.smokes[0]!.left).toBeLessThanOrEqual(SMOKE_LIFE);
    expect(gun.order.type).toBe('idle');
    expect(gun.charge).toBeGreaterThan(SMOKE_EVERY - 3);
    expect(smokeWait(m, 0, [gun.id, far.id])).toBe(0);
    far.hp = 0;
    expect(orderSmoke(m, 0, [gun.id], 25, 44)).toBe('wait');
  });

  it('hides who stands in it on both sides, vehicles too, but not from close by', () => {
    const { m } = match();
    const [ours, theirs] = [addUnit(m, 0, 'tank', 30, 44), addUnit(m, 1, 'walker', 36, 44)];
    updateVision(m);
    expect([seesThing(m, 1, ours), seesThing(m, 0, theirs)]).toEqual([true, true]);
    m.smokes.push({ side: 0, x: 30, y: 44, left: 10 }, { side: 0, x: 36, y: 44, left: 10 });
    updateVision(m);
    expect([seesThing(m, 1, ours), seesThing(m, 0, theirs)]).toEqual([false, false]);
    addUnit(m, 1, 'gunner', 31.2, 44);
    updateVision(m);
    expect(seesThing(m, 1, ours)).toBe(true);
    expect(SMOKE_RADIUS).toBeGreaterThan(2);
  });

  it('drifts with the wind and thins out', () => {
    const { m } = match();
    m.wind = { dir: 2, force: 2, left: 99, next: null };
    m.smokes.push({ side: 0, x: 30, y: 44, left: SMOKE_LIFE });
    for (let i = 0; i < 100; i++) stepSmoke(m, 0.05);
    expect([m.smokes[0]!.x > 32.5, m.smokes[0]!.y]).toEqual([true, 44]);
    for (let i = 0; i < 20 * SMOKE_LIFE; i++) stepSmoke(m, 0.05);
    expect(m.smokes).toEqual([]);
  });
});
