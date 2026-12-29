import { describe, expect, it } from 'vitest';
import { UNITS, type UnitKind } from '../../src/data/rts/match-kinds';
import { COMMANDER_UNITS as TABLE } from '../../src/data/rts/commander-kinds';
import { barkOf, pitchOf } from '../../src/game/rts/barks';
import { BARKS } from '../../src/i18n/barks';

const COMMANDER_UNITS = Object.keys(TABLE) as UnitKind[];

// The troops' answers (doc 233): every kind of the commander's has a voice, the world's lines come in between.

describe('troops that answer (doc 233)', () => {
  it('every kind of the commander answers in both languages, the enemy never does', () => {
    for (const k of COMMANDER_UNITS) {
      expect([barkOf(k, 'desert', 0), barkOf(k, 'desert', 1)].every((x) => x && BARKS.en[x] && BARKS.de[x]), k).toBe(true);
      expect(pitchOf(k), k).toBeGreaterThan(0.5);
    }
    for (const k of Object.keys(UNITS) as UnitKind[]) if (!COMMANDER_UNITS.includes(k)) expect(barkOf(k, 'desert', 0), k).toBeNull();
  });

  it('every third answer is the world\u2019s, and every line of the pool comes round', () => {
    const said = Array.from({ length: 18 }, (_, n) => barkOf('tank', 'jungle', n));
    expect(said.filter((x) => x?.startsWith('jungle')).length).toBe(6);
    expect(new Set(said.filter((x) => x?.startsWith('jungle'))).size).toBe(6);
    expect(said.filter((x) => x === 'tank1').length).toBe(said.filter((x) => x === 'tank2').length);
  });

  it('no line is too long for its tag', () => {
    for (const s of [...Object.values(BARKS.en), ...Object.values(BARKS.de)]) expect(s.length, s).toBeLessThanOrEqual(50);
  });
});
