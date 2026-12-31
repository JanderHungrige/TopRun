import { describe, expect, it } from 'vitest';
import { SKIRMISH_MAP } from '../../src/data/rts/match-map';
import { addBuilding, makeMatch, type Building, type Match, type Unit } from '../../src/game/rts/match';
import { inside, refreshCover } from '../../src/game/rts/match-defence';
import { issue } from '../../src/game/rts/match-orders';
import { rallies, ralliesOf, rallyThing } from '../../src/game/rts/rally';
import { dugIn } from '../../src/game/rts/trench-duty';
import { stepMatch } from '../../src/game/rts/match-step';
import { panelButtons } from '../../src/scenes/rts/match-panel';

// Rally points (doc 258): the button, the flag's place, and what fresh troops do there.

const run = (m: Match, seconds: number): void => {
  for (let i = 0; i < seconds * 20; i++) stepMatch(m);
};

function setup(): { m: Match; barracks: Building } {
  const m = makeMatch(SKIRMISH_MAP, 1, { fog: false });
  m.units = m.units.filter((u) => u.side === 0);
  m.minerals[0] = 5000;
  for (const cx of [4, 7]) addBuilding(m, 0, 'quarters', cx, 40, true);
  return { m, barracks: addBuilding(m, 0, 'barracks', 28, 50, true) };
}

/** Trains a rifle squad and waits until it has got where it goes. */
function trained(m: Match, b: Building): Unit {
  const before = new Set(m.units.map((u) => u.id));
  expect(issue(m, 0, { type: 'train', id: b.id, kind: 'rifleman' })).toBeNull();
  run(m, 40);
  const u = m.units.find((x) => !before.has(x.id));
  if (!u) throw new Error('nobody came out');
  return u;
}

const ids = (m: Match, b: Building, all: boolean | null): string[] =>
  panelButtons(m, [b.id], all === null ? { type: 'normal' } : { type: 'rally', all }).map((x) => x.id);

describe('RTS rally points (doc 258)', () => {
  it('sends fresh troops to the flag, and leaves them at the door without one', () => {
    const { m, barracks } = setup();
    issue(m, 0, { type: 'rally', id: barracks.id, x: 34, y: 56, patch: 0 });
    const away = trained(m, barracks);
    expect(Math.hypot(away.x - 34, away.y - 56)).toBeLessThan(1);
    issue(m, 0, { type: 'unrally', id: barracks.id });
    const near = trained(m, barracks);
    expect(Math.hypot(near.x - barracks.x, near.y - barracks.y)).toBeLessThan(4);
  });

  it('sends infantry down into a trench and into a bunker', () => {
    const { m, barracks } = setup();
    const trench = addBuilding(m, 0, 'trench', 34, 52, true);
    const bunker = addBuilding(m, 0, 'bunker', 24, 54, true);
    refreshCover(m);
    expect(rallyThing(m, 0, trench.x, trench.y)).toBe(trench.id);
    expect(rallyThing(m, 0, bunker.x, bunker.y)).toBe(bunker.id);
    expect(rallyThing(m, 0, barracks.x, barracks.y)).toBe(0);
    issue(m, 0, { type: 'rally', id: barracks.id, x: trench.x, y: trench.y, patch: trench.id });
    const low = trained(m, barracks);
    expect(dugIn(m, low)?.id).toBe(trench.id);
    issue(m, 0, { type: 'rally', id: barracks.id, x: bunker.x, y: bunker.y, patch: bunker.id });
    const u = trained(m, barracks);
    expect(inside(m, bunker).map((x) => x.id)).toEqual([u.id]);
  });

  it('walks to the spot when what stood there is gone', () => {
    const { m, barracks } = setup();
    issue(m, 0, { type: 'rally', id: barracks.id, x: 34, y: 56, patch: 99999 });
    const u = trained(m, barracks);
    expect(Math.hypot(u.x - 34, u.y - 56)).toBeLessThan(1);
  });

  it('has a flag button on whatever trains, for all of a kind once there are two, and one to take the flag away', () => {
    const { m, barracks } = setup();
    expect(rallies(barracks)).toBe(true);
    expect(ids(m, barracks, null).slice(-2)).toEqual(['rally', 'cancel']);
    expect(ids(m, barracks, false)).toEqual(['cancel']);
    const second = addBuilding(m, 0, 'barracks', 34, 50, true);
    expect(ralliesOf(m, barracks, true).map((b) => b.id)).toEqual([barracks.id, second.id]);
    expect(ids(m, barracks, false)).toEqual(['cancel', 'rallyAll']);
    issue(m, 0, { type: 'rally', id: second.id, x: 34, y: 56, patch: 0 });
    expect(ids(m, barracks, false)).toEqual(['cancel', 'rallyAll']);
    expect(ids(m, barracks, true)).toEqual(['cancel', 'rallyAll', 'unrally']);
    const quarters = m.buildings.find((b) => b.kind === 'quarters');
    if (quarters) expect(ids(m, quarters, null)).not.toContain('rally');
  });
});
