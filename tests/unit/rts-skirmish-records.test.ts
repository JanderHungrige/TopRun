import { describe, expect, it } from 'vitest';
import { ALLY_MAPS } from '../../src/data/rts/map-ids';
import { SKIRMISH_MAPS } from '../../src/data/rts/maps';
import { freshCommand, parseCommand } from '../../src/game/command-save';
import { PAIRS, type SkirmishChoice } from '../../src/game/rts/skirmish';
import { beaten, medalOf, noteWin, parseRecords, recordOf } from '../../src/game/rts/skirmish-records';

// The skirmish's best times and medals (doc 232).

const c: SkirmishChoice = { map: 'dunes', family: 'warpack', ally: null, level: 'normal' };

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
    expect(beaten(r)).toEqual({ n: 1, of: SKIRMISH_MAPS.length * 3 + ALLY_MAPS.length * PAIRS.length });
  });

  it('keeps two allied enemies apart from either alone (doc 261)', () => {
    const two: SkirmishChoice = { map: 'cause', family: 'warpack', ally: 'steward', level: 'normal' };
    const { records } = noteWin({}, two, 1200);
    expect(records).toEqual({ 'cause:warpack+steward:normal': 1200 });
    expect([medalOf(records, 'cause', 'warpack', 'steward'), medalOf(records, 'cause', 'warpack')]).toEqual(['normal', null]);
    expect(parseRecords({ ...records, 'dunes:warpack+steward:normal': 5 })).toEqual(records);
  });

  it('reads a save, dropping what it does not know', () => {
    expect(parseRecords({ 'dunes:warpack:normal': 700, 'dunes:warpack:mad': 3, 'x:y:z': 1, 'pass:swarm:easy': -4, 'pass:swarm:hard': 'a' }))
      .toEqual({ 'dunes:warpack:normal': 700 });
    expect(parseRecords(null)).toEqual({});
    expect(parseCommand({ records: { 'dunes:warpack:normal': 700 } }).records).toEqual({ 'dunes:warpack:normal': 700 });
    expect(freshCommand().records).toEqual({});
  });
});
