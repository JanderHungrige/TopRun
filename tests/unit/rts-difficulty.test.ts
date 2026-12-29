import { describe, expect, it } from 'vitest';
import { DIFFICULTIES, HIVES, type HiveParams } from '../../src/data/rts/difficulty';
import { PACKS } from '../../src/data/rts/difficulty-packs';
import { STEWARDS } from '../../src/data/rts/difficulty-stewards';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { BOT_TURTLE, commanderBot } from '../../src/game/rts/bot-commander';
import { buildingsOf, mainOf, unitsOf } from '../../src/game/rts/brain-kit';
import { hiveBrain } from '../../src/game/rts/hive-ai';
import { estimate, newIntel } from '../../src/game/rts/hive-intel';
import { flierRaid, newRaid, raid } from '../../src/game/rts/hive-raids';
import { addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { deliver } from '../../src/game/rts/match-fuel';
import { tickMatch } from '../../src/game/rts/match-step';
import { UI_DE_RTS } from '../../src/i18n/ui-de-rts';
import { UI_EN_RTS } from '../../src/i18n/ui-en-rts';

// The four hives (doc 141): harder tables, scouting, a second hive, glider raids, Brutal's mining bonus.

function play(p: HiveParams | (() => HiveParams), minutes: number, each?: (m: Match) => void): Match {
  const m = makeMatch(SKIRMISH_MAP, 1);
  const brains = [commanderBot(BOT_TURTLE), hiveBrain(p)];
  while (!m.result && m.time < minutes * 60) {
    tickMatch(m, brains);
    if (each && m.tick % 20 === 0) each(m);
  }
  return m;
}

describe('Difficulty tables (doc 141)', () => {
  it('says on every Hard and Brutal line how much more that enemy mines', () => {
    for (const ui of [UI_EN_RTS, UI_DE_RTS]) {
      const lines = [[HIVES, 'Line'], [PACKS, 'Pack'], [STEWARDS, 'Glow']] as const;
      for (const [table, end] of lines) for (const d of ['hard', 'brutal'] as const) {
        expect(ui[`rts.d.${d}${end}`], `${d}${end}`).toContain(`${Math.round((table[d].income - 1) * 100)} %`);
      }
    }
  });

  it('each level attacks earlier, grows more drones and evolves sooner than the one before', () => {
    const t = DIFFICULTIES.map((d) => HIVES[d]);
    for (let i = 1; i < t.length; i++) {
      const [a, b] = [t[i - 1], t[i]];
      if (!a || !b) throw new Error('table');
      expect(b.firstWave).toBeLessThan(a.firstWave);
      expect(b.drones).toBeGreaterThan(a.drones);
      expect(b.evolveAt[0] ?? 0).toBeLessThan(a.evolveAt[0] ?? 0);
    }
    expect(HIVES.easy.evolveAt).toHaveLength(1);
    expect(HIVES.easy.expandAt).toBeNull();
    expect(HIVES.brutal.income).toBeGreaterThan(1);
  });
});

describe('The hive on each level (doc 141)', () => {
  it('Easy evolves once and stays on one hive', () => {
    const m = play(HIVES.easy, 15);
    expect(m.levels[1].evolution).toBe(1);
    expect(buildingsOf(m, 1, 'hive')).toHaveLength(1);
  }, 30000);

  it('a hive due to expand builds its second hive at its field and drones mine there', () => {
    let mining = 0;
    play({ ...HIVES.normal, expandAt: 200 }, 8, (m) => {
      const far = buildingsOf(m, 1, 'hive')[1];
      if (!far?.done) return;
      mining = unitsOf(m, 1, 'drone').filter((u) => u.order.type === 'gather' && Math.hypot(u.x - far.x, u.y - far.y) < 9).length;
    });
    expect(mining).toBeGreaterThan(2);
  }, 30000);

  it('Normal sends a scout to the commander’s HQ by minute 3', () => {
    let near = false;
    play(HIVES.normal, 3, (m) => {
      const hq = mainOf(m, 0);
      near ||= !!hq && unitsOf(m, 1, 'drone').some((u) => Math.hypot(u.x - hq.x, u.y - hq.y) < 12);
    });
    expect(near).toBe(true);
  }, 30000);

  it('Hard sends four gliders at the commander’s mineral line and brings them home when half are lost', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    const gliders = [0, 1, 2, 3].map((i) => addUnit(m, 1, 'glider', 48 + i, 18));
    const r = newRaid();
    raid(m, flierRaid(m, HIVES.hard), r, true);
    expect(r.ids).toHaveLength(4);
    const hq = mainOf(m, 0);
    const g = gliders[0] ? m.groups.get(gliders[0].order.type === 'move' ? gliders[0].order.group : -1) : undefined;
    expect(g && hq && Math.hypot(g.x - hq.x, g.y - hq.y)).toBeLessThan(8);
    for (const u of gliders.slice(0, 2)) u.hp = 0;
    raid(m, flierRaid(m, HIVES.hard), r, true);
    expect(r.ids).toHaveLength(0);
    expect(r.next).toBeCloseTo(m.time + HIVES.hard.raidEvery);
    expect(HIVES.normal.raid).toBe(0);
  });
});

describe('What the hive knows and gets (doc 141)', () => {
  it('guesses a supply a minute before it has seen the army; Brutal knows it', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    m.time = 300;
    for (let i = 0; i < 4; i++) addUnit(m, 0, 'tank', 10 + i, 45);
    expect(estimate(m, HIVES.normal, newIntel(HIVES.normal))).toBeCloseTo(5);
    expect(estimate(m, HIVES.brutal, newIntel(HIVES.brutal))).toBe(12);
  });

  it('Brutal mines more, and a difficulty changed mid-match applies at once', () => {
    const m = makeMatch(SKIRMISH_MAP, 1);
    let level: HiveParams = HIVES.normal;
    const brain = hiveBrain(() => level);
    for (let i = 0; i < 20; i++) tickMatch(m, [brain]);
    expect(m.income[1]).toBe(HIVES.normal.income);
    level = HIVES.brutal;
    for (let i = 0; i < 20; i++) tickMatch(m, [brain]);
    expect(m.income[1]).toBe(HIVES.brutal.income);
    expect(HIVES.brutal.income).toBeGreaterThan(HIVES.hard.income);
    expect(HIVES.hard.income).toBeGreaterThan(1);
    const drone = addUnit(m, 1, 'drone', 50, 12);
    const before = m.minerals[1];
    drone.carry = 5;
    deliver(m, drone);
    expect(m.minerals[1] - before).toBeCloseTo(5 * HIVES.brutal.income);
  });
});
