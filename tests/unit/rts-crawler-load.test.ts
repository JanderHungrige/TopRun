import { describe, expect, it } from 'vitest';
import { CARRY, FUEL_CARRY, haulOf, MINE_TIME, PUMP_TIME } from '../../src/data/rts/match-kinds';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { CrawlerLoads, easeLoad, EMPTY, loadOf, loadPoses, UNLOAD } from '../../src/game/rts/crawler-load';
import { addUnit, makeMatch, type Match, type Unit } from '../../src/game/rts/match';

// The mining crawler's hopper (doc 247).

const HAUL = haulOf('crawler');

function setup(): { m: Match; u: Unit; patch: number; vent: number } {
  const m = makeMatch(SKIRMISH_MAP, 1);
  const u = addUnit(m, 0, 'crawler', 10, 10);
  const [p, v] = [m.patches[0], m.vents[0]];
  if (!p || !v) throw new Error('a map without crystal or vent');
  return { m, u, patch: p.id, vent: v.id };
}

describe('RTS crawler load (doc 247)', () => {
  it('drives out empty and home full', () => {
    const { m, u, patch } = setup();
    u.order = { type: 'gather', patch, phase: 'go', t: 0 };
    expect(loadOf(m, u)).toEqual(EMPTY);
    [u.order.phase, u.carry] = ['back', CARRY * HAUL];
    expect(loadOf(m, u)).toEqual({ fuel: false, full: 1 });
    [u.carry, u.carryFuel] = [FUEL_CARRY * HAUL, true];
    expect(loadOf(m, u)).toEqual({ fuel: true, full: 1 });
  });

  it('fills while it mines or pumps, and only as far as there is something left', () => {
    const { m, u, patch, vent } = setup();
    const seen = [1, 0.75, 0.5, 0.25, 0].map((k) => {
      u.order = { type: 'gather', patch, phase: 'mine', t: MINE_TIME * HAUL * k };
      return loadOf(m, u).full;
    });
    seen.forEach((f, i) => expect(f).toBeCloseTo(i / 4, 5));
    u.order = { type: 'gather', patch: vent, phase: 'mine', t: (PUMP_TIME * HAUL) / 2 };
    expect(loadOf(m, u)).toMatchObject({ fuel: true });
    expect(loadOf(m, u).full).toBeCloseTo(0.5, 5);
    const p = m.patches[0];
    if (p) p.amount = (CARRY * HAUL) / 2;
    u.order = { type: 'gather', patch, phase: 'mine', t: 0 };
    expect(loadOf(m, u).full).toBeCloseTo(0.5, 5);
  });

  it('sinks at the drop-off instead of vanishing', () => {
    let l = { fuel: false, full: 1 };
    l = easeLoad(l, EMPTY, UNLOAD / 2);
    expect(l.full).toBeCloseTo(0.5, 5);
    expect(easeLoad(l, EMPTY, UNLOAD)).toEqual(EMPTY);
    expect(easeLoad(l, { fuel: false, full: 0.9 }, 0.1).full).toBe(0.9);
  });

  it('shows a picture for every filling, the next heap coming up over the last', () => {
    expect(loadPoses(EMPTY)).toEqual({ pose: null, next: 'ore1', mix: 0 });
    expect(loadPoses({ fuel: false, full: 0.5 })).toMatchObject({ pose: 'ore2', next: 'ore3', mix: 0 });
    expect(loadPoses({ fuel: false, full: 1 })).toMatchObject({ pose: 'ore4', next: null });
    expect(loadPoses({ fuel: true, full: 1 })).toMatchObject({ pose: 'fuel2', next: null });
    expect(loadPoses({ fuel: true, full: 0.45 }).mix).toBeGreaterThan(0.9);
  });

  it('keeps the crawlers’ loads by the match clock and forgets the lost ones', () => {
    const { m, u, patch } = setup();
    const loads = new CrawlerLoads();
    u.order = { type: 'gather', patch, phase: 'back', t: 0 };
    u.carry = CARRY * HAUL;
    loads.update(m);
    expect(loads.of(u.id).load.full).toBe(1);
    u.carry = 0;
    m.time += UNLOAD / 4;
    loads.update(m);
    expect(loads.of(u.id)).toMatchObject({ sinking: true });
    expect(loads.of(u.id).load.full).toBeCloseTo(0.75, 5);
    m.byId.delete(u.id);
    m.units = m.units.filter((x) => x !== u);
    loads.update(m);
    expect(loads.of(u.id).load).toEqual(EMPTY);
  });
});
