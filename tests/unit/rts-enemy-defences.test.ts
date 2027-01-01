import { describe, expect, it } from 'vitest';
import { FAMILIES, FAMILY, type Family } from '../../src/data/rts/families';
import { HIVES } from '../../src/data/rts/difficulty';
import { PACKS } from '../../src/data/rts/difficulty-packs';
import { STEWARDS } from '../../src/data/rts/difficulty-stewards';
import { GUARDS, SWARM_GUARDS, type GuardParams } from '../../src/data/rts/guards';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { BUILDINGS, canHit, type BuildingKind } from '../../src/data/rts/match-kinds';
import { putIdleToWork } from '../../src/game/rts/brain-kit';
import { fortify, newWatch, nextGuard } from '../../src/game/rts/enemy-fortify';
import { addBuilding, addUnit, makeMatch, type Match } from '../../src/game/rts/match';

// The enemy families' defences (doc 218): two kinds each that hit what they should, built by one shared rule by the
// difficulty — none on Easy, one at a time, not before their time, anti-air once a commander flier is seen, none while
// the base is under attack, one more at each outpost on the harder difficulties.

const NOTHING = { cost: 0, fuel: 0 };

function match(family: Family, time = 900): Match {
  const m = makeMatch(SKIRMISH_MAP, 1, { fog: false, family });
  m.time = time;
  m.minerals[1] = 5000;
  m.fuel[1] = 5000;
  putIdleToWork(m, 1);
  return m;
}

const orders = (m: Match, kind: BuildingKind): number =>
  m.units.filter((u) => u.side === 1 && u.order.type === 'build' && u.order.kind === kind).length;

const sited = (m: Match, kind: BuildingKind): number =>
  m.buildings.filter((b) => b.kind === kind).length + orders(m, kind);

describe('Enemy defences (doc 218)', () => {
  it('gives every family a ground gun and an anti-air gun of its own, which its workers build', () => {
    const kinds = new Set<BuildingKind>();
    for (const f of FAMILIES) {
      const { ground, air } = FAMILY[f].guards;
      for (const k of [ground, air]) {
        const w = BUILDINGS[k].weapon;
        expect(w, k).toBeDefined();
        expect(BUILDINGS[k].side, k).toBe(1);
        expect(FAMILY[f].builds, k).toContain(k);
        kinds.add(k);
      }
      const [g, a] = [BUILDINGS[ground].weapon, BUILDINGS[air].weapon];
      expect(g && canHit(g, false) && !canHit(g, true), ground).toBe(true);
      expect(a && canHit(a, true) && !canHit(a, false), air).toBe(true);
    }
    expect(kinds.size).toBe(2 * FAMILIES.length);
  });

  it('builds none on Easy', () => {
    const m = match('swarm');
    fortify(m, GUARDS.easy, newWatch(), NOTHING);
    expect(sited(m, 'lasher') + sited(m, 'stalk')).toBe(0);
  });

  it('waits for its time, then starts one ground gun at a time', () => {
    for (const f of FAMILIES) {
      const m = match(f, GUARDS.hard.from! - 1);
      const w = newWatch();
      const { ground } = FAMILY[f].guards;
      fortify(m, GUARDS.hard, w, NOTHING);
      expect(sited(m, ground), f).toBe(0);
      m.time = GUARDS.hard.from!;
      fortify(m, GUARDS.normal, w, NOTHING);
      expect(sited(m, ground), f).toBe(0);
      fortify(m, GUARDS.hard, w, NOTHING);
      fortify(m, GUARDS.hard, w, NOTHING);
      expect(sited(m, ground), f).toBe(1);
    }
  });

  it('keeps back what the brain saves', () => {
    const m = match('warpack');
    m.minerals[1] = 200;
    fortify(m, GUARDS.normal, newWatch(), { cost: 100, fuel: 0 });
    expect(sited(m, 'redoubt')).toBe(0);
    fortify(m, GUARDS.normal, newWatch(), NOTHING);
    expect(sited(m, 'redoubt')).toBe(1);
  });

  it('adds anti-air on Normal only once it has seen a commander flier', () => {
    const m = match('steward');
    const w = newWatch();
    const home = m.buildings.find((b) => b.side === 1 && b.kind === 'beacon')!;
    addBuilding(m, 1, 'ward', home.cx + 4, home.cy + 4, true);
    const g: GuardParams = { ...GUARDS.normal };
    expect(nextGuard(m, g, w, 'corona', true)).toBeNull();
    fortify(m, g, w, NOTHING);
    expect(sited(m, 'corona')).toBe(0);
    addUnit(m, 0, 'gunship', 10, 10);
    fortify(m, g, w, NOTHING);
    expect(w.fliers).toBe(true);
    expect(sited(m, 'corona')).toBe(1);
  });

  it('builds nothing while the base is under attack', () => {
    const m = match('swarm');
    const home = m.buildings.find((b) => b.side === 1 && b.kind === 'hive')!;
    addUnit(m, 0, 'rifleman', home.x + 3, home.y);
    fortify(m, GUARDS.brutal, newWatch(), NOTHING);
    expect(sited(m, 'lasher') + sited(m, 'stalk')).toBe(0);
  });

  it('puts one ground gun at each outpost on Hard once the main has its two', () => {
    const m = match('warpack');
    const w = newWatch();
    const home = m.buildings.find((b) => b.side === 1 && b.kind === 'camp')!;
    const out = addBuilding(m, 1, 'camp', 30, 30, true);
    expect(Math.hypot(out.x - home.x, out.y - home.y)).toBeGreaterThan(20);
    const atMain = nextGuard(m, GUARDS.hard, w, 'redoubt', false)!;
    addBuilding(m, 1, 'redoubt', Math.floor(atMain.x), Math.floor(atMain.y), true);
    addBuilding(m, 1, 'redoubt', Math.floor(atMain.x) - 2, Math.floor(atMain.y), true);
    expect(nextGuard(m, GUARDS.hard, w, 'redoubt', false)).toEqual({ x: out.x, y: out.y });
    expect(nextGuard(m, GUARDS.normal, w, 'redoubt', false)).toBeNull();
  });

  it('gives the Swarm fewer and later guns on Hard and Brutal, each costing it a drone; the others the shared table', () => {
    for (const level of ['easy', 'normal', 'hard', 'brutal'] as const) {
      expect(HIVES[level].guards).toBe(SWARM_GUARDS[level]);
      expect(PACKS[level].guards).toBe(GUARDS[level]);
      expect(STEWARDS[level].guards).toBe(GUARDS[level]);
    }
    expect(SWARM_GUARDS.normal).toBe(GUARDS.normal);
    for (const level of ['hard', 'brutal'] as const) {
      expect(SWARM_GUARDS[level].ground).toBeLessThan(GUARDS[level].ground);
      expect(SWARM_GUARDS[level].from!).toBeGreaterThan(GUARDS[level].from!);
    }
  });
});
