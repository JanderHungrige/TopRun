import { describe, expect, it } from 'vitest';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { mainOf } from '../../src/game/rts/brain-kit';
import { armyIds } from '../../src/game/rts/control-groups';
import { addUnit, makeMatch } from '../../src/game/rts/match';
import {
  RADIAL_CHOICES, RADIAL_IN, RADIAL_OUT, radialCentre, radialOrders, wedgeAngle, wedgeAt,
} from '../../src/game/rts/radial';

// The touch radial (doc 178): a long press opens a ring of five big orders while time runs at a quarter.

const c = { x: 640, y: 360 };
const onRing = (i: number, r = (RADIAL_IN + RADIAL_OUT) / 2) => ({ x: c.x + Math.sin(wedgeAngle(i)) * r, y: c.y - Math.cos(wedgeAngle(i)) * r });

describe('Touch radial (doc 178)', () => {
  it('finds the wedge under each label, cancel in the middle, nothing outside', () => {
    expect(RADIAL_CHOICES).toEqual(['attack', 'move', 'retreat', 'stop', 'army']);
    RADIAL_CHOICES.forEach((choice, i) => {
      expect(wedgeAt(c, onRing(i))).toBe(choice);
      expect(wedgeAt(c, onRing(i, RADIAL_IN + 2))).toBe(choice); // the whole depth of the wedge counts
      expect(wedgeAt(c, onRing(i, RADIAL_OUT - 2))).toBe(choice);
    });
    expect(wedgeAt(c, { x: c.x, y: c.y - RADIAL_OUT * 0.6 })).toBe('attack'); // straight up
    expect(wedgeAt(c, c)).toBe('cancel');
    expect(wedgeAt(c, { x: c.x + 20, y: c.y + 20 })).toBe('cancel');
    expect(wedgeAt(c, { x: c.x + RADIAL_OUT + 5, y: c.y })).toBeNull();
  });

  it('keeps the ring on screen, below the top bar and above the panel', () => {
    expect(radialCentre({ x: 640, y: 360 })).toEqual({ x: 640, y: 360 });
    expect(radialCentre({ x: 10, y: 70 })).toEqual({ x: 160, y: 210 });
    expect(radialCentre({ x: 1270, y: 700 })).toEqual({ x: 1120, y: 460 });
    const low = radialCentre({ x: 640, y: 700 });
    expect(low.y - RADIAL_OUT).toBeGreaterThanOrEqual(56);
    expect(low.y + RADIAL_OUT).toBeLessThanOrEqual(618);
  });

  it('orders the selection’s own units; enemies and buildings are left out; nothing selected means the army', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    const [a, b] = [addUnit(m, 0, 'rifleman', 20, 40), addUnit(m, 0, 'tank', 22, 40)];
    const enemy = addUnit(m, 1, 'warrior', 30, 40);
    const hq = mainOf(m, 0)!;
    const at = { x: 33, y: 28 };
    expect(radialOrders(m, [a.id, enemy.id, hq.id], 'attack', at)).toEqual({ ids: [a.id], commands: [{ type: 'attackMove', ids: [a.id], x: 33, y: 28 }] });
    expect(radialOrders(m, [a.id, b.id], 'move', at).commands).toEqual([{ type: 'move', ids: [a.id, b.id], x: 33, y: 28 }]);
    expect(radialOrders(m, [b.id], 'stop', at).commands).toEqual([{ type: 'stop', ids: [b.id] }]);
    const none = radialOrders(m, [], 'attack', at);
    expect(none.ids).toEqual(armyIds(m));
    expect(none.ids).toContain(a.id);
    expect(none.ids).toContain(b.id);
  });

  it('retreats in front of the HQ, and not at all without one', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    const a = addUnit(m, 0, 'rifleman', 20, 40);
    const hq = mainOf(m, 0)!;
    expect(radialOrders(m, [a.id], 'retreat', { x: 0, y: 0 }).commands).toEqual([{ type: 'move', ids: [a.id], x: hq.x, y: hq.y + 3 }]);
    m.buildings.splice(m.buildings.indexOf(hq), 1);
    expect(radialOrders(m, [a.id], 'retreat', { x: 0, y: 0 }).commands).toEqual([]);
  });

  it('sends the whole army whatever is selected; workers stay home; no army, no order', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    const workers = m.units.filter((u) => u.side === 0).map((u) => u.id);
    expect(radialOrders(m, workers, 'army', { x: 5, y: 5 })).toEqual({ ids: [], commands: [] }); // only workers on the field
    const [a, b] = [addUnit(m, 0, 'rifleman', 20, 40), addUnit(m, 0, 'tank', 22, 40)];
    const r = radialOrders(m, [a.id], 'army', { x: 5, y: 5 });
    expect(r.ids).toEqual([a.id, b.id]);
    expect(r.commands).toEqual([{ type: 'attackMove', ids: [a.id, b.id], x: 5, y: 5 }]);
  });
});
