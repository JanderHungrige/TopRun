import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BASE_KINDS, BUILDINGS, COMMANDER_BUILDS, DEFENCE_KINDS, UNITS, type BuildingKind, type UnitKind } from '../../src/data/rts/match-kinds';
import { BUILDING_PICTURES, portraitSheet } from '../../src/data/rts/art';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { banned } from '../../src/game/rts/match-tech';
import { makeMatch } from '../../src/game/rts/match';
import { priceParts, sideParts, SIDE_W, STRIP, tileRow } from '../../src/game/rts/panel-tiles';
import { panelButtons } from '../../src/scenes/rts/match-panel';

// The panel's picture tiles (doc 246).

const match = () => makeMatch(SKIRMISH_MAP, 1);
const namesOf = (sheet: string): string[] => {
  const file = `src/assets/rts/${sheet}.json`;
  expect(existsSync(file)).toBe(true);
  return (JSON.parse(readFileSync(file, 'utf8')) as { frames: { name?: string }[] }).frames.map((f) => f.name ?? '');
};

describe('RTS picture tiles (doc 246)', () => {
  it('lays any number of tiles in one row that fits, apart, and large enough for a finger', () => {
    for (let n = 1; n <= DEFENCE_KINDS.length; n++) {
      const row = tileRow(n, 1);
      expect(row).toHaveLength(n + 1);
      for (const [i, r] of row.entries()) {
        const next = row[i + 1];
        if (next) expect(next.x).toBeGreaterThanOrEqual(r.x + r.w + 4);
        expect(r.w).toBeGreaterThanOrEqual(i === n ? SIDE_W : 64);
        expect(r.x + r.w).toBeLessThanOrEqual(STRIP.x + STRIP.w);
        expect(r.y + r.h).toBeLessThanOrEqual(712);
      }
    }
  });

  it('names minerals and fuel in the price and says which is short', () => {
    const m = match();
    [m.minerals[0], m.fuel[0]] = [120, 0];
    expect(priceParts(m, 'rifleman')).toHaveLength(1);
    const lab = priceParts(m, 'lab');
    expect(lab).toEqual([{ purse: 'minerals', n: BUILDINGS.lab.cost, short: true }, { purse: 'fuel', n: BUILDINGS.lab.fuel, short: true }]);
    m.minerals[0] = m.fuel[0] = 1000;
    expect(priceParts(m, 'lab').every((p) => !p.short)).toBe(true);
  });

  it('shows supply for a unit, power for a building, and what a building gives as a gain', () => {
    const m = match();
    expect(sideParts(m, 'tank')).toEqual([{ purse: 'supply', n: UNITS.tank.supply, short: false }]);
    expect(sideParts(m, 'generator')).toEqual([{ purse: 'power', n: -BUILDINGS.generator.power, short: false }]);
    expect(sideParts(m, 'barracks')[0]).toMatchObject({ purse: 'power', n: 2 });
    expect(sideParts(m, 'quarters').map((p) => p.purse)).toEqual(['supply', 'power']);
    expect(sideParts(m, 'fence')).toEqual([]);
  });

  it('has a picture of everything the commander trains and builds', () => {
    const trains = COMMANDER_BUILDS.flatMap((k: BuildingKind) => [...BUILDINGS[k].trains]);
    for (const k of trains) expect(namesOf(portraitSheet(k as UnitKind))).toContain(k);
    const pictures = namesOf(BUILDING_PICTURES);
    for (const k of COMMANDER_BUILDS) expect(pictures).toContain(k);
  });

  it('turns training and building into tiles, with the queue on them, and keeps the ids', () => {
    const m = match();
    m.minerals[0] = 1000;
    const hq = m.buildings.find((b) => b.kind === 'hq' && b.side === 0);
    if (!hq) throw new Error('no HQ');
    hq.queue = ['engineer', 'crawler', 'engineer'];
    const row = panelButtons(m, [hq.id], { type: 'normal' });
    expect(row.map((b) => b.id)).toEqual(['t:crawler', 't:engineer', 'rally', 'cancel']);
    expect(row.map((b) => b.tile?.queued)).toEqual([1, 2, undefined, undefined]);
    const worker = m.units.find((u) => u.side === 0 && u.kind === 'engineer') ?? m.units[0];
    if (!worker) throw new Error('no worker');
    worker.kind = 'engineer';
    const menu = panelButtons(m, [worker.id], { type: 'menu', menu: 'build' });
    expect(menu).toHaveLength(BASE_KINDS.filter((k) => !banned(m, 0, k)).length + 1); // no heat plant in the desert (doc 267)
    expect(menu.at(-1)?.id).toBe('back');
    expect(menu.find((b) => b.id === 'b:airfield')?.tile?.locked).toBeTruthy();
  });
});
