import { HEATER_BURNS, BURN_DOWN } from '../../data/rts/cold';
import { BUILDINGS } from '../../data/rts/match-kinds';
import type { Building, Match, Unit } from '../../game/rts/match';
import { coldWork, warmShare } from '../../game/rts/cold';
import { burns, mayBurn } from '../../game/rts/heat';
import { t } from '../../i18n/i18n';
import type { Spec } from './match-panel-tech';

// The winter in the match's panel (doc 267): a heat plant is put out and lit, one of our own buildings burnt down for its
// heat (asked once more), and what the cold does to what is selected.

/** PUT OUT or LIGHT for a heat plant, BURN IT for whatever may be burnt. */
export function winterSpecs(m: Match, b: Building): Spec[] {
  if (!m.cold) return [];
  const out: Spec[] = [];
  if (b.kind === 'heater') out.push({ id: 'stoke', label: t(b.off ? 'rts.m.stokeOn' : 'rts.m.stokeOff'), primary: b.off });
  if (mayBurn(m, b)) out.push({ id: 'burnDown', label: t('rts.m.burnDown') });
  return out;
}

/** The question before a building goes up in flames. */
export const sureSpecs = (b: Building): Spec[] => [
  { id: 'burnSure', label: t('rts.m.burnSure', { n: Math.round(BUILDINGS[b.kind].cost * BURN_DOWN) }), primary: true },
  { id: 'cancel', label: t('rts.m.back') },
];

/** What the cold says about one of our buildings: its fire, or that it works more slowly. */
export function winterLine(m: Match, b: Building): string | null {
  if (!m.cold) return null;
  if (b.kind === 'brazier') return t('rts.m.brazierLeft', { n: Math.ceil(b.life) });
  if (b.kind === 'heater') return b.off ? t('rts.m.heaterShut') : burns(b) ? t('rts.m.heaterBurns', { n: HEATER_BURNS * 60 }) : t('rts.m.heaterCold');
  return coldWork(m, b) < 1 && (BUILDINGS[b.kind].trains.length > 0 || b.research !== null) ? t('rts.m.coldWork') : null;
}

/** Behind a unit's second line: it is cold. */
export const coldNote = (m: Match, u: Unit): string => (warmShare(m, u) <= 0 ? `  ·  ${t('rts.m.cold')}` : '');
