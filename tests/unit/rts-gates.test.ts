import { describe, expect, it } from 'vitest';
import { BUILDINGS } from '../../src/data/rts/match-kinds';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { isOpen } from '../../src/game/rts/flow';
import { addBuilding, addUnit, makeMatch, type Building, type Match } from '../../src/game/rts/match';
import { linePlan } from '../../src/game/rts/match-intent';
import { issue } from '../../src/game/rts/match-orders';
import { stepMatch } from '../../src/game/rts/match-step';
import { pathGrid } from '../../src/game/rts/paths';

// Gates and paths per side (doc 140).

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20 && !m.result; i++) stepMatch(m);
};

function arena(): Match {
  const m = makeMatch(SKIRMISH_MAP, 1, { fog: false });
  for (const u of m.units) m.byId.delete(u.id);
  m.units = [];
  return m;
}

/** A ring of walls round cells 41–43 × 41–43 with a gate in the middle of its south side. */
function pen(m: Match): { pieces: Building[]; gate: Building } {
  const pieces: Building[] = [];
  let gate: Building | null = null;
  for (let y = 40; y <= 44; y++) {
    for (let x = 40; x <= 44; x++) {
      if (x > 40 && x < 44 && y > 40 && y < 44) continue;
      const isGate = x === 42 && y === 44;
      const b = addBuilding(m, 0, isGate ? 'gate' : 'wall', x, y, true);
      pieces.push(b);
      if (isGate) gate = b;
    }
  }
  if (!gate) throw new Error('setup');
  return { pieces, gate };
}

describe('Gates (doc 140)', () => {
  it('a gate is open on its own side’s path grid and shut on the other’s and the shared one', () => {
    const m = arena();
    const { gate } = pen(m);
    expect(isOpen(m.grid, gate.cx, gate.cy)).toBe(false);
    expect(isOpen(pathGrid(m, 0), gate.cx, gate.cy)).toBe(true);
    expect(isOpen(pathGrid(m, 1), gate.cx, gate.cy)).toBe(false);
    expect(isOpen(pathGrid(m, 0), 41, 44)).toBe(false);
  });

  it('a rifleman walks out through the gate; a warrior inside must break the ring to get out', () => {
    const m = arena();
    const { pieces } = pen(m);
    const r = addUnit(m, 0, 'rifleman', 42.5, 42.5);
    issue(m, 0, { type: 'move', ids: [r.id], x: 42.5, y: 50 });
    run(m, 8);
    expect(r.y).toBeGreaterThan(46);
    expect(pieces.every((p) => p.hp === BUILDINGS[p.kind].hp)).toBe(true);
    const gen = addBuilding(m, 0, 'generator', 41, 49, true);
    const w = addUnit(m, 1, 'warrior', 42.5, 42.5);
    issue(m, 1, { type: 'attack', ids: [w.id], target: gen.id });
    r.hp = 0;
    run(m, 6);
    expect(pieces.some((p) => p.hp < BUILDINGS[p.kind].hp)).toBe(true);
  });

  it('gates cost 40 and go up in lines like walls', () => {
    const m = arena();
    m.minerals[0] = 200;
    const plan = linePlan(m, 0, 'gate', { cx: 30, cy: 46 }, { cx: 36, cy: 46 });
    expect(plan.count).toBe(5);
    expect(plan.cost).toBe(200);
  });
});
