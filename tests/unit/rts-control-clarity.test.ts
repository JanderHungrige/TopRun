import { describe, expect, it } from 'vitest';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { BUILDINGS } from '../../src/data/rts/match-kinds';
import { MISSIONS } from '../../src/data/rts/missions';
import { RULES_VERSION } from '../../src/data/rts/rules-version';
import { parsePlay } from '../../src/game/command-save';
import { addUnit, makeMatch, type Match, type MatchEvent } from '../../src/game/rts/match';
import { issue } from '../../src/game/rts/match-orders';
import { supply } from '../../src/game/rts/match-power';
import { stepMatch, tickMatch } from '../../src/game/rts/match-step';
import { SITE_REFUND } from '../../src/game/rts/match-works-orders';
import { makeMissionMatch } from '../../src/game/rts/mission';

// Control and clarity (doc 231): a site taken back, alerts that say what is hit, fair starts, plays of older rules.

const run = (m: Match, seconds: number): MatchEvent[] => {
  const all: MatchEvent[] = [];
  for (let i = 0; i < seconds * 20 && !m.result; i++) {
    tickMatch(m, []);
    all.push(...m.events);
  }
  return all;
};

describe('Taking back a site (doc 231)', () => {
  const withSite = () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    const crew = m.units.find((u) => u.kind === 'engineer');
    if (!crew) throw new Error('setup');
    m.minerals[0] = 1000;
    const [cx, cy] = [Math.round(crew.x) + 1, Math.round(crew.y) + 3];
    expect(issue(m, 0, { type: 'build', id: crew.id, kind: 'quarters', cx, cy })).toBeNull();
    for (let i = 0; i < 400 && !m.buildings.some((b) => b.kind === 'quarters'); i++) stepMatch(m);
    const site = m.buildings.find((b) => b.kind === 'quarters');
    if (!site) throw new Error('no site');
    return { m, crew, site, cx, cy };
  };

  it('frees the ground, stops the crew and pays three quarters back', () => {
    const { m, crew, site, cx, cy } = withSite();
    const before = m.minerals[0];
    expect(issue(m, 0, { type: 'scrap', id: site.id })).toBeNull();
    expect(m.minerals[0]).toBe(before + BUILDINGS.quarters.cost * SITE_REFUND);
    expect(m.byId.has(site.id)).toBe(false);
    expect(m.grid.blocked[cy * m.cells + cx]).toBe(0);
    expect(crew.order.type).toBe('idle');
    run(m, 2);
    expect(m.buildings.some((b) => b.kind === 'quarters')).toBe(false);
  });

  it('is refused for a finished building and for the enemy', () => {
    const { m, site } = withSite();
    const hq = m.buildings.find((b) => b.kind === 'hq');
    expect(issue(m, 0, { type: 'scrap', id: hq?.id ?? 0 })).toBe('kind');
    expect(issue(m, 1, { type: 'scrap', id: site.id })).toBe('kind');
  });
});

describe('Honest alerts (doc 231)', () => {
  it('tells a fight in the field from a hit on the base, each with its own pause', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    const field = addUnit(m, 0, 'rifleman', 32, 32);
    field.hp = 5000;
    addUnit(m, 1, 'warrior', 33, 32);
    const first = run(m, 4).filter((e) => e.type === 'attacked' && e.side === 0);
    expect(first).toEqual([expect.objectContaining({ base: false })]);
    const hq = m.buildings.find((b) => b.kind === 'hq');
    if (!hq) throw new Error('setup');
    addUnit(m, 1, 'warrior', hq.x + 3, hq.y);
    const second = run(m, 4).filter((e) => e.type === 'attacked' && e.side === 0);
    expect(second.some((e) => e.type === 'attacked' && e.base)).toBe(true);
  });
});

describe('Fair starts (doc 231)', () => {
  it.each(MISSIONS.map((x) => [x.id, x] as const))('%s starts within its supply, on open ground', (_id, mission) => {
    const m = makeMissionMatch(mission, 1);
    const { used, cap } = supply(m, 0);
    expect(used).toBeLessThanOrEqual(cap);
    const cells = new Set<string>();
    for (const b of m.buildings) {
      for (let y = b.cy; y < b.cy + b.size; y++) {
        for (let x = b.cx; x < b.cx + b.size; x++) {
          expect(cells.has(`${x},${y}`)).toBe(false);
          cells.add(`${x},${y}`);
        }
      }
    }
    for (const u of m.units) expect(m.grid.blocked[Math.floor(u.y) * m.cells + Math.floor(u.x)]).toBe(0);
  });
});

describe('A play saved under other rules (doc 231)', () => {
  const play = { mission: 'c1m2', seed: 7, difficulty: 'easy', tick: 10, check: 1, log: [] };
  it('is dropped, so the mission starts anew', () => {
    expect(parsePlay({ ...play, rules: RULES_VERSION })).not.toBeNull();
    expect(parsePlay({ ...play, rules: RULES_VERSION - 1 })).toBeNull();
    expect(parsePlay(play)).toBeNull();
  });
});
