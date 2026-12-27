import { UNITS } from '../../data/rts/match-kinds';
import type { Unit } from '../../game/rts/match';
import { refillPrice } from '../../game/rts/squad-orders';
import { figureHp, figures, isSquad, rank, squadSize } from '../../game/rts/squads';
import { t } from '../../i18n/i18n';
import { priceHint, type Spec } from './match-panel-tech';

// A squad in the match's panel (doc 152): its figures, rank and health, and the Reinforce and Retreat buttons. Both
// buttons work on every selected unit they fit; Reinforce shows the price of one figure.

/** One unit's second line: health, and for a squad its figures, rank and whether it is being reinforced. */
export function unitLine(u: Unit): string {
  const hp = `${Math.ceil(u.hp)} / ${UNITS[u.kind].hp}`;
  if (!isSquad(u.kind)) return hp;
  const parts = [t('rts.m.figures', { n: figures(u), max: squadSize(u.kind) }), hp];
  const r = rank(u);
  if (r > 0) parts.push(t('rts.m.rank', { n: r }));
  if (u.reinforce !== 'off') parts.push(t('rts.m.reinforcing'));
  return parts.join('  ·  ');
}

/** Reinforce (for squads) and Retreat (for fighters) when the selection has any. */
export function squadSpecs(units: readonly Unit[]): Spec[] {
  const out: Spec[] = [];
  const squads = units.filter((u) => isSquad(u.kind));
  const first = squads[0];
  if (first) {
    const hint = priceHint(refillPrice(first.kind, figureHp(first.kind)));
    const open = squads.some((u) => u.hp < UNITS[u.kind].hp && u.reinforce === 'off');
    out.push({ id: 'reinforce', label: t('rts.m.reinforce'), hint, enabled: open, why: t('rts.m.full') });
  }
  if (units.some((u) => !UNITS[u.kind].worker)) out.push({ id: 'retreat', label: t('rts.m.retreat') });
  return out;
}
