import { describe, expect, it } from 'vitest';
import { UNITS, type UnitKind } from '../../src/data/rts/match-kinds';
import type { MatchMap } from '../../src/data/rts/match-map';
import { valueOf } from '../../src/game/rts/fight-lab';
import { addBuilding, addUnit, makeMatch, type Unit } from '../../src/game/rts/match';
import { issue } from '../../src/game/rts/match-orders';
import { stepMatch } from '../../src/game/rts/match-step';
import { AMBUSH, AMBUSH_FOR, ambushScale } from '../../src/game/rts/recon';

// The ambush under camo nets (doc 183, the fight lab of doc 153): six rifle squads and two tanks waiting under four
// nets against a Warpack pack of nearly the same value walking past four cells off. In the open the pack wins; from
// under the nets the first volleys — each unit's ambush, AMBUSH times the damage for AMBUSH_FOR seconds — win it.
// The nets stand in row 20, where all four have a shape covering their two north rows, the units' line.

const FIELD: MatchMap = {
  id: 'dunes', cells: 48, rocks: [], patches: [], vents: [], workers: 0, minerals: 0,
  starts: { 0: { cx: 1, cy: 44 }, 1: { cx: 44, cy: 44 } },
};
const PACK: UnitKind[] = ['brawler', 'brawler', 'lobber', 'scav', 'brawler', 'brawler', 'lobber', 'scav', 'brawler', 'brawler'];
const ROW = 20;
const SPOTS = [[19, 1], [20.5, 1.8], [22, 1], [23.5, 1.8], [25, 1], [26.5, 1.8], [28.5, 1.5], [29.5, 1]] as const;
const alive = (l: readonly Unit[]): number => l.filter((u) => u.hp > 0).length;
const lost = (l: readonly Unit[]): number =>
  l.reduce((v, u) => v + valueOf(u.kind) * Math.min(1, Math.max(0, 1 - u.hp / UNITS[u.kind].hp)), 0);

function waylay(nets: boolean, seed: number): { won: boolean; hidden: number; exchange: number } {
  const m = makeMatch(FIELD, seed, { fog: false });
  if (nets) for (const x of [18, 21, 24, 27]) addBuilding(m, 0, 'net', x, ROW, true);
  const us = SPOTS.map(([x, y], i) => addUnit(m, 0, i < 6 ? 'rifleman' : 'tank', x + m.rng.range(-0.2, 0.2), ROW + y));
  for (const u of us) u.order = { type: 'stop' };
  for (let i = 0; i < 80; i++) stepMatch(m);
  const hidden = us.filter((u) => u.hidden).length;
  const them = PACK.map((k, i) => addUnit(m, 1, k, 2 + (i % 4) * 1.2 + m.rng.range(-0.3, 0.3), ROW + 5 + Math.floor(i / 4) * 1.2));
  issue(m, 1, { type: 'attackMove', ids: them.map((u) => u.id), x: 46, y: ROW + 6 });
  while (m.time < 150 && alive(us) > 0 && alive(them) > 0) {
    m.events.length = 0;
    stepMatch(m);
  }
  return { won: alive(them) === 0 && alive(us) > 0, hidden, exchange: lost(them) / Math.max(1, lost(us)) };
}

describe('RTS camo net: the ambush (doc 183)', () => {
  it('opens an ambush with the shot from hiding, and only then', () => {
    expect([AMBUSH, AMBUSH_FOR]).toEqual([2, 3]);
    expect([ambushScale({ ambush: 0 }), ambushScale({ ambush: 1.5 })]).toEqual([1, AMBUSH]);
  });

  it('wins from under the nets where the same army in the open loses (about the same value on both sides)', () => {
    const ours = 6 * valueOf('rifleman') + 2 * valueOf('tank');
    const theirs = PACK.reduce((v, k) => v + valueOf(k), 0);
    expect(theirs / ours).toBeGreaterThan(0.9);
    for (const seed of [1, 2, 3]) {
      const [under, open] = [waylay(true, seed), waylay(false, seed)];
      expect([under.hidden, open.hidden], `seed ${seed}`).toEqual([8, 0]);
      expect([under.won, open.won], `seed ${seed}`).toEqual([true, false]);
      expect(under.exchange, `seed ${seed}`).toBeGreaterThan(1.4);
      expect(open.exchange, `seed ${seed}`).toBeLessThan(0.9);
    }
  });
});
