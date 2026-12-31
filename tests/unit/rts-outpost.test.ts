import { describe, expect, it } from 'vitest';
import { missionOf } from '../../src/data/rts/missions';
import { newWaves, preyOf } from '../../src/game/rts/hive-war';
import { PACKS } from '../../src/data/rts/difficulty-packs';
import { addUnit, type Building, type Match, type Unit } from '../../src/game/rts/match';
import { boxSelect, intentAt } from '../../src/game/rts/match-intent';
import { issue } from '../../src/game/rts/match-orders';
import { supply, power } from '../../src/game/rts/match-power';
import { tickMatch } from '../../src/game/rts/match-step';
import { armyIds } from '../../src/game/rts/control-groups';
import { makeMissionMatch } from '../../src/game/rts/mission';
import { dueCues } from '../../src/game/rts/mission-cues';
import { newRun, stepMission } from '../../src/game/rts/objectives';
import { CONTACT_REACH, coreStands, heldCore } from '../../src/game/rts/outpost';

// A cut-off base of ours (doc 262): it stands and fights but does not answer until somebody of ours is at its gate.

const RESCUE = missionOf('c3m2');
const start = (): Match => makeMissionMatch(RESCUE, 1);
const core = (m: Match): Building => m.byId.get(m.outpost!.core) as Building;
const tick = (m: Match, n: number): void => {
  for (let i = 0; i < n; i++) tickMatch(m, []);
};
const heldUnits = (m: Match): Unit[] => m.units.filter((u) => u.held);

describe('The cut-off outpost (doc 262)', () => {
  it('stands from the start, held: no supply, no power, no selection, no orders', () => {
    const m = start();
    const alone = makeMissionMatch({ ...RESCUE, outpost: undefined }, 1);
    expect(heldUnits(m)).toHaveLength(RESCUE.outpost!.units.length);
    expect(m.buildings.filter((b) => b.held)).toHaveLength(RESCUE.outpost!.buildings.length + 1);
    expect(supply(m, 0)).toEqual(supply(alone, 0));
    expect(power(m, 0)).toEqual(power(alone, 0));
    expect(boxSelect(m, 0, 28, 13, 48, 29)).toEqual([]);
    expect(armyIds(m).some((id) => heldUnits(m).some((u) => u.id === id))).toBe(false);
    const u = heldUnits(m)[0]!;
    issue(m, 0, { type: 'move', ids: [u.id], x: 5, y: 5 });
    expect(u.order.type).toBe('idle');
    const barracks = m.buildings.find((b) => b.held && b.kind === 'barracks')!;
    expect(issue(m, 0, { type: 'train', id: barracks.id, kind: 'rifleman' })).not.toBeNull();
  });

  it('is a place to go to for a selection, and a tap without one picks it to be read', () => {
    const m = start();
    const own = m.units.find((u) => u.side === 0 && !u.held && u.kind === 'rifleman')!;
    const c = core(m);
    m.fog = false;
    expect(intentAt(m, 0, [own.id], c.x, c.y, { attack: false, command: false })).toMatchObject({ type: 'order', command: { type: 'move' } });
    expect(intentAt(m, 0, [], c.x, c.y, { attack: false, command: false })).toEqual({ type: 'select', ids: [c.id] });
  });

  it('shoots at who comes near', () => {
    const m = start();
    const foe = addUnit(m, 1, 'gunner', 48.5, 20.5);
    tick(m, 200);
    expect(foe.hp).toBeLessThan(100000);
    expect(m.units.includes(foe) && foe.hp > 0).toBe(false);
  });

  it('is handed over at once with its stores when an armed ground unit stands at its gate', () => {
    const m = start();
    const [minerals, fuel, cap] = [m.minerals[0], m.fuel[0], supply(m, 0).cap];
    const c = core(m);
    addUnit(m, 0, 'crawler', c.x, c.y - 3);
    addUnit(m, 0, 'gunship', c.x, c.y);
    tick(m, 10);
    expect(m.outpost!.relieved, 'a worker and a flier are no contact').toBe(false);
    addUnit(m, 0, 'rifleman', c.x - 1, c.y + 3);
    tick(m, 6);
    expect(m.outpost!.relieved).toBe(true);
    expect([...m.units, ...m.buildings].some((t) => t.held)).toBe(false);
    expect([m.minerals[0], m.fuel[0]]).toEqual([minerals + RESCUE.outpost!.minerals, fuel + RESCUE.outpost!.fuel]);
    expect(supply(m, 0).cap).toBeGreaterThan(cap);
    expect(CONTACT_REACH).toBe(5);
  });

  it('draws the enemy\'s first wave and every second one after, until it is reached', () => {
    const m = start();
    const c = core(m);
    const hq = m.buildings.find((b) => b.side === 0 && b.kind === 'hq' && !b.held)!;
    const w = newWaves(PACKS.normal);
    const goal = (sent: number, phase: 'home' | 'attack'): number | undefined => preyOf(m, { sent, phase })?.id;
    expect([w.sent, goal(0, 'home'), goal(1, 'attack'), goal(1, 'home'), goal(2, 'attack'), goal(2, 'home')]).toEqual([0, c.id, c.id, hq.id, hq.id, c.id]);
    m.outpost!.relieved = true;
    for (const b of m.buildings) b.held = false;
    expect(heldCore(m)).toBeNull();
    expect(goal(0, 'home')).toBe(hq.id);
  });

  it('losing its command post loses the mission; holding it is met only with everything else', () => {
    const m = start();
    const run = newRun(RESCUE, 'normal');
    stepMission(m, RESCUE, run);
    expect(run.met).toEqual([false, false, false]);
    addUnit(m, 0, 'rifleman', core(m).x - 1, core(m).y + 3);
    tick(m, 6);
    stepMission(m, RESCUE, run);
    expect(run.met).toEqual([true, false, false]);
    for (const b of m.buildings) if (b.side === 1 && b.kind === 'camp') b.hp = 0;
    stepMission(m, RESCUE, run);
    stepMission(m, RESCUE, run);
    expect([run.met, m.result]).toEqual([[true, true, true], 'won']);
    const lost = start();
    core(lost).hp = 0;
    tick(lost, 2);
    expect(coreStands(lost)).toBe(false);
    stepMission(lost, RESCUE, newRun(RESCUE, 'normal'));
    expect(lost.result).toBe('lost');
  });

  it('does not count as the last command post while it is cut off, nor its losses as ours', () => {
    const m = start();
    const run = newRun(RESCUE, 'normal');
    const sand = m.buildings.find((b) => b.held && b.kind === 'generator')!;
    sand.hp = 0;
    tickMatch(m, []);
    stepMission(m, RESCUE, run);
    expect(Object.values(run.lost).every((n) => n === 0)).toBe(true);
    const hq = m.buildings.find((b) => b.side === 0 && b.kind === 'hq' && !b.held)!;
    hq.hp = 0;
    tick(m, 2);
    expect(m.result).toBe('lost');
  });

  it('its captain calls in, and thanks at the gate', () => {
    const m = start();
    const run = newRun(RESCUE, 'normal');
    m.time = 20;
    expect(dueCues(m, RESCUE, run).map((c) => [c.speaker, c.key])).toContainEqual(['halvorsen', 'cmd.out.start']);
    core(m).hp *= 0.4;
    expect(dueCues(m, RESCUE, run).map((c) => c.key)).toContain('cmd.out.hit');
    m.outpost!.relieved = true;
    expect(dueCues(m, RESCUE, run).map((c) => c.key)).toContain('cmd.out.in');
  });

  it('is nowhere else: a mission without one has none', () => {
    const m = makeMissionMatch(missionOf('c3m1'), 1);
    expect([m.outpost, m.units.some((u) => u.held), coreStands(m)]).toEqual([null, false, true]);
  });
});
