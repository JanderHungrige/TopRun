import { describe, expect, it } from 'vitest';
import { UNITS } from '../../src/data/rts/match-kinds';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { addBuilding, addUnit, makeMatch, type Match } from '../../src/game/rts/match';
import { supply } from '../../src/game/rts/match-power';
import { stepMatch } from '../../src/game/rts/match-step';
import { renewTime } from '../../src/game/rts/renewal';

// The renewal gate (doc 163): the fallen wait in its pods and come back; the gate destroyed, they are lost.

const run = (m: Match, seconds: number): MatchEvents => {
  const seen: MatchEvents = [];
  for (let i = 0; i < seconds * 20 && !m.result; i++) {
    m.events.length = 0;
    stepMatch(m);
    seen.push(...m.events);
  }
  return seen;
};
type MatchEvents = Match['events'];
const stewards = (): Match => {
  const m = makeMatch(SKIRMISH_MAP, 1, { family: 'steward', fog: false });
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
};

describe('renewal gate (doc 163)', () => {
  it('a fallen lancer waits in the gate, counts as supply and comes back whole after 30 seconds', () => {
    const m = stewards();
    const gate = addBuilding(m, 1, 'renewal', 50, 18, true);
    const lancer = addUnit(m, 1, 'lancer', 40, 30);
    lancer.dealt = 999;
    lancer.hp = 0;
    run(m, 0.1);
    expect(gate.pods).toEqual([{ kind: 'lancer', left: expect.closeTo(renewTime(lancer), 0) }]);
    expect(renewTime(lancer)).toBe(30);
    expect(supply(m, 1).used).toBe(UNITS.lancer.supply);
    const events = run(m, 30);
    expect(gate.pods).toHaveLength(0);
    const back = m.units.find((u) => u.kind === 'lancer');
    expect(back?.hp).toBe(UNITS.lancer.hp);
    expect(back?.shield).toBe(UNITS.lancer.shield);
    expect(back?.dealt).toBe(0);
    expect(events.some((e) => e.type === 'renewed')).toBe(true);
  });

  it('gleaners are not renewed, and a full gate takes no more', () => {
    const m = stewards();
    const gate = addBuilding(m, 1, 'renewal', 50, 18, true);
    const g = addUnit(m, 1, 'gleaner', 40, 30);
    g.hp = 0;
    for (let i = 0; i < 6; i++) addUnit(m, 1, 'lancer', 40 + i, 32).hp = 0;
    run(m, 0.1);
    expect(gate.pods).toHaveLength(4);
  });

  it('the gate destroyed, its waiting are lost', () => {
    const m = stewards();
    const gate = addBuilding(m, 1, 'renewal', 50, 18, true);
    addUnit(m, 1, 'lancer', 40, 30).hp = 0;
    run(m, 5);
    gate.hp = 0;
    const events = run(m, 40);
    expect(events.find((e) => e.type === 'podsLost')).toMatchObject({ n: 1 });
    expect(m.units.some((u) => u.kind === 'lancer')).toBe(false);
  });
});
