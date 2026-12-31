import { refillShare } from '../../game/rts/doctrine';
import { UNITS } from '../../data/rts/match-kinds';
import type { Match, Unit } from '../../game/rts/match';
import { flareWait } from '../../game/rts/recon';
import { canSmoke, smokeWait } from '../../game/rts/smoke';
import { aboardOf, carries } from '../../game/rts/carrier';
import { chargeWait } from '../../game/rts/charges';
import { burner } from '../../game/rts/burn-order';
import { trenchNear } from '../../game/rts/trench-duty';
import { hasGreen } from '../../game/rts/thickets';
import type { Mode } from './match-place';
import { refillPrice } from '../../game/rts/squad-orders';
import { figureHp, figures, isSquad, rank, squadSize } from '../../game/rts/squads';
import { t } from '../../i18n/i18n';
import { payParts } from '../../game/rts/panel-tiles';
import type { Spec } from './match-panel-tech';

// A squad in the match's panel (doc 152): its figures, rank and health, and the Reinforce and Retreat buttons. Both
// buttons work on every selected unit they fit; Reinforce shows the price of one figure. A buggy's Flare (doc 169), the
// pioneers' Bridge (doc 185), the infantry carrier's Unload (doc 189), the minelayer's Mines (doc 195), the commando
// team's Charge (doc 196), Burn for whoever sets the jungle's green alight (doc 223).

/** One unit's second line: health, and for a squad its figures, rank and whether it is being reinforced. */
export function unitLine(u: Unit): string {
  const hp = `${Math.ceil(u.hp)} / ${UNITS[u.kind].hp}`;
  if (!isSquad(u.kind)) return hp;
  const parts = [t('rts.m.figures', { n: figures(u), max: squadSize(u.kind) }), hp];
  const r = rank(u);
  if (r > 0) parts.push(t('rts.m.rank', { n: r }));
  if (u.reinforce !== 'off') parts.push(t('rts.m.reinforcing'));
  if (u.hidden) parts.push(t('rts.m.hidden'));
  return parts.join('  ·  ');
}

/** Flare when the selection has a buggy (doc 169): pressing it waits for a tap; its wait in seconds while none is
 * ready. */
export function flareSpecs(m: Match, units: readonly Unit[], mode: Mode): Spec[] {
  const wait = flareWait(m, 0, units.map((u) => u.id));
  if (wait === null) return [];
  const hint = wait > 0 ? t('rts.m.flareWait', { n: Math.ceil(wait) }) : undefined;
  return [{ id: 'flare', label: t('rts.m.flare'), hint, enabled: wait === 0, why: t('rts.m.flareNone'), primary: mode.type === 'flare' }];
}

/** Smoke when it is researched and the selection has a gun that fires it (doc 260); its wait in seconds. */
export function smokeSpecs(m: Match, units: readonly Unit[], mode: Mode): Spec[] {
  const ids = units.map((u) => u.id);
  const wait = canSmoke(m, 0, ids) ? smokeWait(m, 0, ids) : null;
  if (wait === null) return [];
  const hint = wait > 0 ? t('rts.m.flareWait', { n: Math.ceil(wait) }) : undefined;
  return [{ id: 'smoke', label: t('rts.m.smoke'), hint, enabled: wait === 0, why: t('rts.m.smokeNone'), primary: mode.type === 'smoke' }];
}

/** Bridge when the selection has pioneers and the map has bridges (doc 185): pressing it waits for a tap on one. */
export function bridgeSpecs(m: Match, units: readonly Unit[], mode: Mode): Spec[] {
  if (m.ground.bridges.length === 0 || !units.some((u) => u.kind === 'engineer')) return [];
  return [{ id: 'bridge', label: t('rts.m.bridge'), primary: mode.type === 'bridge' }];
}

/** Mines when the selection has a minelayer (doc 195): pressing it waits for a tap on the ground. */
export function minesSpecs(units: readonly Unit[], mode: Mode): Spec[] {
  if (!units.some((u) => UNITS[u.kind].lays)) return [];
  return [{ id: 'mines', label: t('rts.m.mines'), primary: mode.type === 'mines' }];
}

/** Charge when the selection has a commando team (doc 196): pressing it waits for a tap on an enemy building; its wait
 * in seconds while no charge is ready. */
export function chargeSpecs(units: readonly Unit[], mode: Mode): Spec[] {
  const wait = chargeWait(units);
  if (wait === null) return [];
  const hint = wait > 0 ? t('rts.m.flareWait', { n: Math.ceil(wait) }) : undefined;
  return [{ id: 'charge', label: t('rts.m.charge'), hint, enabled: wait === 0, why: t('rts.m.chargeNone'), primary: mode.type === 'charge' }];
}

/** Burn when the map grows green and the selection has a unit that sets it alight (doc 223): pressing it waits for a
 * tap on the green. */
export function burnSpecs(m: Match, units: readonly Unit[], mode: Mode): Spec[] {
  if (!hasGreen(m.ground) || !units.some((u) => burner(m, 0, u))) return [];
  return [{ id: 'burn', label: t('rts.m.burn'), primary: mode.type === 'burn' }];
}

/** Into a trench near them, for infantry in the open; out of it, for whoever holds one (doc 252). */
export function trenchSpecs(m: Match, units: readonly Unit[]): Spec[] {
  const out: Spec[] = [];
  if (trenchNear(m, units)) out.push({ id: 'man', label: t('rts.m.man') });
  if (units.some((u) => u.order.type === 'man')) out.push({ id: 'climb', label: t('rts.m.climb') });
  return out;
}

/** Unload when the selection has an infantry carrier (doc 189); open while one of them carries anyone. */
export function carrierSpecs(m: Match, units: readonly Unit[]): Spec[] {
  const carriers = units.filter((u) => carries(u) > 0);
  if (carriers.length === 0) return [];
  return [{ id: 'leave', label: t('rts.m.leave'), enabled: carriers.some((c) => aboardOf(m, c) > 0), why: t('rts.m.empty') }];
}

/** A carrier's figures aboard, for its second line. */
export const carryLine = (m: Match, u: Unit): string =>
  carries(u) > 0 ? `  ·  ${t('rts.m.inside', { n: aboardOf(m, u), max: carries(u) })}` : '';

/** Reinforce (for squads) and Retreat (for fighters) when the selection has any. */
export function squadSpecs(m: Match, units: readonly Unit[]): Spec[] {
  const out: Spec[] = [];
  const squads = units.filter((u) => isSquad(u.kind));
  const first = squads[0];
  if (first) {
    const price = payParts(m, refillPrice(first.kind, figureHp(first.kind), refillShare(m, 0)));
    const open = squads.some((u) => u.hp < UNITS[u.kind].hp && u.reinforce === 'off');
    out.push({ id: 'reinforce', label: t('rts.m.reinforce'), price, enabled: open, why: t('rts.m.full') });
  }
  if (units.some((u) => !UNITS[u.kind].worker)) out.push({ id: 'retreat', label: t('rts.m.retreat') });
  return out;
}
