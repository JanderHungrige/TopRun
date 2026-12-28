import { describe, expect, it } from 'vitest';
import { BUILDINGS, UNITS } from '../../src/data/rts/match-kinds';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { addBuilding, addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { issue } from '../../src/game/rts/match-orders';
import { stepMatch } from '../../src/game/rts/match-step';
import { addWreck, RUBBLE_SHARE, WRECK_MAX, WRECK_SHARE } from '../../src/game/rts/wrecks';

// Wrecks and scrap (doc 157): what the dead leave, looting for scrap, salvaging for minerals, the map's heaps.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20 && !m.result; i++) stepMatch(m);
};
const arena = (family: 'swarm' | 'warpack' = 'warpack'): Match => {
  const m = makeMatch(SKIRMISH_MAP, 1, { family, fog: false });
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  for (const w of m.wrecks) m.byId.delete(w.id);
  m.wrecks = [];
  return m;
};

describe('Wrecks and scrap (doc 157)', () => {
  it('a dead tank leaves 40 % of its price, a rifle squad nothing, a barracks rubble at 25 %', () => {
    const m = arena();
    addUnit(m, 0, 'tank', 20, 20).hp = 0;
    addUnit(m, 0, 'rifleman', 24, 20).hp = 0;
    addBuilding(m, 0, 'barracks', 30, 40, true).hp = 0;
    stepMatch(m);
    const looks = m.wrecks.map((w) => [w.look, w.amount]);
    expect(looks).toContainEqual(['tank', Math.round(WRECK_SHARE * (UNITS.tank.cost + UNITS.tank.fuel))]);
    expect(looks).toContainEqual(['rubble', Math.round(RUBBLE_SHARE * BUILDINGS.barracks.cost)]);
    expect(m.wrecks).toHaveLength(2);
  });

  it('a scav brings scrap to the camp, a crawler minerals to the HQ, a drone is refused', () => {
    const m = arena();
    const camp = m.buildings.find((b) => b.kind === 'camp');
    if (!camp) throw new Error('no camp');
    const w = addWreck(m, camp.x - 3, camp.y + 3, 100, 'tank', 0);
    if (!w) throw new Error('no wreck');
    const scav = addUnit(m, 1, 'scav', camp.x - 2, camp.y + 2.5);
    expect(issue(m, 1, { type: 'gather', ids: [scav.id], patch: w.id })).toBeNull();
    const [fuel, minerals] = [m.fuel[1], m.minerals[1]];
    run(m, 12);
    expect(m.fuel[1]).toBeGreaterThan(fuel);
    expect(m.minerals[1]).toBe(minerals);
    const hq = m.buildings.find((b) => b.kind === 'hq');
    if (!hq) throw new Error('no hq');
    const v = addWreck(m, hq.x + 3, hq.y - 3, 100, 'heap', 0);
    if (!v) throw new Error('no wreck');
    const eng = addUnit(m, 0, 'crawler', hq.x + 2, hq.y - 2.5); // crawlers gather (doc 167)
    const before = m.minerals[0];
    issue(m, 0, { type: 'gather', ids: [eng.id], patch: v.id });
    run(m, 12);
    expect(m.minerals[0]).toBeGreaterThan(before);
    const s = arena('swarm');
    const x = addWreck(s, 30, 30, 50, 'heap', 0);
    const drone = addUnit(s, 1, 'drone', 31, 31);
    expect(issue(s, 1, { type: 'gather', ids: [drone.id], patch: x?.id ?? 0 })).toBe('kind');
  });

  it('an empty wreck goes, and past the limit the oldest battle wreck makes room', () => {
    const m = arena();
    const w = addWreck(m, 30, 30, 5, 'heap', 0);
    if (!w) throw new Error('no wreck');
    const scav = addUnit(m, 1, 'scav', 30.6, 30.6);
    issue(m, 1, { type: 'gather', ids: [scav.id], patch: w.id });
    run(m, 4);
    expect(m.wrecks.includes(w)).toBe(false);
    const first = addWreck(m, 10, 10, 50, 'tank', 0);
    for (let i = 1; i < WRECK_MAX; i++) addWreck(m, 10 + (i % 10), 12 + Math.floor(i / 10), 50, 'tank', 0);
    expect(m.wrecks).toHaveLength(WRECK_MAX);
    addWreck(m, 40, 40, 50, 'tank', 0);
    expect(m.wrecks).toHaveLength(WRECK_MAX);
    expect(m.wrecks.includes(first ?? w)).toBe(false);
  });

  it('the skirmish map starts with its five scrap heaps', () => {
    const m = makeMatch(SKIRMISH_MAP, 1, { family: 'warpack' });
    expect(m.wrecks.filter((w) => w.look === 'heap' && !w.battle)).toHaveLength(5);
  });
});
