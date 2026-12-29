import { describe, expect, it } from 'vitest';
import { HIVES, type HiveParams } from '../../src/data/rts/difficulty';
import { SWARM_MIX_KINDS } from '../../src/data/rts/difficulty-swarm';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { aboardOf } from '../../src/game/rts/carrier';
import { nestKind } from '../../src/game/rts/hive-tiers';
import { newWaves } from '../../src/game/rts/hive-war';
import { addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { stepMatch } from '../../src/game/rts/match-step';
import { FOLLOW, support, SWARM_KIT } from '../../src/game/rts/pack-support';

// The hive brain's wave 18 (doc 211): what the nests pick by the shares, the support's nurses and bearers. The bands are
// rts-ai-balance's.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20 && !m.result; i++) stepMatch(m);
};
const arena = (): Match => {
  const m = makeMatch(SKIRMISH_MAP, 1, { family: 'swarm', fog: false });
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
};
const NORMAL: HiveParams = HIVES.normal;
const brood = (m: Match, kind: 'warrior' | 'spitter', n: number): void => {
  for (let i = 0; i < n; i++) addUnit(m, 1, kind, 20 + (i % 6) * 1.5, 12 + Math.floor(i / 6) * 1.5);
};

describe('Swarm II: what the nests grow (doc 211)', () => {
  it('at evolution 0 against rifle squads and a gunship the nest grows warriors, spitters, bursters and quills only', () => {
    const m = arena();
    for (let i = 0; i < 4; i++) addUnit(m, 0, 'rifleman', 30 + i * 2, 46);
    addUnit(m, 0, 'gunship', 30, 48);
    addUnit(m, 0, 'tank', 36, 48);
    const seen = new Set<string>();
    for (let i = 0; i < 16; i++) {
      const k = nestKind(m, NORMAL, 2);
      seen.add(k);
      addUnit(m, 1, k, 20 + (i % 8), 12 + Math.floor(i / 8));
    }
    expect([...seen].sort()).toEqual(['burster', 'quill', 'spitter', 'warrior']);
  });

  it('at evolution 1 against three commander tanks it grows a borer before a brute', () => {
    const m = arena();
    m.levels[1].evolution = 1;
    brood(m, 'warrior', 8);
    expect(nestKind(m, NORMAL, 2)).toBe('brute');
    for (let i = 0; i < 3; i++) addUnit(m, 0, 'tank', 30 + i * 2, 46);
    expect(nestKind(m, NORMAL, 2)).toBe('borer');
  });

  it('easy grows none of the late ones; normal and up may', () => {
    const late = ['delver', 'maw', 'feeler', 'bearer', 'drifter'] as const;
    for (const k of late) expect(HIVES.easy.mix[k].per, k).toBe(0);
    for (const d of ['normal', 'hard', 'brutal'] as const) {
      expect(SWARM_MIX_KINDS.every((k) => HIVES[d].mix[k].per > 0), d).toBe(true);
    }
  });
});

describe('Swarm II: the support (doc 211)', () => {
  it('a bearer at home takes two idle warriors aboard; on the attack it sets them down near the commander', () => {
    const m = arena();
    const waves = newWaves(NORMAL);
    const b = addUnit(m, 1, 'bearer', 24, 14);
    const two = [addUnit(m, 1, 'warrior', 22, 16), addUnit(m, 1, 'warrior', 26, 16)];
    support(m, waves, SWARM_KIT);
    run(m, 4);
    expect(aboardOf(m, b)).toBe(2);
    waves.phase = 'attack';
    addUnit(m, 0, 'rifleman', b.x, b.y + 4);
    support(m, waves, SWARM_KIT);
    expect(two.every((w) => w.inside === 0)).toBe(true);
  });

  it('a nurse follows the brood: it walks to a warrior far from it and stays by it', () => {
    const m = arena();
    const waves = newWaves(NORMAL);
    const w = addUnit(m, 1, 'warrior', 30, 24);
    const nurse = addUnit(m, 1, 'nurse', 22, 14);
    for (let i = 0; i < 12; i++) {
      support(m, waves, SWARM_KIT);
      run(m, 1);
    }
    expect(Math.hypot(nurse.x - w.x, nurse.y - w.y)).toBeLessThanOrEqual(FOLLOW + 0.5);
  });
});
