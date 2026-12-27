import { BUILDINGS, BUILDS, UNITS, type BuildingKind, type UnitKind } from '../../data/rts/match-kinds';
import { isBuilding, isPatch, isUnit, type Match, type Thing } from '../../game/rts/match';
import { t } from '../../i18n/i18n';
import type { UiKey } from '../../i18n/ui-en';
import { COLORS, text } from '../../render/text';
import { drawBar, drawButton, drawPanel, type Button } from '../../ui/widgets';

// The match's bottom panel (doc 127): what is selected, and big buttons for what it can do. panelButtons() is the
// layout the scene hit-tests; drawPanel() paints it.

export type Mode =
  | { type: 'normal' }
  | { type: 'attack' }
  | { type: 'menu' }
  | { type: 'place'; kind: BuildingKind; worker: number; at: { cx: number; cy: number } | null };

const TOP = 618;
const BW = 150;
const BH = 50;
const BX = 446;
const GAP = 10;

export const nameKey = (kind: UnitKind | BuildingKind | 'patch'): UiKey => `rts.u.${kind}`;

function row(specs: readonly { id: string; label: string; enabled?: boolean; primary?: boolean }[]): Button[] {
  return specs.map((s, i) => ({ ...s, x: BX + i * (BW + GAP), y: TOP + 40, w: BW, h: BH }));
}

const selectedThings = (m: Match, ids: readonly number[]): Thing[] =>
  ids.map((id) => m.byId.get(id)).filter((x): x is Thing => x !== undefined);

/** The buttons for this selection and mode. */
export function panelButtons(m: Match, ids: readonly number[], mode: Mode): Button[] {
  const things = selectedThings(m, ids);
  const units = things.filter(isUnit).filter((u) => u.side === 0);
  if (mode.type === 'place') return row([{ id: 'cancel', label: t('rts.m.cancel') }]);
  if (units.length > 0) {
    const engineers = units.some((u) => u.kind === 'engineer');
    if (mode.type === 'menu' && engineers) {
      const kinds = BUILDS[0].map((k) => ({
        id: `b:${k}`, label: t('rts.m.price', { name: t(nameKey(k)), cost: BUILDINGS[k].cost }),
        enabled: m.minerals[0] >= BUILDINGS[k].cost,
      }));
      return row([...kinds, { id: 'back', label: t('rts.m.back') }]);
    }
    const base = [
      { id: 'attack', label: t('rts.m.attack'), primary: mode.type === 'attack' },
      { id: 'stop', label: t('rts.m.stop') },
    ];
    return row(engineers ? [...base, { id: 'build', label: t('rts.m.build') }] : base);
  }
  const b = things.find(isBuilding);
  if (!b || b.side !== 0 || !b.done) return [];
  const trains = BUILDINGS[b.kind].trains.map((k) => ({
    id: `t:${k}`, label: t('rts.m.price', { name: t(nameKey(k)), cost: UNITS[k].cost }), enabled: m.minerals[0] >= UNITS[k].cost,
  }));
  return trains.length > 0 ? row([...trains, { id: 'cancel', label: t('rts.m.cancel'), enabled: b.queue.length > 0 }]) : [];
}

/** What the selection is, in a line or two: counts by kind, or one thing's state. */
function summary(things: Thing[]): string[] {
  const units = things.filter(isUnit);
  if (units.length > 1) {
    const counts = new Map<UnitKind, number>();
    for (const u of units) counts.set(u.kind, (counts.get(u.kind) ?? 0) + 1);
    return [[...counts].map(([k, n]) => t('rts.m.count', { n, name: t(nameKey(k)) })).join('  ')];
  }
  const one = things[0];
  if (!one) return [];
  if (isPatch(one)) return [t('rts.u.patch'), t('rts.m.left', { n: one.amount })];
  if (isUnit(one)) return [t(nameKey(one.kind)), `${Math.ceil(one.hp)} / ${UNITS[one.kind].hp}`];
  const head = `${t(nameKey(one.kind))}  ${Math.ceil(one.hp)} / ${BUILDINGS[one.kind].hp}`;
  if (one.side !== 0) return [head]; // what the enemy trains stays hidden
  if (!one.done) return [head, t('rts.m.site', { pct: Math.floor(one.progress * 100) })];
  const k = one.queue[0];
  if (!k) return [head];
  if (one.waiting && !one.training) return [head, t('rts.m.waitPower')];
  const pct = Math.floor((1 - one.trainLeft / UNITS[k].time) * 100);
  return [head, t('rts.m.training', { name: t(nameKey(k)), pct }) + (one.queue.length > 1 ? `  +${one.queue.length - 1}` : '')];
}

function progressOf(things: Thing[]): number | null {
  const one = things[0];
  if (things.length !== 1 || !isBuilding(one) || one.side !== 0) return null;
  if (!one.done) return one.progress;
  const k = one.queue[0];
  return k && one.training ? 1 - one.trainLeft / UNITS[k].time : null;
}

export function drawMatchPanel(ctx: CanvasRenderingContext2D, m: Match, ids: readonly number[], mode: Mode, time: number): void {
  const things = selectedThings(m, ids);
  const hint = mode.type === 'place' ? t('rts.m.placeHint') : mode.type === 'attack' ? t('rts.m.attackHint') : null;
  if (things.length === 0 && !hint) return;
  drawPanel(ctx, { x: 8, y: TOP, w: 1264, h: 720 - TOP - 8 }, { fill: COLORS.panel, edge: COLORS.panelEdge });
  const lines = hint ? [hint] : summary(things);
  lines.forEach((l, i) => {
    text(ctx, l, 24, TOP + 30 + i * 26, { size: i === 0 ? 18 : 15, color: i === 0 ? COLORS.gold : COLORS.ink, maxWidth: 410 });
  });
  const p = progressOf(things);
  if (p !== null) drawBar(ctx, { x: 24, y: TOP + 72, w: 400, h: 8 }, p, COLORS.gold);
  for (const b of panelButtons(m, ids, mode)) drawButton(ctx, b, false, time);
}

export const PANEL_TOP = TOP;
