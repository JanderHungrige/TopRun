import { describe, expect, it } from 'vitest';
import { DOCTRINES, type DoctrineId } from '../../src/data/rts/doctrines';
import { UNITS } from '../../src/data/rts/match-kinds';
import { missionOf } from '../../src/data/rts/missions';
import { doctrineOpen, doctrinesOpened, freshCommand, parseCommand, parsePlay, pickDoctrine, type CommandSave } from '../../src/game/command-save';
import {
  BUILD_PACE, buildPace, DOCTRINE_NUMBER, GIFT_FUEL, GIFT_MINERALS, HEAL_PACE, healPace, REFILL_SHARE, refillShare, SCRAP_BACK, scrapBack,
  TRAIN_PACE, trainPace,
} from '../../src/game/rts/doctrine';
import { explored } from '../../src/game/rts/fog';
import { makeMissionMatch, tickMission } from '../../src/game/rts/mission';
import { advanceReplay, matchCheck, playOf, startMission, startReplay } from '../../src/game/rts/replay';
import { rank } from '../../src/game/rts/squads';
import { refillPrice } from '../../src/game/rts/squad-orders';
import { DOCTRINE_TEXT } from '../../src/i18n/doctrines';
import { doctrineButtons, doctrineDoes, doctrineOf } from '../../src/scenes/rts/doctrine-panel';

// The doctrines (doc 234): opened by stars, one picked, carried by the mission and its saved play; side 0 only.

const stars = (n: number): CommandSave['stars'] => {
  const ids = ['c1m1', 'c1m2', 'c1m3', 'c1m4', 'c1m5', 'c1m6', 'c2m1', 'c2m2', 'c2m3', 'c2m4', 'c2m5', 'c2m6'] as const;
  return Object.fromEntries(ids.map((id, i) => [id, Math.max(0, Math.min(3, n - i * 3))]).filter(([, v]) => v !== 0));
};
const withStars = (n: number): CommandSave => ({ ...freshCommand(), stars: stars(n) });
const c1m4 = missionOf('c1m4');
const start = (id: DoctrineId | null) => makeMissionMatch(c1m4, 1, id);

describe('opening and picking (doc 234)', () => {
  it('opens one after the other, the last before every star is needed', () => {
    expect(DOCTRINES.map((d) => d.stars)).toEqual([...DOCTRINES.map((d) => d.stars)].sort((a, b) => a - b));
    expect(DOCTRINES[DOCTRINES.length - 1]?.stars).toBeLessThan(36);
    for (const d of DOCTRINES) expect([doctrineOpen(withStars(d.stars - 1), d.id), doctrineOpen(withStars(d.stars), d.id)], d.id).toEqual([false, true]);
    expect(doctrinesOpened(withStars(3), withStars(7))).toEqual(['oldHands', 'convoy']);
  });

  it('keeps an open pick in the save, drops a locked one and junk', () => {
    const c = pickDoctrine(withStars(4), 'oldHands');
    expect(parseCommand(JSON.parse(JSON.stringify(c))).doctrine).toBe('oldHands');
    expect(pickDoctrine(withStars(1), 'oldHands').doctrine).toBeNull();
    expect(pickDoctrine(c, null).doctrine).toBeNull();
    expect(parseCommand({ ...withStars(1), doctrine: 'oldHands' }).doctrine).toBeNull();
    expect(parseCommand({ ...withStars(36), doctrine: 'cheat' }).doctrine).toBeNull();
  });

  it('has a card for each, words for each, NONE and DONE', () => {
    expect(doctrineButtons().map((b) => doctrineOf(b.id))).toEqual([...DOCTRINES.map((d) => d.id), null, undefined]);
    for (const d of DOCTRINES) {
      const has = DOCTRINE_TEXT.en[`${d.id}.does`].includes('{n}');
      expect([DOCTRINE_TEXT.de[`${d.id}.does`].includes('{n}'), DOCTRINE_NUMBER[d.id] !== undefined], d.id).toEqual([has, has]);
      expect(doctrineDoes(d.id)).not.toContain('{');
    }
  });
});

describe('what a doctrine does (doc 234)', () => {
  it('hands out its gifts at the start', () => {
    const plain = start(null);
    expect(start('quartermaster').minerals[0] - plain.minerals[0]).toBe(GIFT_MINERALS);
    expect(start('convoy').fuel[0] - plain.fuel[0]).toBe(GIFT_FUEL);
    const squads = (id: DoctrineId | null) => start(id).units.filter((u) => u.side === 0 && u.kind === 'rifleman');
    expect(squads('oldHands').length - squads(null).length).toBe(1);
    expect(squads('oldHands').some((u) => rank(u) === 1)).toBe(true);
  });

  it('puts the enemy main on the map', () => {
    const [plain, paper] = [start(null), start('paper')];
    const main = paper.buildings.find((b) => b.side === 1);
    if (!main) throw new Error('no enemy main');
    expect([explored(plain, 0, main.x, main.y), explored(paper, 0, main.x, main.y), paper.memory[0].has(main.id)]).toEqual([false, true, true]);
  });

  it('changes pace, healing and prices for the commander only', () => {
    const [none, sand, stretch, train, scrap] = [start(null), start('sandbags'), start('stretcher'), start('training'), start('scrap')];
    expect([buildPace(none, 0), buildPace(sand, 0), buildPace(sand, 1)]).toEqual([1, BUILD_PACE, 1]);
    expect([healPace(stretch, 0), healPace(stretch, 1), refillShare(stretch, 0), refillShare(none, 0)]).toEqual([HEAL_PACE, 1, REFILL_SHARE, 1]);
    expect([trainPace(train, 0, 'barracks'), trainPace(train, 0, 'depot'), trainPace(train, 1, 'barracks')]).toEqual([TRAIN_PACE, 1, 1]);
    expect(refillPrice('rifleman', 50, REFILL_SHARE).cost).toBeLessThan(refillPrice('rifleman', 50).cost);
    const before = [scrap.minerals[0], scrap.minerals[1], none.minerals[0]];
    for (const m of [scrap, none]) for (const side of [0, 1] as const) scrapBack(m, { side, kind: 'tank' });
    expect([scrap.minerals[0], scrap.minerals[1], none.minerals[0]]).toEqual([(before[0] ?? 0) + Math.round(UNITS.tank.cost * SCRAP_BACK), before[1], before[2]]);
  });
});

describe('a mission in progress (doc 234)', () => {
  it('continues with the doctrine it was started with', () => {
    const live = startMission(c1m4, 5, 'normal', 'oldHands');
    for (let i = 0; i < 200; i++) tickMission(live.m, live.brains, c1m4, live.run);
    const play = parsePlay(JSON.parse(JSON.stringify(playOf(live, 5, 'normal', []))));
    if (!play) throw new Error('play lost');
    expect(play.doctrine).toBe('oldHands');
    const r = startReplay(play);
    while (!advanceReplay(r, 100));
    expect([r.live.m.doctrine, matchCheck(r.live.m)]).toEqual(['oldHands', play.check]);
  });
});
