import { type BuildingKind, type UnitKind } from '../../data/rts/match-kinds';
import { RESEARCH_KINDS, RESEARCH, type Need, type ResearchKind } from '../../data/rts/research';
import type { Building, Match } from '../../game/rts/match';
import { canPay, priceOf, researchPrice, type Price } from '../../game/rts/match-cost';
import { banned, missing, researchDone, researchRefusal } from '../../game/rts/match-tech';
import { t } from '../../i18n/i18n';
import type { UiKey } from '../../i18n/ui-en';

// The tech tree in the match panel (doc 138): prices in minerals and fuel, locked buttons that say what they need,
// research buttons and the research line.

/** A panel button before layout; `why` is said when a disabled one is pressed. */
export type Spec = { id: string; label: string; enabled?: boolean; primary?: boolean; hint?: string; why?: string; fresh?: boolean };

export const nameKey = (kind: UnitKind | BuildingKind | 'patch' | 'vent'): UiKey => `rts.u.${kind}`;
export const researchKey = (kind: ResearchKind): UiKey => `rts.r.${kind}`;

export const priceHint = (p: Price): string => (p.fuel > 0 ? `${p.cost} · ${p.fuel}` : String(p.cost));

export function needName(need: Need): string {
  return 'building' in need ? t(nameKey(need.building)) : `${t(researchKey(need.research))} ${need.level}`;
}

/** The kinds the player may make here: a campaign mission leaves out what it has not opened yet (doc 176). */
export const open = <K extends UnitKind | BuildingKind>(m: Match, kinds: readonly K[]): K[] => kinds.filter((k) => !banned(m, 0, k));

/** A build or train button: greyed with what it needs while locked, greyed with its price while unaffordable; tagged NEW
 *  when the mission brings it in (doc 176). */
export function makeSpec(m: Match, id: string, kind: UnitKind | BuildingKind): Spec {
  const need = missing(m, 0, kind);
  const label = t(nameKey(kind));
  const fresh = m.fresh.has(kind);
  if (need) {
    const name = needName(need);
    return { id, label, enabled: false, hint: t('rts.m.needs', { name }), why: t('rts.m.needsMsg', { name }), fresh };
  }
  const price = priceOf(kind);
  const why = m.minerals[0] < price.cost ? t('rts.m.noMinerals') : t('rts.m.noFuel');
  return { id, label, hint: priceHint(price), enabled: canPay(m, 0, price), why, fresh };
}

/** The researches of a building with their next level; finished ones are left out. */
export function researchSpecs(m: Match, b: Building): Spec[] {
  const out: Spec[] = [];
  for (const kind of RESEARCH_KINDS) {
    const r = RESEARCH[kind];
    const level = m.levels[0][kind];
    const price = researchPrice(kind, level);
    if (r.at !== b.kind || r.side !== 0 || !price || banned(m, 0, kind)) continue;
    const label = `${t(researchKey(kind))} ${level + 1}`;
    const no = researchRefusal(m, b, kind);
    const step = r.levels[level];
    const why = no === 'locked' && step?.needs ? t('rts.m.needsMsg', { name: needName(step.needs) })
      : no === 'fuel' ? t('rts.m.noFuel') : no === 'cost' ? t('rts.m.noMinerals') : t('rts.m.queueFull');
    const hint = no === 'locked' && step?.needs ? t('rts.m.needs', { name: needName(step.needs) }) : priceHint(price);
    out.push({ id: `r:${kind}`, label, hint, enabled: no === null, why, fresh: m.fresh.has(kind) });
  }
  return out;
}

/** The research line of a building, while it researches. */
export function researchLine(m: Match, b: Building): string | null {
  if (b.research === null) return null;
  const level = m.levels[b.side][b.research] + 1;
  const pct = Math.floor(researchDone(m, b) * 100);
  return t('rts.m.researching', { name: t(researchKey(b.research)), level, pct });
}
