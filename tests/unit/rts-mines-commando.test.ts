import { describe, expect, it } from 'vitest';
import { BUILDINGS } from '../../src/data/rts/match-kinds';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { blastOf, FUSE, PLANT, RECHARGE } from '../../src/game/rts/charges';
import { addBuilding, addUnit, makeMatch, setCells, type Match } from '../../src/game/rts/match';
import { issue } from '../../src/game/rts/match-orders';
import { stepMatch } from '../../src/game/rts/match-step';
import { locked } from '../../src/game/rts/match-tech';
import { FIELD, FIELD_COST, MINE_DAMAGE, minesSeenBy, SPREAD } from '../../src/game/rts/mines';
import { markHidden } from '../../src/game/rts/recon';

// The minelayer (doc 195) and the commando team (doc 196): the minelayer from the depot with an armoury lays fields of
// four mines that only the enemy's ground units set off; the commando team from the barracks with a lab hides on the
// move and blows up enemy buildings with charges. Set up in the open south of the ridge, workers taken off.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20 && !m.result; i++) stepMatch(m);
};
const arena = (): Match => {
  const m = makeMatch(SKIRMISH_MAP, 1);
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
};

describe('Minelayer and commando: making them (docs 195, 196)', () => {
  it('the depot makes the minelayer with an armoury, the barracks the commando team with a lab', () => {
    expect(BUILDINGS.depot.trains).toContain('minelayer');
    expect(BUILDINGS.barracks.trains).toContain('commando');
    const m = arena();
    expect([locked(m, 0, 'minelayer'), locked(m, 0, 'commando')]).toEqual([true, true]);
    addBuilding(m, 0, 'armoury', 20, 44, true);
    addBuilding(m, 0, 'lab', 24, 44, true);
    expect([locked(m, 0, 'minelayer'), locked(m, 0, 'commando')]).toEqual([false, false]);
  });
});

describe('Minefields (doc 195)', () => {
  it('MINES lays four mines on the corners round the spot and pays when the first goes down', () => {
    const m = arena();
    const l = addUnit(m, 0, 'minelayer', 30, 40);
    const before = m.minerals[0];
    expect(issue(m, 0, { type: 'mines', ids: [l.id], x: 30.5, y: 44.5 })).toBeNull();
    run(m, 8);
    expect(m.mines.length).toBe(FIELD);
    expect(m.minerals[0]).toBe(before - FIELD_COST);
    for (const mine of m.mines) expect([Math.abs(mine.x - 30.5), Math.abs(mine.y - 44.5)]).toEqual([SPREAD, SPREAD].map((d) => expect.closeTo(d, 5)));
    expect(l.order.type).toBe('idle');
  });

  it('without the minerals the layer stands and lays nothing; a spot nobody can stand on is refused', () => {
    const m = arena();
    const l = addUnit(m, 0, 'minelayer', 30, 40);
    m.minerals[0] = FIELD_COST - 1;
    issue(m, 0, { type: 'mines', ids: [l.id], x: 30.5, y: 43.5 });
    run(m, 5);
    expect(m.mines).toEqual([]);
    expect(m.events.some((e) => e.type === 'refused' && e.side === 0 && e.reason === 'cost')).toBe(true);
    setCells(m, 36, 36, 1, true);
    expect(issue(m, 0, { type: 'mines', ids: [l.id], x: 36.5, y: 36.5 })).toBe('place');
  });

  it('an enemy walking onto a mine sets it off: it and its neighbour are hurt, one further off is not', () => {
    const m = arena();
    m.mines.push({ side: 0, x: 30.5, y: 40.5 });
    const w = addUnit(m, 1, 'warrior', 30.5, 41.5);
    const near = addUnit(m, 1, 'warrior', 31.5, 41.8);
    const far = addUnit(m, 1, 'warrior', 34, 44);
    issue(m, 1, { type: 'move', ids: [w.id], x: 30.5, y: 39 });
    run(m, 1);
    expect(m.mines).toEqual([]);
    expect(w.hp).toBeLessThanOrEqual(70 - (MINE_DAMAGE - 1) + 0.01);
    expect(near.hp).toBeLessThan(70);
    expect(far.hp).toBe(70);
    expect(m.events.some((e) => e.type === 'mine')).toBe(true);
  });

  it('a flier and the side\'s own units pass safely, and the enemy never sees a mine', () => {
    const m = arena();
    m.mines.push({ side: 0, x: 30.5, y: 40.5 });
    addUnit(m, 1, 'glider', 30.5, 40.5);
    addUnit(m, 0, 'rifleman', 30.5, 40.6);
    run(m, 0.5);
    expect(m.mines.length).toBe(1);
    expect(minesSeenBy(m, 1)).toEqual([]);
    expect(minesSeenBy(m, 0).length).toBe(1);
  });
});

describe('Commando team (doc 196)', () => {
  it('hides on the move once quiet; an enemy unit close by gives it away, an enemy building does not', () => {
    const m = arena();
    const c = addUnit(m, 0, 'commando', 30, 46);
    issue(m, 0, { type: 'move', ids: [c.id], x: 40, y: 46 });
    run(m, 3.5);
    expect(c.moving).toBe(true);
    expect(c.hidden).toBe(true);
    addBuilding(m, 1, 'pit', Math.floor(c.x) + 1, Math.floor(c.y) - 1, true);
    markHidden(m);
    expect(c.hidden).toBe(true);
    const sniper = addUnit(m, 0, 'sniper', c.x - 0.5, c.y);
    sniper.still = 5;
    markHidden(m);
    expect(sniper.hidden).toBe(false); // the sniper is seen next to an enemy building
    addUnit(m, 1, 'warrior', c.x, c.y + 1.5);
    markHidden(m);
    expect(c.hidden).toBe(false);
  });

  it('CHARGE: it walks to an enemy building holding its fire, plants, and the charge goes off after the fuse', () => {
    const m = arena();
    const c = addUnit(m, 0, 'commando', 30, 46);
    const pit = addBuilding(m, 1, 'pit', 34, 44, true);
    const hp = pit.hp;
    expect(issue(m, 0, { type: 'charge', ids: [c.id], target: pit.id })).toBeNull();
    let planted = -1;
    for (let i = 0; i < 20 * 20 && planted < 0; i++) {
      stepMatch(m);
      if (m.charges.length > 0) planted = m.time;
    }
    expect(planted).toBeGreaterThan(PLANT);
    expect(pit.hp).toBe(hp); // no shot gave it away
    expect(c.order.type).toBe('idle');
    expect(c.charge).toBeGreaterThan(RECHARGE - 0.1); // the next charge in 30 s (one tick has counted already)
    run(m, FUSE - 0.2);
    expect(pit.hp).toBe(hp);
    run(m, 0.4);
    expect(hp - pit.hp).toBeCloseTo(blastOf(pit), 5);
    expect(blastOf(pit)).toBe(400);
    expect(issue(m, 0, { type: 'charge', ids: [c.id], target: pit.id })).toBe('wait');
  });

  it('CHARGE on a building of its own side is refused', () => {
    const m = arena();
    const c = addUnit(m, 0, 'commando', 30, 46);
    const own = addBuilding(m, 0, 'barracks', 34, 44, true);
    expect(issue(m, 0, { type: 'charge', ids: [c.id], target: own.id })).toBe('kind');
  });
});
