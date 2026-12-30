import { describe, expect, it } from 'vitest';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { addBuilding, addUnit, makeMatch } from '../../src/game/rts/match';
import { AIR_RISE, boxSelect, intentAt, linePlan, sameKind, siteAt, thingAt } from '../../src/game/rts/match-intent';

// What taps and boxes mean in the match scene (docs 127, 132, 138).

const plain = { attack: false, command: false };

function setup() {
  const m = makeMatch(SKIRMISH_MAP, 1, { fog: false }); // picking what is hidden is doc 139's
  const hq = m.buildings[0];
  const crawler = m.units[0];
  const engineer = m.units.find((u) => u.kind === 'engineer'); // the pioneer team (doc 167)
  const rifle = addUnit(m, 0, 'rifleman', 30, 40);
  const tank = addUnit(m, 0, 'tank', 32, 40);
  const warrior = addUnit(m, 1, 'warrior', 36, 40);
  const site = addBuilding(m, 0, 'barracks', 20, 50, false);
  const patch = m.patches[0];
  if (!hq || !engineer || !crawler || !patch) throw new Error('setup');
  return { m, hq, engineer, crawler, rifle, tank, warrior, site, patch };
}

describe('Match intent: what is under a tap (doc 127)', () => {
  it('finds a unit a little north of its ground point, a building over its drawn height, a patch, or nothing', () => {
    const { m, rifle, hq, patch } = setup();
    expect(thingAt(m, 30, 39.8)).toBe(rifle);
    expect(thingAt(m, hq.x, hq.cy - 0.5)).toBe(hq);
    expect(thingAt(m, patch.x, patch.y)).toBe(patch);
    expect(thingAt(m, 40, 20)).toBeNull();
  });
});

describe('Match intent: boxes (doc 127)', () => {
  it('selects own units only, and own buildings when the box holds no units', () => {
    const { m, rifle, tank, hq } = setup();
    expect(boxSelect(m, 0, 29, 39, 37, 41)).toEqual([rifle.id, tank.id]);
    expect(boxSelect(m, 0, hq.cx, hq.cy, hq.cx + 3, hq.cy + 3)).toEqual([hq.id]);
    expect(sameKind(m, 0, 'tank', 0, 0, 64, 64)).toEqual([tank.id]);
    expect(siteAt('barracks', 10, 10)).toEqual({ cx: 9, cy: 9 });
  });
});

describe('Match intent: taps (doc 127)', () => {
  it('selects own things, attacks enemies, moves or attack-moves on the ground', () => {
    const { m, rifle, tank, warrior } = setup();
    const sel = [rifle.id, tank.id];
    expect(intentAt(m, 0, [], 30, 39.8, plain)).toEqual({ type: 'select', ids: [rifle.id] });
    expect(intentAt(m, 0, sel, 36, 39.8, plain)).toEqual({ type: 'order', command: { type: 'attack', ids: sel, target: warrior.id } });
    expect(intentAt(m, 0, sel, 40, 20, plain)).toEqual({ type: 'order', command: { type: 'move', ids: sel, x: 40, y: 20 } });
    expect(intentAt(m, 0, sel, 40, 20, { attack: true, command: false })).toMatchObject({ command: { type: 'attackMove' } });
    expect(intentAt(m, 0, sel, 30, 39.8, { attack: false, command: true })).toMatchObject({ command: { type: 'move' } });
  });

  it('sends crawlers to a patch, pioneers back to an own site; a selected building gets a rally point', () => {
    const { m, engineer, crawler, patch, site, hq } = setup();
    expect(intentAt(m, 0, [crawler.id], patch.x, patch.y, plain)).toEqual({ type: 'order', command: { type: 'gather', ids: [crawler.id], patch: patch.id } });
    expect(intentAt(m, 0, [crawler.id], site.x, site.y, plain)).toEqual({ type: 'select', ids: [site.id] });
    expect(intentAt(m, 0, [engineer.id], site.x, site.y, plain)).toEqual({ type: 'order', command: { type: 'resume', ids: [engineer.id], site: site.id } });
    expect(intentAt(m, 0, [hq.id], 20, 44, plain)).toEqual({ type: 'order', command: { type: 'rally', id: hq.id, x: 20, y: 44, patch: 0 } });
    expect(intentAt(m, 0, [hq.id], patch.x, patch.y, plain)).toMatchObject({ command: { type: 'rally', patch: patch.id } });
  });

  it('shows an enemy when nothing of ours is selected, and does nothing on empty ground', () => {
    const { m, warrior } = setup();
    expect(intentAt(m, 0, [], 36, 39.8, plain)).toEqual({ type: 'select', ids: [warrior.id] });
    expect(intentAt(m, 0, [], 40, 20, plain)).toEqual({ type: 'none' });
  });
});

describe('Match intent: defences (doc 132)', () => {
  it('pioneers mend a damaged own building; riflemen go into an own bunker', () => {
    const { m, engineer, rifle } = setup();
    const wall = addBuilding(m, 0, 'wall', 26, 44, true);
    const bunker = addBuilding(m, 0, 'bunker', 22, 40, true);
    expect(intentAt(m, 0, [engineer.id], 26.5, 44.5, plain)).toEqual({ type: 'select', ids: [wall.id] });
    wall.hp = 100;
    expect(intentAt(m, 0, [engineer.id], 26.5, 44.5, plain))
      .toEqual({ type: 'order', command: { type: 'repair', ids: [engineer.id], target: wall.id } });
    expect(intentAt(m, 0, [rifle.id], 23, 41, plain)).toEqual({ type: 'order', command: { type: 'enter', ids: [rifle.id], bunker: bunker.id } });
    bunker.hp = 100;
    expect(intentAt(m, 0, [engineer.id], 23, 41, plain))
      .toEqual({ type: 'order', command: { type: 'repair', ids: [engineer.id], target: bunker.id } });
    expect(intentAt(m, 0, [engineer.id, rifle.id], 23, 41, plain))
      .toEqual({ type: 'order', command: { type: 'enter', ids: [engineer.id, rifle.id], bunker: bunker.id } });
  });

  it('picks a glider where it is drawn, above its shadow; units in a bunker cannot be picked', () => {
    const { m, rifle } = setup();
    const g = addUnit(m, 1, 'glider', 40, 30);
    expect(thingAt(m, 40, 30 - AIR_RISE - 0.3)).toBe(g);
    expect(thingAt(m, 40, 30)).toBeNull();
    rifle.inside = 99;
    expect(thingAt(m, 30, 39.8)).toBeNull();
    expect(boxSelect(m, 0, 29, 39, 31, 41)).toEqual([]);
  });

  it('plans a line: open cells as far as the minerals go, with its price', () => {
    const { m } = setup();
    m.minerals[0] = 70;
    const plan = linePlan(m, 0, 'wall', { cx: 26, cy: 44 }, { cx: 30, cy: 44 });
    expect(plan.cells).toHaveLength(5);
    expect(plan.count).toBe(2);
    expect(plan.cost).toBe(60);
    expect(plan.cells.map((c) => c.ok)).toEqual([true, true, false, false, false]);
  });
});

describe('Match intent: fuel (doc 138)', () => {
  it('finds a vent under a tap; crawlers tapping an own finished pump or its vent go pumping', () => {
    const { m, crawler: engineer } = setup();
    const v = m.vents[0];
    if (!v) throw new Error('setup');
    expect(thingAt(m, v.x, v.y)).toBe(v);
    expect(intentAt(m, 0, [engineer.id], v.x, v.y, plain)).toMatchObject({ type: 'order', command: { type: 'move' } });
    const pump = addBuilding(m, 0, 'pump', v.cx, v.cy, true);
    expect(thingAt(m, v.x, v.y)).toBe(pump);
    expect(intentAt(m, 0, [engineer.id], v.x, v.y, plain)).toEqual({ type: 'order', command: { type: 'gather', ids: [engineer.id], patch: v.id } });
    expect(intentAt(m, 0, [], v.x, v.y, plain)).toEqual({ type: 'select', ids: [pump.id] });
  });

  it('prices a line in minerals only and refuses one the side cannot pay', () => {
    const { m } = setup();
    m.minerals[0] = 35;
    expect(linePlan(m, 0, 'sandbags', { cx: 30, cy: 46 }, { cx: 36, cy: 46 })).toMatchObject({ count: 2, cost: 30 });
  });
});

describe('Match intent: flat own works under a tap (docs 149, 183)', () => {
  it('sends the chosen units onto an own camo net or trench (infantry into it), and picks the net with nothing chosen', () => {
    const { m, rifle, tank } = setup();
    const net = addBuilding(m, 0, 'net', 30, 44, true);
    expect(intentAt(m, 0, [rifle.id, tank.id], 31.5, 45.5, plain)).toEqual({
      type: 'order', command: { type: 'move', ids: [rifle.id, tank.id], x: 31.5, y: 45.5 },
    });
    const trench = addBuilding(m, 0, 'trench', 26, 44, true);
    expect(intentAt(m, 0, [tank.id], 26.5, 44.5, plain)).toMatchObject({ type: 'order', command: { type: 'move' } });
    // infantry goes down into it (doc 252)
    expect(intentAt(m, 0, [rifle.id], 26.5, 44.5, plain)).toEqual({ type: 'order', command: { type: 'man', ids: [rifle.id], trench: trench.id } });
    expect(intentAt(m, 0, [], 31.5, 45.5, plain)).toEqual({ type: 'select', ids: [net.id] });
  });
});
