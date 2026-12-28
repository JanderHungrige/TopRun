import { describe, expect, it } from 'vitest';
import { PACKS } from '../../src/data/rts/difficulty-packs';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { CRY_MAX } from '../../src/game/rts/cry-state';
import { addBuilding, addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { stepMatch, tickMatch } from '../../src/game/rts/match-step';
import { packBrain } from '../../src/game/rts/pack-ai';
import { pitKind } from '../../src/game/rts/pack-tiers';

// The Warpacks' brain (doc 158): its economy and climb, when it storms, and when it trains barrel runners.

const warpacks = (): Match => makeMatch(SKIRMISH_MAP, 1, { family: 'warpack' });

describe('Warpack brain (doc 158)', () => {
  it('mines, loots scrap, digs pits and a yard, earns renown and trains its tier', () => {
    const m = warpacks();
    const brain = packBrain({ ...PACKS.normal, firstWave: 1e9, afterEvolve: false, cryWave: false, scoutAt: 0 }); // it stays home
    const trained = new Set<string>();
    const heaps = m.wrecks.reduce((n, w) => n + w.amount, 0);
    while (m.time < 11 * 60 && !m.result) {
      tickMatch(m, [brain]);
      for (const e of m.events) if (e.type === 'trained' && e.side === 1) trained.add(e.kind);
    }
    const kinds = new Set(m.buildings.filter((b) => b.side === 1 && b.done).map((b) => b.kind));
    expect(m.result).toBeNull();
    expect([...kinds]).toEqual(expect.arrayContaining(['camp', 'pit', 'yard']));
    expect(m.levels[1].renown).toBeGreaterThanOrEqual(1);
    expect(m.wrecks.reduce((n, w) => n + w.amount, 0)).toBeLessThan(heaps - 300); // the crew loots the heaps
    expect([...trained]).toEqual(expect.arrayContaining(['scav', 'brawler', 'lobber', 'ringleader']));
  }, 60_000);

  it('storms only with a full meter and its packs at the front', () => {
    const m = warpacks();
    const brain = packBrain(PACKS.normal);
    const think = (): void => {
      do stepMatch(m);
      while (m.tick % 20 !== 7 && !m.result);
      brain(m);
    };
    m.cry.level = CRY_MAX;
    for (let i = 0; i < 2; i++) addUnit(m, 1, 'brawler', 45, 20);
    think();
    expect(m.cry.storm).toBe(0); // at home
    const hq = m.buildings.find((b) => b.kind === 'hq');
    if (!hq) throw new Error('no hq');
    for (let i = 0; i < 2; i++) addUnit(m, 1, 'brawler', hq.x + 12, hq.y - 3);
    think();
    expect(m.cry.storm).toBe(0); // ten figures out there, but none near the commander
    for (let i = 0; i < 2; i++) addUnit(m, 1, 'brawler', hq.x + 4, hq.y - 3);
    think();
    expect(m.cry.storm).toBeGreaterThan(0);
  });

  it('trains barrel runners against walls and guns, none against an open base', () => {
    const m = warpacks();
    m.levels[1].renown = 1;
    expect(pitKind(m, PACKS.normal)).not.toBe('sapper');
    for (let i = 0; i < 12; i++) addBuilding(m, 0, 'wall', 20 + i, 40, true);
    expect(pitKind(m, PACKS.normal)).toBe('sapper');
    m.levels[1].renown = 0;
    expect(pitKind(m, PACKS.normal)).not.toBe('sapper'); // not before renown 1
  });
});
