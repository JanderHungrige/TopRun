import { describe, expect, it } from 'vitest';
import { MEDAL_IDS, MEDALS } from '../../src/data/medals';
import { MISSIONS } from '../../src/data/rts/missions';
import { stageOutfit } from '../../src/game/ceremony-stage';
import { freshCommand } from '../../src/game/command-save';
import { earnedMedals, ratedMedals } from '../../src/game/medals';
import { defaultSave, type SaveData } from '../../src/game/save';
import { medalCitation, medalName } from '../../src/i18n/content';
import { MEDALS_DE } from '../../src/i18n/medals-de';

// The Ground Command's ribbons (doc 222): the Desert Frontier Ribbon for a star on every desert mission, shown with
// the other medals but not rated on the flight ladder; its ceremony on Camp Promise's parade ground.

const desert = MISSIONS.filter((m) => m.world === 1);
const withDesert = (n: number): SaveData => ({
  ...defaultSave(), command: { ...freshCommand(), stars: Object.fromEntries(desert.slice(0, n).map((m) => [m.id, 1])) },
});

describe('Ground Command ribbons (doc 222)', () => {
  it('is a bronze ribbon of its own group', () => {
    expect(MEDAL_IDS).toContain('frontier1');
    expect(MEDALS.frontier1).toMatchObject({ group: 'command', look: { shape: 'ribbon', metal: 'bronze' } });
    expect(medalName('frontier1')).toBe('Desert Frontier Ribbon');
    expect(MEDALS_DE.frontier1.name).toBe('Wüstengrenz-Band');
    expect(medalCitation('frontier1')).toContain('new owners');
  });

  it('is earned with a star on every desert mission, not before', () => {
    expect(desert.length).toBe(6);
    expect(earnedMedals(withDesert(5), 0)).not.toContain('frontier1');
    expect(earnedMedals(withDesert(6), 0)).toContain('frontier1');
  });

  it('stays out of the flight ladder\'s rating', () => {
    expect(ratedMedals(withDesert(6), 0)).not.toContain('frontier1');
    expect(ratedMedals(withDesert(6), 0)).toEqual(earnedMedals(withDesert(6), 0).filter((id) => id !== 'frontier1'));
  });

  it('dresses the parade ground\'s officers in the sand camouflage', () => {
    expect(stageOutfit('field')).toBe('steppe');
  });
});
