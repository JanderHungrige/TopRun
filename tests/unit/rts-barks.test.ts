import { describe, expect, it } from 'vitest';
import { COMMANDER_UNITS as TABLE } from '../../src/data/rts/commander-kinds';
import { CREW, crewOfBuilding, crewOfUnit } from '../../src/data/rts/field-crew';
import { MAPS } from '../../src/data/rts/maps';
import { BUILDINGS, COMMANDER_BUILDS, UNITS, type BuildingKind, type UnitKind } from '../../src/data/rts/match-kinds';
import { BARK_EVERY, buildingTopic, FIRST_ANSWERS, HANDOVER, HURT, lineFor, mayWrite, topicOf, unitTopic } from '../../src/game/rts/barks';
import { addBuilding, addUnit, makeMatch } from '../../src/game/rts/match';
import { BARKS } from '../../src/i18n/barks';

const COMMANDER_UNITS = Object.keys(TABLE) as UnitKind[];
const match = () => makeMatch(MAPS.dunes, 1, { family: 'warpack' });

// The people who answer on the battlefield (docs 233, 245): a person for each kind, the world's lines in between.

describe('voices on the battlefield (docs 233, 245)', () => {
  it('every unit type of the commander has somebody of its own with lines, the enemy never answers', () => {
    for (const k of COMMANDER_UNITS) expect(unitTopic(k)?.lines.length, k).toBeGreaterThanOrEqual(4);
    expect(new Set(COMMANDER_UNITS.map(crewOfUnit)).size).toBe(COMMANDER_UNITS.length);
    for (const k of Object.keys(UNITS) as UnitKind[]) if (!COMMANDER_UNITS.includes(k)) expect(unitTopic(k), k).toBeNull();
  });

  it('the base, the tech and the defences have their own voices, an enemy building none', () => {
    for (const k of COMMANDER_BUILDS) expect(buildingTopic(k)?.lines.length, k).toBeGreaterThanOrEqual(2);
    expect([crewOfBuilding('hq'), crewOfBuilding('airfield'), crewOfBuilding('mg'), crewOfBuilding('trench')]).toEqual(['vera', 'kenji', 'mara', 'mara']);
    for (const k of Object.keys(BUILDINGS) as BuildingKind[]) if (!COMMANDER_BUILDS.includes(k)) expect(buildingTopic(k), k).toBeNull();
  });

  it('knows what is picked: one kind, a group, a hurt unit, a building site, the enemy', () => {
    const m = match();
    const [tank, buggy, foe] = [addUnit(m, 0, 'tank', 20, 20), addUnit(m, 0, 'buggy', 22, 20), addUnit(m, 1, 'brawler', 24, 20)];
    const mg = addBuilding(m, 0, 'mg', 30, 30, false);
    expect(topicOf(m, [])).toBeNull();
    expect(topicOf(m, [foe.id])).toBeNull();
    expect(topicOf(m, [tank.id])?.who).toBe('tank');
    expect(topicOf(m, [tank.id, buggy.id])).toMatchObject({ who: 'jonas', lines: ['mixed1', 'mixed2', 'mixed3', 'mixed4'] });
    expect(topicOf(m, [mg.id])).toMatchObject({ who: 'mara', lines: ['site1', 'site2'] });
    mg.done = true;
    m.share[0] = 0.5;
    expect(topicOf(m, [mg.id])?.lines).toEqual(BUILDINGS.mg.powered ? ['dark1', 'dark2'] : ['mg1', 'mg2']);
    tank.hp = UNITS.tank.hp * HURT - 1;
    expect(topicOf(m, [tank.id])?.lines).toContain('hurt1');
  });

  it('every third answer is the world\u2019s, and every line comes round', () => {
    const topic = unitTopic('tank');
    if (!topic) throw new Error('no tank voice');
    const said = Array.from({ length: 36 }, (_, n) => lineFor(topic, 'jungle', n, Math.floor(n / 3)));
    expect(said.filter((x) => x?.startsWith('jungle')).length).toBe(12);
    expect(new Set(said).size).toBe(6 + topic.lines.length);
    const hq = buildingTopic('hq');
    for (const n of FIRST_ANSWERS) expect(lineFor(topic, 'desert', n, 7)?.startsWith('tank')).toBe(true); // the first word is one's own
    expect(hq && lineFor(hq, 'jungle', 2, 0)).toBe('staffJungle1');
  });

  it('somebody new answers almost at once, the same person after a while', () => {
    expect(mayWrite(null, 'tank', 0)).toBe(true);
    expect(mayWrite({ who: 'tank', at: 10 }, 'tank', 10 + BARK_EVERY - 0.1)).toBe(false);
    expect(mayWrite({ who: 'tank', at: 10 }, 'tank', 10 + BARK_EVERY)).toBe(true);
    expect(mayWrite({ who: 'tank', at: 10 }, 'vera', 10 + HANDOVER)).toBe(true);
    expect(mayWrite({ who: 'tank', at: 10 }, 'vera', 10.1)).toBe(false);
  });

  it('no line is too long for two short rows, and no two people share a name', () => {
    for (const s of [...Object.values(BARKS.en), ...Object.values(BARKS.de)]) expect(s.length, s).toBeLessThanOrEqual(60);
    expect(new Set(Object.values(CREW).map((c) => c.name)).size).toBe(Object.keys(CREW).length);
  });
});
