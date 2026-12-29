import { describe, expect, it } from 'vitest';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { HIVES } from '../../src/data/rts/difficulty';
import { addBuilding, addUnit, makeMatch, type Match, type Unit } from '../../src/game/rts/match';
import { BREAK, newWaves, war } from '../../src/game/rts/hive-war';
import { knownDefences } from '../../src/game/rts/wave-intel';
import { stepMatch } from '../../src/game/rts/match-step';

// The full test's wave fixes (doc 216): what is trained while a wave is out stays home, the base is defended while a
// wave is out, a wave falls back at half, and the commander's seen defences count against a wave.

function arena(): Match {
  const m = makeMatch(SKIRMISH_MAP, 1, { fog: false, family: 'swarm' });
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
}
const brood = (m: Match, n: number, x: number, y: number): Unit[] =>
  Array.from({ length: n }, (_, i) => addUnit(m, 1, 'warrior', x + (i % 5), y + Math.floor(i / 5)));
const fighters = (m: Match): Unit[] => m.units.filter((u) => u.side === 1 && u.hp > 0 && u.kind !== 'drone');
const P = { ...HIVES.normal, dare: 0, firstWave: 0 };

describe('Enemy waves after the full test (doc 216)', () => {
  it('counts the ground defences it has seen, not flak', () => {
    const m = arena();
    addBuilding(m, 0, 'tower', 20, 50, true);
    addBuilding(m, 0, 'bunker', 24, 50, true);
    addBuilding(m, 0, 'flak', 28, 50, true);
    expect(knownDefences(m)).toBe((175 + 150) / 50);
  });

  it('a wave goes with the units it set out with; one trained later stays home', () => {
    const m = arena();
    const s = newWaves(P);
    brood(m, 12, 40, 12);
    war(m, P, s, fighters(m), 0);
    expect(s.phase).toBe('muster');
    expect(s.ids.size).toBe(12);
    const late = addUnit(m, 1, 'warrior', 44, 10);
    for (let i = 0; i < 40; i++) {
      for (let k = 0; k < 20; k++) stepMatch(m);
      war(m, P, s, fighters(m), 0);
    }
    expect(s.phase).toBe('attack');
    expect(late.order.type).toBe('idle');
  });

  it('falls back at half its size, and the units at home meet a raid while the wave is out', () => {
    const m = arena();
    const s = newWaves(P);
    const wave = brood(m, 10, 40, 12);
    war(m, P, s, fighters(m), 0);
    const guard = addUnit(m, 1, 'warrior', 44, 8);
    addUnit(m, 0, 'rifleman', 46, 8);
    war(m, P, s, fighters(m), 0);
    expect(guard.order.type).toBe('move');
    for (const u of wave.slice(0, 10 - Math.floor(10 * BREAK))) u.hp = 0;
    m.units = m.units.filter((u) => u.hp > 0);
    war(m, P, s, fighters(m), 0);
    expect(s.phase).toBe('home');
  });

  it('waits while its army is weaker than the commander army and seen defences together', () => {
    const m = arena();
    const p = { ...P, dare: 1 };
    const s = newWaves(p);
    brood(m, 12, 40, 12);
    for (let i = 0; i < 4; i++) addBuilding(m, 0, 'tower', 10 + i * 3, 52, true);
    war(m, p, s, fighters(m), 0);
    expect(s.phase).toBe('home');
    war(m, p, s, fighters(m), 0);
    expect(knownDefences(m)).toBe(14);
  });

  it('goes anyway once it has waited two minutes (tried every 20 s), so towers cannot hold off the waves for ever', () => {
    const m = arena();
    const p = { ...P, dare: 1 };
    const s = newWaves(p);
    brood(m, 12, 40, 12);
    for (let i = 0; i < 4; i++) addBuilding(m, 0, 'tower', 10 + i * 3, 52, true);
    m.time = p.firstWave;
    war(m, p, s, fighters(m), 0);
    expect(s.phase).toBe('home');
    m.time = p.firstWave + 100;
    war(m, p, s, fighters(m), 0);
    expect(s.phase).toBe('home');
    m.time = p.firstWave + 120;
    war(m, p, s, fighters(m), 0);
    expect(s.phase).toBe('muster');
  });

  it('waits for its chance on Brutal, where patience is null: sent in early, its waves were weaker', () => {
    const m = arena();
    const p = { ...P, dare: 1, patience: null };
    const s = newWaves(p);
    brood(m, 12, 40, 12);
    for (let i = 0; i < 4; i++) addBuilding(m, 0, 'tower', 10 + i * 3, 52, true);
    for (const t of [0, 120, 300]) {
      m.time = p.firstWave + t;
      war(m, p, s, fighters(m), 0);
      expect(s.phase).toBe('home');
    }
  });
});
