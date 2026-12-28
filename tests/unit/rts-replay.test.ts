import { describe, expect, it } from 'vitest';
import { missionOf } from '../../src/data/rts/missions';
import type { PlayEntry } from '../../src/game/command-save';
import { issue, type Command } from '../../src/game/rts/match-orders';
import { tickMission } from '../../src/game/rts/mission';
import { noteDifficulty } from '../../src/game/rts/objectives';
import { advanceReplay, finishReplay, matchCheck, playOf, record, startMission, startReplay, tidy } from '../../src/game/rts/replay';

// Continue by replay (doc 175): a recorded mission comes back to the same match from its seed and command log.

/** Mission 1 played by a script: a generator, a barracks, rifle squads, a march, a difficulty change. */
function playScript(ticks: number) {
  const mission = missionOf('c1m1');
  const live = startMission(mission, 5, 'normal');
  const log: PlayEntry[] = [];
  const refusals: (string | null)[] = [];
  const give = (c: Command): void => {
    record(log, live.m, { c });
    refusals.push(issue(live.m, 0, c));
  };
  const pioneer = (): number => live.m.units.find((u) => u.side === 0 && u.kind === 'engineer')!.id;
  const building = (kind: string): number => live.m.buildings.find((b) => b.side === 0 && b.kind === kind && b.done)?.id ?? 0;
  for (let t = 0; t < ticks; t++) {
    const m = live.m;
    if (m.tick === 10) give({ type: 'build', id: pioneer(), kind: 'generator', cx: 12, cy: 36 });
    if (m.tick === 700) give({ type: 'build', id: pioneer(), kind: 'barracks', cx: 10, cy: 31 });
    if (m.tick === 900) give({ type: 'train', id: building('hq'), kind: 'crawler' });
    if (m.tick === 1100) {
      record(log, m, { d: 'hard' });
      live.level.d = 'hard';
      noteDifficulty(live.run, 'hard');
    }
    if (m.tick > 1500 && m.tick % 300 === 0 && building('barracks')) give({ type: 'train', id: building('barracks'), kind: 'rifleman' });
    if (m.tick === 3300) {
      const rifles = m.units.filter((u) => u.side === 0 && u.kind === 'rifleman').map((u) => u.id);
      give({ type: 'attackMove', ids: rifles, x: 30, y: 20 });
    }
    tickMission(m, live.brains, mission, live.run);
  }
  return { live, log, refusals };
}

describe('replay (doc 175)', () => {
  it('a recorded mission replays to the same match, objectives and difficulty', () => {
    const { live, log, refusals } = playScript(3600);
    expect(refusals.slice(0, 2)).toEqual([null, null]);
    expect(live.run.met.slice(0, 2)).toEqual([true, true]);
    expect(log.some((e) => 'd' in e)).toBe(true);
    const play = playOf(live, 5, 'normal', log);
    const r = startReplay(play);
    let slices = 0;
    while (!advanceReplay(r, 700)) slices++;
    finishReplay(r);
    expect(slices).toBeGreaterThanOrEqual(4);
    expect(r.live.m.tick).toBe(play.tick);
    expect(matchCheck(r.live.m)).toBe(play.check);
    expect(r.live.run.met).toEqual(live.run.met);
    expect(r.live.run.hardest).toBe('hard');
    expect(r.live.level.d).toBe('hard');
    expect(r.live.run.trained).toEqual(live.run.trained);
  }, 30000);

  it('the checksum tells two different matches apart', () => {
    const a = startMission(missionOf('c1m1'), 5, 'normal');
    const b = startMission(missionOf('c1m1'), 5, 'normal');
    expect(matchCheck(a.m)).toBe(matchCheck(b.m));
    b.m.units[0]!.hp -= 5;
    expect(matchCheck(a.m)).not.toBe(matchCheck(b.m));
  });

  it('an order given after the last tick is applied when the replay finishes', () => {
    const live = startMission(missionOf('c1m1'), 2, 'easy');
    for (let i = 0; i < 20; i++) tickMission(live.m, live.brains, live.mission, live.run);
    const log: PlayEntry[] = [];
    const engineer = live.m.units.find((u) => u.kind === 'engineer')!;
    const c: Command = { type: 'move', ids: [engineer.id], x: 14, y: 30 };
    record(log, live.m, { c });
    issue(live.m, 0, c);
    const play = playOf(live, 2, 'easy', log);
    const r = startReplay(play);
    while (!advanceReplay(r, 100));
    finishReplay(r);
    expect(r.live.m.units.find((u) => u.id === engineer.id)!.order.type).toBe(engineer.order.type);
    expect(matchCheck(r.live.m)).toBe(play.check);
  });

  it('tidies an order to a hundredth of a cell before it is logged, and leaves orders without a point alone (doc 176)', () => {
    expect(tidy({ type: 'move', ids: [3], x: 20.123456, y: 30.98765 })).toEqual({ type: 'move', ids: [3], x: 20.12, y: 30.99 });
    expect(tidy({ type: 'attackMove', ids: [1, 2], x: 7.005, y: 0.004 })).toEqual({ type: 'attackMove', ids: [1, 2], x: 7.01, y: 0 });
    const stop: Command = { type: 'stop', ids: [4] };
    expect(tidy(stop)).toBe(stop);
    const build: Command = { type: 'build', id: 9, kind: 'generator', cx: 12, cy: 14 };
    expect(tidy(build)).toBe(build);
  });
});
