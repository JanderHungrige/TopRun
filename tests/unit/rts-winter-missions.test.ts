import { describe, expect, it } from 'vitest';
import { COMMANDER_UNITS } from '../../src/data/rts/commander-kinds';
import { MAPS } from '../../src/data/rts/maps';
import { BUILDINGS, COMMANDER_BUILDS, UNITS } from '../../src/data/rts/match-kinds';
import { allowedIn, campaignOf, missionOf } from '../../src/data/rts/missions';
import { RESEARCH, type ResearchKind } from '../../src/data/rts/research';
import { armyOf } from '../../src/game/rts/brain-kit';
import { litAt } from '../../src/game/rts/glow';
import { addUnit } from '../../src/game/rts/match';
import { tickMatch } from '../../src/game/rts/match-step';
import { makeMissionMatch } from '../../src/game/rts/mission';
import { dueCues } from '../../src/game/rts/mission-cues';
import { missionStars, newRun, objectiveMet, progressOf, stepMission, STOVE_OUT } from '../../src/game/rts/objectives';
import { besieged, heldCore, stepOutpost } from '../../src/game/rts/outpost';
import { buildable } from '../../src/game/rts/terrain';
import { COMMAND_LINES_DE } from '../../src/i18n/lines-command-de';
import { COMMAND_LINES_EN } from '../../src/i18n/lines-command-en';
import { UI_DE_RTS } from '../../src/i18n/ui-de-rts';
import { UI_EN_RTS } from '../../src/i18n/ui-en-rts';

// World 4 of the COMMAND campaign (doc 271): six missions in the snow, and the new goals: the stove, the lights, the nests
// left asleep, the huts not burnt, a post that waits for a field kitchen.

const WINTER = campaignOf(4);
const ALL = [...WINTER, missionOf('c4x1')];

describe('the winter missions (doc 271)', () => {
  it('six in order on the winter maps, texts and go lines in both languages', () => {
    expect(WINTER.map((m) => [m.id, m.number, m.map, m.enemy.family])).toEqual([
      ['c4m1', 1, 'snowfall', 'hewer'], ['c4m2', 2, 'firelight', 'hewer'], ['c4m3', 3, 'boiler', 'swarm'],
      ['c4m4', 4, 'thinice', 'steward'], ['c4m5', 5, 'hatchery', 'swarm'], ['c4m6', 6, 'sunwell', 'steward'],
    ]);
    for (const m of ALL) {
      expect([MAPS[m.map].family, MAPS[m.map].world], m.id).toEqual([m.enemy.family, 'winter']);
      for (const key of [m.name, m.brief, ...m.goals.map((g) => g.text), ...m.bonus.map((b) => b.text)]) {
        expect(UI_EN_RTS[key as keyof typeof UI_EN_RTS], key).toBeTruthy();
        expect(UI_DE_RTS[key as keyof typeof UI_DE_RTS], key).toBeTruthy();
      }
      const go = `cmd.go.${m.id}` as keyof typeof COMMAND_LINES_EN;
      expect([COMMAND_LINES_EN[go]?.length, COMMAND_LINES_DE[go]?.length], go).toEqual([1, 1]);
    }
  });

  it('the kit only grows, the heat comes first, and the sixth has everything', () => {
    const sets = WINTER.map((m) => allowedIn(m.id));
    for (let i = 1; i < sets.length; i++) for (const k of sets[i - 1]!) expect(sets[i]!.has(k)).toBe(true);
    expect(sets.map((s) => s.has('heater') && s.has('brazier'))).toEqual(Array(6).fill(true));
    expect(sets.map((s) => s.has('kitchen'))).toEqual([false, true, true, true, true, true]);
    const research = (Object.keys(RESEARCH) as ResearchKind[]).filter((k) => RESEARCH[k].side === 0);
    for (const k of [...COMMANDER_BUILDS, ...Object.keys(COMMANDER_UNITS), ...research]) expect(sets[5]!.has(k as never), k).toBe(true);
  });

  it('leaves the guards of mission 3 at their hives: no wave takes them along, whatever comes near is fought', () => {
    const mission = ALL.find((x) => x.id === 'c4m3')!;
    const m = makeMissionMatch(mission, 1);
    const guards = m.units.filter((u) => u.side === 1 && u.held);
    expect(guards).toHaveLength(7);
    expect(armyOf(m, 1).some((u) => u.held)).toBe(false);
    const at = guards.map((u) => ({ x: u.x, y: u.y }));
    const foe = addUnit(m, 0, 'rifleman', at[0]!.x - 3, at[0]!.y);
    for (let i = 0; i < 200; i++) tickMatch(m, []);
    expect(foe.hp).toBeLessThan(UNITS.rifleman.hp);
    expect(Math.hypot(guards[3]!.x - at[3]!.x, guards[3]!.y - at[3]!.y)).toBeLessThan(2);
  });

  it('builds each start on free ground: nothing in another, on a field, in the woods, on the ice or on a ramp', () => {
    for (const mission of ALL) {
      const m = makeMissionMatch(mission, 1);
      const taken = new Map<number, string>();
      const lake = new Set(m.cold!.lake);
      const claim = (cx: number, cy: number, size: number, what: string): void => {
        for (let y = cy; y < cy + size; y++) {
          for (let x = cx; x < cx + size; x++) {
            const i = y * m.cells + x;
            expect(taken.get(i), `${mission.id}: ${what} on ${taken.get(i)} at ${x},${y}`).toBeUndefined();
            expect(lake.has(i), `${mission.id}: ${what} on the ice at ${x},${y}`).toBe(false);
            expect(m.ground.brush[i], `${mission.id}: ${what} in the woods at ${x},${y}`).toBe(0);
            taken.set(i, what);
          }
        }
      };
      for (const p of m.patches) claim(p.cx, p.cy, 1, `patch ${p.cx},${p.cy}`);
      for (const v of m.vents) claim(v.cx, v.cy, v.size, `vent ${v.cx},${v.cy}`);
      for (const b of m.buildings) {
        claim(b.cx, b.cy, b.size, `${b.kind} ${b.cx},${b.cy}`);
        expect(buildable(m.ground, m.cells, b.cx, b.cy, b.size), `${mission.id}: ${b.kind} at ${b.cx},${b.cy}`).toBe(true);
      }
      const wrong: string[] = [];
      for (const u of m.units) {
        const inside = m.buildings.find((b) => BUILDINGS[b.kind].solid && u.x > b.cx && u.x < b.cx + b.size && u.y > b.cy && u.y < b.cy + b.size);
        if (inside || m.grid.blocked[Math.floor(u.y) * m.cells + Math.floor(u.x)]) wrong.push(`${u.kind} at ${u.x},${u.y}${inside ? ` in ${inside.kind}` : ''}`);
      }
      expect(wrong, mission.id).toEqual([]);
    }
  });

  it('a night has its own air: a degree colder every minute, and the last stove a dead boiler', () => {
    const night = makeMissionMatch(missionOf('c4m3'), 1).cold!;
    expect([night.degrees, night.fall, night.boiler]).toEqual([MAPS.boiler.degrees, 1, true]);
    const stove = makeMissionMatch(missionOf('c4x1'), 1);
    expect([stove.cold!.boiler, stove.fuel[0], stove.minerals[0]]).toEqual([false, 30, 160]);
  });
});

describe('the new goals (doc 271)', () => {
  it('the far post waits for a field kitchen, and no wave is sent against it', () => {
    const m = makeMissionMatch(missionOf('c4m2'), 1);
    const core = heldCore(m)!;
    expect(besieged(m)).toBeNull();
    addUnit(m, 0, 'rifleman', core.x - 3, core.y);
    m.tick = 5;
    stepOutpost(m);
    expect(m.outpost!.relieved).toBe(false);
    addUnit(m, 0, 'kitchen', core.x - 3, core.y + 1);
    stepOutpost(m);
    expect(m.outpost!.relieved).toBe(true);
    expect(m.minerals[0]).toBe(missionOf('c4m2').start.minerals! + 350);
  });

  it('a stove out for too long loses the night; kept to the end it wins it', () => {
    const mission = missionOf('c4x1');
    const m = makeMissionMatch(mission, 1);
    const run = newRun(mission, 'normal');
    m.cold!.out = STOVE_OUT - 1;
    stepMission(m, mission, run);
    expect([m.result, run.met]).toEqual([null, [false, false]]);
    m.cold!.out = STOVE_OUT;
    stepMission(m, mission, run);
    expect(m.result).toBe('lost');
    const again = makeMissionMatch(mission, 1);
    const fine = newRun(mission, 'normal');
    again.time = 600;
    stepMission(again, mission, fine);
    stepMission(again, mission, fine);
    expect([again.result, fine.met]).toEqual(['won', [true, true]]);
  });

  it('the lights of the last valley have burnt for long: their rounds are mild from the first second (doc 267)', () => {
    const m = makeMissionMatch(missionOf('c4m6'), 1);
    const spires = m.buildings.filter((b) => b.kind === 'spire');
    expect(spires).toHaveLength(5);
    for (const b of spires) expect(litAt(m, b.x + 1.5, b.y), `${b.cx},${b.cy}`).toBe(true);
  });

  it('lights are spires and beacons; limits hold until they are passed', () => {
    const six = missionOf('c4m6');
    const m = makeMissionMatch(six, 1);
    const run = newRun(six, 'normal');
    run.fallen = { spire: 3, beacon: 1, chamber: 4 };
    expect(progressOf(six.goals[0]!, m, run, six)).toEqual({ n: 4, of: 5 });
    const five = missionOf('c4m5');
    const nests = makeMissionMatch(five, 1);
    nests.cold!.woken = 2;
    expect(objectiveMet(five.bonus[0], nests, newRun(five, 'normal'), five)).toBe(true);
    nests.cold!.woken = 3;
    expect(objectiveMet(five.bonus[0], nests, newRun(five, 'normal'), five)).toBe(false);
    const stove = missionOf('c4x1');
    const night = makeMissionMatch(stove, 1);
    const lost = newRun(stove, 'normal');
    night.result = 'won';
    [night.cold!.burnt, lost.lost.squads] = [4, 2];
    expect(missionStars(night, stove, lost)).toBe(3);
    [night.cold!.burnt, lost.lost.squads] = [5, 3];
    expect(missionStars(night, stove, lost)).toBe(1);
  });
});

describe('the winter on the radio (doc 271)', () => {
  const said = (id: 'c4m1' | 'c4m2' | 'c4m5' | 'c4m6', change: (m: ReturnType<typeof makeMissionMatch>) => void): string[] => {
    const mission = missionOf(id);
    const m = makeMissionMatch(mission, 1);
    change(m);
    return dueCues(m, mission, newRun(mission, 'normal')).map((c) => `${c.speaker}:${c.key}`);
  };

  it('speaks up when somebody freezes, before a blizzard, and when a plant goes out', () => {
    expect(said('c4m1', () => undefined)).not.toContain('major:cmd.w.cold');
    expect(said('c4m1', (m) => { m.units.find((u) => u.kind === 'rifleman')!.warm = 0; })).toContain('major:cmd.w.cold');
    expect(said('c4m1', (m) => { m.cold!.storm.told = true; })).toContain('ortega:cmd.w.storm');
    expect(said('c4m2', (m) => { m.fuel[0] = 0; m.buildings.find((b) => b.kind === 'heater' && !b.held)!.lit = false; })).toContain('ortega:cmd.w.out');
  });

  it('a nest that wakes, the sergeant of the far post instead of the captain, and what nobody says after the valley', () => {
    expect(said('c4m5', (m) => { m.cold!.woken = 1; })).toContain('ortega:cmd.w.woke');
    expect(said('c4m2', (m) => { m.time = 20; })).toContain('nyland:cmd.ny.start');
    expect(said('c4m6', (m) => { m.result = 'won'; })).toEqual(['major:cmd.won', 'ortega:cmd.w.yesterday', 'major:cmd.w.subject']);
  });
});
