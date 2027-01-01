import { describe, expect, it } from 'vitest';
import { BLIZZARD } from '../../src/data/rts/cold';
import { HEWERS, onlyHewers } from '../../src/data/rts/difficulty-hewers';
import { MAPS } from '../../src/data/rts/maps';
import { hewerBrain } from '../../src/game/rts/hewer-ai';
import { lodgeKind, yardKinds } from '../../src/game/rts/hewer-mix';
import { addBuilding, addUnit, makeMatch, type Building, type Match } from '../../src/game/rts/match';
import { tickMatch } from '../../src/game/rts/match-step';

// The Ice Hewers' brain (doc 275): its economy and climb, waves with the snow, snuffers at the fires, the horn at the front.

const hewers = (seed = 1): Match => makeMatch(MAPS.snowfall, seed, { family: 'hewer' });
const hqOf = (m: Match): Building => m.buildings.find((b) => b.kind === 'hq') as Building;
/** Ticks until `until` says so or `seconds` are over; whether it did. */
function play(m: Match, brain: ReturnType<typeof hewerBrain>, seconds: number, until: () => boolean = () => false): boolean {
  const end = m.time + seconds;
  while (m.time < end && !m.result) {
    tickMatch(m, [brain]);
    if (until()) return true;
  }
  return false;
}

describe('The Ice Hewers\' brain (doc 275)', () => {
  it('mines, builds lodges and a yard, reaches deep frost and trains its mix', () => {
    const m = hewers();
    const trained = new Set<string>();
    play(m, hewerBrain({ ...HEWERS.normal, firstWave: 1e9, afterEvolve: false, withSnow: false, scoutAt: 0 }), 12 * 60, () => {
      for (const e of m.events) if (e.type === 'trained' && e.side === 1) trained.add(e.kind);
      return false;
    });
    const kinds = m.buildings.filter((b) => b.side === 1 && b.done).map((b) => b.kind);
    expect(m.result).toBeNull();
    expect(kinds).toEqual(expect.arrayContaining(['icehall', 'lodge', 'sledyard', 'icesling']));
    expect(m.levels[1].deepfrost).toBeGreaterThanOrEqual(1);
    expect([...trained]).toEqual(expect.arrayContaining(['cutter', 'axer', 'icethrower', 'stormcaller', 'driftstalker', 'stormbird']));
  }, 60_000);

  it('goes with the snow: a wave that is nearly due leaves when a blizzard begins, one on Easy does not', () => {
    for (const [level, goes] of [['normal', true], ['easy', false]] as const) {
      const m = hewers();
      for (let i = 0; i < 8; i++) addUnit(m, 1, 'axer', 46, 18);
      const p = { ...HEWERS[level], firstWave: 40, scoutAt: 0, minWave: 3, dare: 0 };
      const brain = hewerBrain(p);
      play(m, brain, 3);
      if (m.cold) Object.assign(m.cold.storm, { left: BLIZZARD.lasts, told: true });
      play(m, brain, 4);
      const out = m.units.filter((u) => u.kind === 'axer' && u.order.type === 'move' && u.order.attack).length;
      expect(out >= 6, level).toBe(goes);
    }
  });

  it('sends snuffers at the outermost fire, and they put it out', () => {
    const m = hewers();
    const hq = hqOf(m);
    const drum = addBuilding(m, 0, 'brazier', hq.cx + 8, hq.cy - 2, true);
    for (let i = 0; i < 2; i++) addUnit(m, 1, 'damper', hq.x + 20, hq.y - 10);
    const brain = hewerBrain({ ...HEWERS.normal, firstWave: 1e9, scoutAt: 0 });
    expect(play(m, brain, 40, () => drum.burnt)).toBe(true);
  });

  it('blows the horn with a wave at the front', () => {
    const m = hewers();
    const hq = hqOf(m);
    for (let i = 0; i < 5; i++) addUnit(m, 1, 'axer', hq.x + 15, hq.y - 15);
    addUnit(m, 1, 'stormcaller', hq.x + 15, hq.y - 15);
    const brain = hewerBrain({ ...HEWERS.normal, firstWave: 1, minWave: 3, dare: 0, scoutAt: 0 });
    expect(play(m, brain, 60, () => m.cold?.horn !== null)).toBe(true);
  });

  it('answers what it sees: snuffers for fires, sleds for vehicles, throwers for tanks; a mission may forbid kinds', () => {
    const m = hewers();
    m.levels[1].deepfrost = 1;
    const p = HEWERS.normal;
    expect(yardKinds(m, p)).not.toContain('sledge');
    for (let i = 0; i < 2; i++) addUnit(m, 0, 'tank', 10, 50);
    expect(yardKinds(m, p)).toContain('sledge');
    addBuilding(m, 0, 'brazier', 20, 50, true);
    addBuilding(m, 0, 'brazier', 22, 50, true);
    expect(lodgeKind(m, p)).toBe('damper');
    expect(lodgeKind(m, { ...p, mix: onlyHewers(p.mix, []) })).not.toBe('damper');
    m.levels[1].deepfrost = 0;
    expect([lodgeKind(m, p) === 'damper', yardKinds(m, p)]).toEqual([false, []]);
  });
});
