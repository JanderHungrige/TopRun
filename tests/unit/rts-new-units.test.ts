import { describe, expect, it } from 'vitest';
import { UNITS } from '../../src/data/rts/match-kinds';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { addBuilding, addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { hitFor } from '../../src/game/rts/match-combat';
import { issue } from '../../src/game/rts/match-orders';
import { stepMatch } from '../../src/game/rts/match-step';

// New units (doc 135): rocket troopers, mobile artillery with a minimum range, gunships; large targets.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20 && !m.result; i++) stepMatch(m);
};
/** An empty skirmish map; range tests turn the fog off (spotting is doc 139's, tested in rts-fog). */
const arena = (fog = true): Match => {
  const m = makeMatch(SKIRMISH_MAP, 1, { fog });
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
};

describe('New units (doc 135)', () => {
  it('a rocket hits large targets harder and reaches fliers; a bullet has no large bonus', () => {
    const m = arena();
    const brute = addUnit(m, 1, 'brute', 0, 0);
    const glider = addUnit(m, 1, 'glider', 2, 0);
    const rocket = UNITS.rocket.weapon;
    expect(hitFor(m, rocket, brute)).toBe(rocket.damage + (rocket.vsLarge ?? 0) - UNITS.brute.armour);
    expect(rocket.vsLarge).toBeGreaterThan(rocket.damage);
    expect(hitFor(m, rocket, glider)).toBe(rocket.damage);
    expect(hitFor(m, UNITS.rifleman.weapon, brute)).toBe(Math.max(0.5, UNITS.rifleman.weapon.damage - UNITS.brute.armour));
    const r = addUnit(m, 0, 'rocket', 30, 44);
    glider.x = 30;
    glider.y = 40;
    glider.order = { type: 'stop' };
    run(m, 2);
    expect(glider.hp).toBeLessThan(UNITS.glider.hp);
    expect(r.exp).toBeGreaterThan(0);
  });

  it('artillery shells a warrior 10 cells off and leaves one 2 cells off alone', () => {
    const m = arena(false);
    const a = addUnit(m, 0, 'artillery', 30, 46);
    a.order = { type: 'stop' };
    const far = addUnit(m, 1, 'warrior', 30, 35.5);
    far.order = { type: 'stop' };
    run(m, 1);
    expect(far.hp).toBeLessThan(UNITS.warrior.hp);
    const near = addUnit(m, 1, 'warrior', 32.5, 46);
    near.order = { type: 'stop' };
    far.hp = 0;
    run(m, 8);
    expect(near.hp).toBe(UNITS.warrior.hp);
    issue(m, 0, { type: 'attack', ids: [a.id], target: near.id });
    run(m, 4);
    expect(near.hp).toBe(UNITS.warrior.hp);
  });

  it('a gunship flies over a wall and kills warriors; a spitter can shoot it', () => {
    const m = arena();
    for (let x = 24; x <= 38; x++) addBuilding(m, 0, 'wall', x, 40, true);
    const g = addUnit(m, 0, 'gunship', 31, 44);
    const ws = [0, 1, 2].map((i) => addUnit(m, 1, 'warrior', 30 + i, 36));
    for (const w of ws) w.order = { type: 'stop' };
    issue(m, 0, { type: 'attackMove', ids: [g.id], x: 31, y: 34 });
    run(m, 20);
    expect(ws.every((w) => w.hp <= 0)).toBe(true);
    expect(g.hp).toBe(UNITS.gunship.hp);
    const s = addUnit(m, 1, 'spitter', g.x, g.y - 5);
    s.order = { type: 'stop' };
    g.order = { type: 'stop' };
    run(m, 3);
    expect(g.hp).toBeLessThan(UNITS.gunship.hp);
  });

  it('a rocket trooper goes into a bunker; artillery does not', () => {
    const m = arena();
    const bunker = addBuilding(m, 0, 'bunker', 30, 40, true);
    const r = addUnit(m, 0, 'rocket', 31, 44);
    const a = addUnit(m, 0, 'artillery', 33, 44);
    issue(m, 0, { type: 'enter', ids: [r.id, a.id], bunker: bunker.id });
    run(m, 5);
    expect(r.inside).toBe(bunker.id);
    expect(a.inside).toBe(0);
  });
});
