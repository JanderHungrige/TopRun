import { UNITS, type BuildingKind, type UnitKind } from '../../data/rts/match-kinds';
import { RESEARCH_KINDS, RESEARCH, type Need, type ResearchKind } from '../../data/rts/research';
import type { Building, Match } from '../../game/rts/match';
import { canPay, priceOf, researchPrice } from '../../game/rts/match-cost';
import { banned, missing, researchDone, researchRefusal } from '../../game/rts/match-tech';
import { payParts, priceParts, sideParts, type PricePart } from '../../game/rts/panel-tiles';
import { t } from '../../i18n/i18n';
import type { UiKey } from '../../i18n/ui-en';
import type { TileLook } from '../../render/rts/tile-look';

// The tech tree in the match panel (docs 138, 246): picture tiles with prices, locked ones that say what they need,
// research buttons and the research line.

/** A panel button before layout; `why` is said when a disabled one is pressed. With a `tile` it is a picture (doc 246), with
 *  a `price` a word button that shows it in the purses' colours. */
export interface Spec {
  id: string;
  label: string;
  enabled?: boolean;
  primary?: boolean;
  hint?: string;
  why?: string;
  fresh?: boolean;
  tile?: TileLook;
  price?: readonly PricePart[];
}

export const nameKey = (kind: UnitKind | BuildingKind | 'patch' | 'vent'): UiKey => `rts.u.${kind}`;
export const researchKey = (kind: ResearchKind): UiKey => `rts.r.${kind}`;

export function needName(need: Need): string {
  return 'building' in need ? t(nameKey(need.building)) : `${t(researchKey(need.research))} ${need.level}`;
}

/** The kinds the player may make here: a campaign mission leaves out what it has not opened yet (doc 176). */
export const open = <K extends UnitKind | BuildingKind>(m: Match, kinds: readonly K[]): K[] => kinds.filter((k) => !banned(m, 0, k));

function tileOf(m: Match, kind: UnitKind | BuildingKind, b?: Building): TileLook {
  const queued = b ? b.queue.filter((k) => k === kind).length : 0;
  const training = b?.training && b.queue[0] === kind ? 1 - b.trainLeft / UNITS[b.queue[0]].time : null;
  return { kind, price: priceParts(m, kind), extra: sideParts(m, kind), locked: null, queued, progress: training };
}

/** A build or train tile: dark with what it needs while locked, dimmed with its price while unaffordable; tagged NEW
 *  when the mission brings it in (doc 176). `b`: the building that trains it, for its queue. */
export function makeSpec(m: Match, id: string, kind: UnitKind | BuildingKind, b?: Building): Spec {
  const need = missing(m, 0, kind);
  const label = t(nameKey(kind));
  const fresh = m.fresh.has(kind);
  if (need) {
    const name = needName(need);
    const tile = { ...tileOf(m, kind, b), locked: t('rts.m.needs', { name }) };
    return { id, label, enabled: false, why: t('rts.m.needsMsg', { name }), fresh, tile };
  }
  const price = priceOf(kind);
  const why = m.minerals[0] < price.cost ? t('rts.m.noMinerals') : t('rts.m.noFuel');
  return { id, label, enabled: canPay(m, 0, price), why, fresh, tile: tileOf(m, kind, b) };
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
    const locked = no === 'locked' && step?.needs ? t('rts.m.needs', { name: needName(step.needs) }) : undefined;
    out.push({ id: `r:${kind}`, label, hint: locked, price: locked ? undefined : payParts(m, price), enabled: no === null, why, fresh: m.fresh.has(kind) });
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
