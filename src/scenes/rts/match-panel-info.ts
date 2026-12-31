import { BUILDINGS, UNITS, type UnitKind } from '../../data/rts/match-kinds';
import { isBuilding, isUnit, type Match, type Thing } from '../../game/rts/match';
import { adviceFor, beatenBy, strongAgainst, weakAgainst, type Met } from '../../game/rts/matchups';
import { t } from '../../i18n/i18n';
import { nameKey } from './match-panel-tech';

// What beats what, in the match's panel (doc 231): under an enemy what beats it, under own fighters what they are good
// and weak against, under a barracks or depot what to train against the enemy met so far.

const names = (kinds: readonly UnitKind[]): string => kinds.map((k) => t(nameKey(k))).join(', ');

function ownLines(m: Match, kind: UnitKind): string[] {
  const [strong, weak] = [strongAgainst(m, kind), weakAgainst(m, kind)];
  return [
    ...(strong.length > 0 ? [t('rts.m.strong', { list: names(strong) })] : []),
    ...(weak.length > 0 ? [t('rts.m.weak', { list: names(weak) })] : []),
  ];
}

/** Up to two small lines for the selection: nothing when it mixes kinds or the table has no entry. */
export function infoLines(m: Match, things: readonly Thing[], met: Met): string[] {
  const one = things[0];
  if (isUnit(one)) {
    if (!things.every((x) => isUnit(x) && x.kind === one.kind) || UNITS[one.kind].worker) return [];
    if (one.side === 0 && !one.held) return ownLines(m, one.kind);
    const best = beatenBy(m, one.kind);
    return best.length > 0 ? [t('rts.m.beaten', { list: names(best) })] : [];
  }
  if (!isBuilding(one) || one.side !== 0 || one.held || !one.done) return [];
  const a = adviceFor(m, BUILDINGS[one.kind].trains, met);
  return a ? [t('rts.m.advice', { foe: t(nameKey(a.foe)), list: names(a.best) })] : [];
}
