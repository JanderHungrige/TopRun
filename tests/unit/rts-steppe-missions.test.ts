import { describe, expect, it } from 'vitest';
import { WINTER_KINDS } from '../../src/data/rts/cold';
import { COMMANDER_UNITS } from '../../src/data/rts/commander-kinds';
import { MAPS } from '../../src/data/rts/maps';
import { BUILDINGS, COMMANDER_BUILDS } from '../../src/data/rts/match-kinds';
import { allowedIn, MISSIONS, missionOf } from '../../src/data/rts/missions';
import { RESEARCH, type ResearchKind } from '../../src/data/rts/research';
import type { Building, Match } from '../../src/game/rts/match';
import { buildable } from '../../src/game/rts/terrain';
import { makeMissionMatch, missionBrains } from '../../src/game/rts/mission';
import { UI_DE_RTS } from '../../src/i18n/ui-de-rts';
import { UI_EN_RTS } from '../../src/i18n/ui-en-rts';
import { COMMAND_LINES_DE } from '../../src/i18n/lines-command-de';
import { COMMAND_LINES_EN } from '../../src/i18n/lines-command-en';

// World 3 of the COMMAND campaign (doc 264): six missions in the steppe, one of them a rescue, the last two against two
// allied families.

const canStand = (m: Match, b: Building): boolean => buildable(m.ground, m.cells, b.cx, b.cy, b.size);

const STEPPE = MISSIONS.filter((m) => m.world === 3);

const WINTER: ReadonlySet<string> = new Set(WINTER_KINDS); // only where it is cold (doc 267)

describe('the steppe missions (doc 264)', () => {
  it('six in order on the steppe maps, the allies in 5 and 6, texts and go lines in both languages', () => {
    expect(STEPPE.map((m) => [m.id, m.number, m.map, m.enemy.family, m.ally?.family ?? null])).toEqual([
      ['c3m1', 1, 'longgrass', 'warpack', null], ['c3m2', 2, 'cutoff', 'warpack', null], ['c3m3', 3, 'granary', 'steward', null],
      ['c3m4', 4, 'deadline', 'steward', null], ['c3m5', 5, 'cause', 'warpack', 'steward'], ['c3m6', 6, 'horizon', 'warpack', 'steward'],
    ]);
    for (const m of STEPPE) {
      expect([MAPS[m.map].family, MAPS[m.map].world], m.id).toEqual([m.enemy.family, 'steppe']);
      if (m.ally) expect(MAPS[m.map].ally, m.id).toBeDefined();
      for (const key of [m.name, m.brief, ...m.goals.map((g) => g.text), ...m.bonus.map((b) => b.text)]) {
        expect(UI_EN_RTS[key as keyof typeof UI_EN_RTS], key).toBeTruthy();
        expect(UI_DE_RTS[key as keyof typeof UI_DE_RTS], key).toBeTruthy();
      }
      const go = `cmd.go.${m.id}` as keyof typeof COMMAND_LINES_EN;
      expect([COMMAND_LINES_EN[go]?.length, COMMAND_LINES_DE[go]?.length], go).toEqual([1, 1]);
    }
  });

  it('the kit only grows, smoke comes with the third mission, and the sixth has everything', () => {
    const sets = STEPPE.map((m) => allowedIn(m.id));
    for (let i = 1; i < sets.length; i++) for (const k of sets[i - 1]!) expect(sets[i]!.has(k)).toBe(true);
    expect(sets.map((s) => s.has('smoke'))).toEqual([false, false, true, true, true, true]);
    const research = (Object.keys(RESEARCH) as ResearchKind[]).filter((k) => RESEARCH[k].side === 0);
    for (const k of [...COMMANDER_BUILDS, ...Object.keys(COMMANDER_UNITS), ...research].filter((x) => !WINTER.has(x))) expect(sets[5]!.has(k as never), k).toBe(true);
  });

  it('builds each start on free ground: no building in another, on a field or in the grass', () => {
    for (const mission of STEPPE) {
      const m = makeMissionMatch(mission, 1);
      const taken = new Map<number, string>();
      const claim = (cx: number, cy: number, size: number, what: string): void => {
        for (let y = cy; y < cy + size; y++) {
          for (let x = cx; x < cx + size; x++) {
            const i = y * m.cells + x;
            expect(taken.get(i), `${mission.id}: ${what} on ${taken.get(i)} at ${x},${y}`).toBeUndefined();
            taken.set(i, what);
          }
        }
      };
      for (const p of m.patches) claim(p.cx, p.cy, 1, `patch ${p.cx},${p.cy}`);
      for (const v of m.vents) claim(v.cx, v.cy, v.size, `vent ${v.cx},${v.cy}`);
      for (const b of m.buildings) {
        claim(b.cx, b.cy, b.size, `${b.kind} ${b.cx},${b.cy}`);
        expect(m.ground.brush[b.cy * m.cells + b.cx], `${mission.id}: ${b.kind} in the grass`).toBe(0);
        expect(canStand(m, b), `${mission.id}: ${b.kind} at ${b.cx},${b.cy} on a cliff, in a river or on a ramp`).toBe(true);
      }
      for (const u of m.units) {
        const inside = m.buildings.find((b) => BUILDINGS[b.kind].solid && u.x > b.cx && u.x < b.cx + b.size && u.y > b.cy && u.y < b.cy + b.size);
        expect(inside?.kind, `${mission.id}: ${u.kind} at ${u.x},${u.y}`).toBeUndefined();
        expect(m.grid.blocked[Math.floor(u.y) * m.cells + Math.floor(u.x)], `${mission.id}: ${u.kind} at ${u.x},${u.y} on blocked ground`).toBe(0);
      }
    }
  });

  it('has a brain for each allied camp', () => {
    expect(missionBrains(missionOf('c3m4'), () => 'normal')).toHaveLength(1);
    expect(missionBrains(missionOf('c3m5'), () => 'normal')).toHaveLength(2);
    const m = makeMissionMatch(missionOf('c3m6'), 1);
    expect(m.camps.map((c) => c.family)).toEqual(['warpack', 'steward']);
    expect(m.buildings.filter((b) => b.side === 1).map((b) => b.kind).sort()).toEqual(['beacon', 'camp']);
  });
});
