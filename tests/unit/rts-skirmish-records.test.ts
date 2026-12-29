import { describe, expect, it } from 'vitest';
import { MAP_IDS } from '../../src/data/rts/maps';
import { freshCommand, parseCommand } from '../../src/game/command-save';
import type { SkirmishChoice } from '../../src/game/rts/skirmish';
import { beaten, medalOf, noteWin, parseRecords, recordOf } from '../../src/game/rts/skirmish-records';

// The skirmish's best times and medals (doc 232).

const c: SkirmishChoice = { map: 'dunes', family: 'warpack', level: 'normal' };

describe('Skirmish records (doc 232)', () => {
  it('keeps the best time and says when it is a new one', () => {
    const first = noteWin({}, c, 700.4);
    expect(first).toEqual({ records: { 'dunes:warpack:normal': 700 }, best: true });
    expect(noteWin(first.records, c, 720).best).toBe(false);
    const faster = noteWin(first.records, c, 650);
    expect(faster.best).toBe(true);
    expect(recordOf(faster.records, c)).toBe(650);
    expect(recordOf(faster.records, { ...c, level: 'hard' })).toBeNull();
  });

  it('gives the medal of the hardest difficulty beaten and counts the pairs', () => {
    const r = noteWin(noteWin({}, { ...c, level: 'hard' }, 900).records, { ...c, level: 'easy' }, 500).records;
    expect(medalOf(r, 'dunes', 'warpack')).toBe('hard');
    expect(medalOf(r, 'dunes', 'swarm')).toBeNull();
    expect(beaten(r)).toEqual({ n: 1, of: MAP_IDS.length * 3 });
  });

  it('reads a save, dropping what it does not know', () => {
    expect(parseRecords({ 'dunes:warpack:normal': 700, 'dunes:warpack:mad': 3, 'x:y:z': 1, 'pass:swarm:easy': -4, 'pass:swarm:hard': 'a' }))
      .toEqual({ 'dunes:warpack:normal': 700 });
    expect(parseRecords(null)).toEqual({});
    expect(parseCommand({ records: { 'dunes:warpack:normal': 700 } }).records).toEqual({ 'dunes:warpack:normal': 700 });
    expect(freshCommand().records).toEqual({});
  });
});
