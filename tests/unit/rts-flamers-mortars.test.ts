import { describe, expect, it } from 'vitest';
import { BUILDINGS, UNITS } from '../../src/data/rts/match-kinds';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { addBuilding, addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { coverOf } from '../../src/game/rts/match-combat';
import { refreshCover } from '../../src/game/rts/match-defence';
import { issue } from '../../src/game/rts/match-orders';
import { stepMatch } from '../../src/game/rts/match-step';
import { locked } from '../../src/game/rts/match-tech';
import { explosive } from '../../src/game/rts/glow-burn';
import { soundOf } from '../../src/scenes/rts/match-events';
import { FIRE_LIFE, isFireFx } from '../../src/render/rts/fire-look';

// The flame team and the mortar team (doc 188): made at the barracks, the mortar only with an armoury; fire splashes
// and ignores cover; the mortar lobs from far, cannot hit what stands close and breaks buildings. Set up in the open
// south of the ridge, with the starting workers taken off.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20 && !m.result; i++) stepMatch(m);
};
const arena = (): Match => {
  const m = makeMatch(SKIRMISH_MAP, 1);
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
};

describe('Flame and mortar teams: making them (doc 188)', () => {
  it('the barracks trains both; the flame team needs nothing more, the mortar team an armoury', () => {
    expect(BUILDINGS.barracks.trains).toEqual(expect.arrayContaining(['flamer', 'mortar']));
    const m = arena();
    expect(locked(m, 0, 'flamer')).toBe(false);
    expect(locked(m, 0, 'mortar')).toBe(true);
    addBuilding(m, 0, 'armoury', 20, 44, true);
    expect(locked(m, 0, 'mortar')).toBe(false);
  });
});

describe('Flame team (doc 188)', () => {
  it('one burst burns two warriors standing together', () => {
    const m = arena();
    const f = addUnit(m, 0, 'flamer', 30, 40);
    const ws = [addUnit(m, 1, 'warrior', 32, 40), addUnit(m, 1, 'warrior', 32.6, 40.3)];
    for (const w of ws) [w.hp, w.order] = [1000, { type: 'stop' }];
    issue(m, 0, { type: 'attack', ids: [f.id], target: ws[0]?.id ?? 0 });
    run(m, 0.6);
    expect(ws.every((w) => w.hp < 1000)).toBe(true);
  });

  it('fire takes no notice of a trench, and it burns the glow like every blast', () => {
    const m = arena();
    addBuilding(m, 0, 'trench', 30, 40, true);
    refreshCover(m);
    const r = addUnit(m, 0, 'rifleman', 30.5, 40.5);
    expect(coverOf(m, UNITS.spitter.weapon, r)).toBeLessThan(1);
    expect(coverOf(m, UNITS.flamer.weapon, r)).toBe(1);
    expect(explosive(UNITS.flamer.weapon)).toBe(true);
  });

  it('it reaches only 2.5 cells', () => {
    const m = arena();
    const f = addUnit(m, 0, 'flamer', 30, 40);
    const w = addUnit(m, 1, 'warrior', 34, 40);
    [w.hp, w.order, f.order] = [1000, { type: 'stop' }, { type: 'stop' }];
    run(m, 2);
    expect(w.hp).toBe(1000);
  });
});

describe('Mortar team (doc 188)', () => {
  it('lobs at a warrior 8 cells off, but not at one that stands inside its least range', () => {
    const m = arena();
    const far = addUnit(m, 0, 'mortar', 30, 40);
    const w = addUnit(m, 1, 'warrior', 38, 40);
    [w.hp, w.order, far.order] = [1000, { type: 'stop' }, { type: 'stop' }];
    run(m, 1);
    expect(w.hp).toBeLessThan(1000);
    const m2 = arena();
    const near = addUnit(m2, 0, 'mortar', 30, 40);
    const w2 = addUnit(m2, 1, 'warrior', 31.5, 40);
    [w2.hp, w2.order, near.order] = [1000, { type: 'stop' }, { type: 'stop' }];
    issue(m2, 0, { type: 'attack', ids: [near.id], target: w2.id });
    run(m2, 0.5);
    expect(w2.hp).toBe(1000);
  });

  it('a shell does six times its damage to a building', () => {
    expect(UNITS.mortar.weapon.vsBuilding).toBe(6);
    const m = arena();
    const mo = addUnit(m, 0, 'mortar', 30, 40);
    const camp = addBuilding(m, 1, 'pit', 36, 39, true);
    const hp = camp.hp;
    issue(m, 0, { type: 'attack', ids: [mo.id], target: camp.id });
    run(m, 0.5);
    expect(hp - camp.hp).toBeGreaterThan(UNITS.mortar.weapon.damage * 2);
  });
});

describe('Flame and mortar teams: look and sound (doc 191)', () => {
  it('a flame jet and a mortar shot have an effect and a sound of their own where the commander sees them', () => {
    for (const look of ['flame', 'mortar'] as const) {
      const shot = { type: 'shot', side: 0, look, x0: 1, y0: 1, x1: 4, y1: 1, n: 2 } as const;
      expect([soundOf(shot, true), soundOf(shot, false)]).toEqual([look, null]);
      expect(isFireFx(look)).toBe(true);
      expect(FIRE_LIFE[look]).toBeLessThan(2);
    }
  });
});
