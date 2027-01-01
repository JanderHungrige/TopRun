import { describe, expect, it } from 'vitest';
import { WINTER_KINDS } from '../../src/data/rts/cold';
import { COMMANDER_UNITS } from '../../src/data/rts/commander-kinds';
import { MAPS } from '../../src/data/rts/maps';
import { COMMANDER_BUILDS } from '../../src/data/rts/match-kinds';
import { allowedIn, MISSIONS, missionOf } from '../../src/data/rts/missions';
import { RESEARCH, type ResearchKind } from '../../src/data/rts/research';
import { addUnit, type Match } from '../../src/game/rts/match';
import { makeMissionMatch } from '../../src/game/rts/mission';
import { dueCues } from '../../src/game/rts/mission-cues';
import { newRun, objectiveMet, stepMission } from '../../src/game/rts/objectives';
import { UI_DE_RTS } from '../../src/i18n/ui-de-rts';
import { UI_EN_RTS } from '../../src/i18n/ui-en-rts';
import { COMMAND_LINES_DE } from '../../src/i18n/lines-command-de';
import { COMMAND_LINES_EN } from '../../src/i18n/lines-command-en';

// World 2 of the COMMAND campaign (doc 226): the jungle's six missions, their unlocks from a larger first kit, the burn
// objective and the radio's call when the enemy comes out of the green.

const JUNGLE = MISSIONS.filter((m) => m.world === 2);

const burnt = (side: 0 | 1): Match['events'][number] => ({ type: 'burnt', side, x: 5.5, y: 5.5 });

const WINTER: ReadonlySet<string> = new Set(WINTER_KINDS); // only where it is cold (doc 267)

describe('the jungle missions (doc 226)', () => {
  it('six in order on the jungle maps, Swarm then Warpacks, two bonuses each, texts and go lines in both languages', () => {
    expect(JUNGLE.map((m) => [m.id, m.number, m.map, m.enemy.family])).toEqual([
      ['c2m1', 1, 'canopy', 'swarm'], ['c2m2', 2, 'firebreak', 'swarm'], ['c2m3', 3, 'delta', 'swarm'],
      ['c2m4', 4, 'hollow', 'swarm'], ['c2m5', 5, 'stilts', 'warpack'], ['c2m6', 6, 'heart', 'warpack'],
    ]);
    for (const m of JUNGLE) {
      expect(MAPS[m.map].family, m.id).toBe(m.enemy.family);
      expect(MAPS[m.map].world, m.id).toBe('jungle');
      expect(m.bonus).toHaveLength(2);
      for (const key of [m.name, m.brief, ...m.goals.map((g) => g.text), ...m.bonus.map((b) => b.text)]) {
        expect(UI_EN_RTS[key as keyof typeof UI_EN_RTS], key).toBeTruthy();
        expect(UI_DE_RTS[key as keyof typeof UI_DE_RTS], key).toBeTruthy();
      }
      const go = `cmd.go.${m.id}` as keyof typeof COMMAND_LINES_EN;
      expect([COMMAND_LINES_EN[go]?.length, COMMAND_LINES_DE[go]?.length], go).toEqual([1, 1]);
    }
  });

  it('unlocks grow from the jungle\'s own larger kit; mission 6 allows everything the commander has', () => {
    const sets = JUNGLE.map((m) => allowedIn(m.id));
    for (let i = 1; i < sets.length; i++) for (const k of sets[i - 1]!) expect(sets[i]!.has(k)).toBe(true);
    expect(sets[0]!.has('depot') && sets[0]!.has('mg') && sets[0]!.has('flamer') && !sets[0]!.has('tank')).toBe(true);
    expect(allowedIn('c1m1').has('depot')).toBe(false);
    expect(sets.map((s) => s.has('incendiary'))).toEqual([false, false, false, true, true, true]);
    expect(MISSIONS.filter((m) => m.world === 1).some((m) => allowedIn(m.id).has('incendiary'))).toBe(false);
    const research = (Object.keys(RESEARCH) as ResearchKind[]).filter((k) => RESEARCH[k].side === 0 && k !== 'smoke'); // smoke shells are the steppe's (doc 260)
    for (const k of [...COMMANDER_BUILDS, ...Object.keys(COMMANDER_UNITS), ...research].filter((x) => !WINTER.has(x))) expect(sets[5]!.has(k as never), k).toBe(true);
  });

  it('builds each start on free ground: what stands, the units, the minerals', () => {
    for (const mission of JUNGLE) {
      const m = makeMissionMatch(mission, 1);
      const own = m.buildings.filter((b) => b.side === 0);
      expect(own.length, mission.id).toBe(1 + (mission.start.buildings?.length ?? 0));
      expect(own.every((b) => b.done && b.hp > 0), mission.id).toBe(true);
      if (mission.start.minerals !== undefined) expect(m.minerals[0]).toBe(mission.start.minerals);
    }
    const m2 = makeMissionMatch(missionOf('c2m2'), 1);
    expect(m2.units.filter((u) => u.side === 0 && u.kind === 'flamer')).toHaveLength(1);
    expect(m2.buildings.some((b) => b.side === 0 && b.kind === 'depot')).toBe(true);
  });
});

describe('the burn objective (doc 226)', () => {
  it('counts the cells the commander\'s fires burnt, not the enemy\'s, and is met at its count', () => {
    const mission = missionOf('c2m1');
    const m = makeMissionMatch(mission, 1);
    const run = newRun(mission, 'normal');
    const goal = mission.goals[0]!;
    expect(goal.type).toBe('burn');
    m.events.push(...Array.from({ length: 11 }, () => burnt(0)), burnt(1), burnt(1));
    stepMission(m, mission, run);
    expect([run.burnt, objectiveMet(goal, m, run, mission), run.met[0]]).toEqual([11, false, false]);
    m.events.length = 0;
    m.events.push(burnt(0));
    stepMission(m, mission, run);
    expect([run.burnt, run.met[0], m.result]).toEqual([12, true, null]);
  });
});

describe('the radio in the jungle (doc 226)', () => {
  it('calls out an enemy in the green close to the commander\'s units, once', () => {
    const mission = missionOf('c2m1');
    const m = makeMissionMatch(mission, 1);
    const run = newRun(mission, 'normal');
    run.said.push('go');
    const at = (): number => m.ground.brush.findIndex((b, i) => b === 1 && Math.abs((i % m.cells) - 12) < 6 && Math.abs(Math.floor(i / m.cells) - 30) < 6);
    const i = at();
    expect(i).toBeGreaterThanOrEqual(0);
    const [x, y] = [(i % m.cells) + 0.5, Math.floor(i / m.cells) + 0.5];
    m.tick = 0;
    expect(dueCues(m, mission, run).some((c) => c.id === 'green')).toBe(false);
    addUnit(m, 1, 'warrior', x, y);
    addUnit(m, 0, 'rifleman', x + 4, y);
    expect(dueCues(m, mission, run).map((c) => [c.id, c.key])).toContainEqual(['green', 'cmd.green']);
    expect(dueCues(m, mission, run).some((c) => c.id === 'green')).toBe(false);
  });
});
