import { BASE_KINDS, BUILDINGS, DEFENCE_KINDS, UNITS, type BuildingKind, type UnitKind } from '../../data/rts/match-kinds';
import { isBuilding, isPatch, isUnit, type Building, type Match, type Thing } from '../../game/rts/match';
import { inside } from '../../game/rts/match-defence';
import { t } from '../../i18n/i18n';
import type { UiKey } from '../../i18n/ui-en';
import { COLORS, text } from '../../render/text';
import { drawBar, drawButton, drawPanel, type Button } from '../../ui/widgets';
import { planOf, type Mode } from './match-place';

// The match's bottom panel (docs 127, 132): what is selected, and big buttons for what it can do; more than five
// buttons go in two rows. panelButtons() is the layout the scene hit-tests; drawMatchPanel() paints it.

const TOP = 618;
const BW = 150;
const BX = 446;
const GAP = 10;
const PER_ROW = 5;

type Spec = { id: string; label: string; enabled?: boolean; primary?: boolean; hint?: string };

export const nameKey = (kind: UnitKind | BuildingKind | 'patch'): UiKey => `rts.u.${kind}`;

function row(specs: readonly Spec[]): Button[] {
  const two = specs.length > PER_ROW;
  const h = two ? 42 : 50;
  return specs.map((s, i) => {
    const [col, line] = [i % PER_ROW, Math.floor(i / PER_ROW)];
    return { ...s, x: BX + col * (BW + GAP), y: two ? TOP + 6 + line * (h + 4) : TOP + 40, w: BW, h };
  });
}

const selectedThings = (m: Match, ids: readonly number[]): Thing[] =>
  ids.map((id) => m.byId.get(id)).filter((x): x is Thing => x !== undefined);

function menuButtons(m: Match, kinds: readonly BuildingKind[]): Spec[] {
  const out: Spec[] = kinds.map((k) => ({
    id: `b:${k}`, label: t(nameKey(k)), hint: String(BUILDINGS[k].cost), enabled: m.minerals[0] >= BUILDINGS[k].cost,
  }));
  return [...out, { id: 'back', label: t('rts.m.back') }];
}

function buildingButtons(m: Match, b: Building): Button[] {
  if (BUILDINGS[b.kind].holds) return row([{ id: 'leave', label: t('rts.m.leave'), enabled: inside(m, b).length > 0 }]);
  const trains: Spec[] = BUILDINGS[b.kind].trains.map((k) => ({
    id: `t:${k}`, label: t(nameKey(k)), hint: String(UNITS[k].cost), enabled: m.minerals[0] >= UNITS[k].cost,
  }));
  return trains.length > 0 ? row([...trains, { id: 'cancel', label: t('rts.m.cancel'), enabled: b.queue.length > 0 }]) : [];
}

/** The buttons for this selection and mode. */
export function panelButtons(m: Match, ids: readonly number[], mode: Mode): Button[] {
  const things = selectedThings(m, ids);
  const units = things.filter(isUnit).filter((u) => u.side === 0);
  if (mode.type === 'place' || mode.type === 'line') return row([{ id: 'cancel', label: t('rts.m.cancel') }]);
  if (units.length > 0) {
    const engineers = units.some((u) => u.kind === 'engineer');
    if (mode.type === 'menu' && engineers) return row(menuButtons(m, mode.menu === 'build' ? BASE_KINDS : DEFENCE_KINDS));
    const base: Spec[] = [
      { id: 'attack', label: t('rts.m.attack'), primary: mode.type === 'attack' },
      { id: 'stop', label: t('rts.m.stop') },
    ];
    return row(engineers ? [...base, { id: 'build', label: t('rts.m.build') }, { id: 'defend', label: t('rts.m.defend') }] : base);
  }
  const b = things.find(isBuilding);
  return b && b.side === 0 && b.done ? buildingButtons(m, b) : [];
}

/** A building's second line: its site, what it trains, who is inside, or that it has no power. */
function buildingState(m: Match, b: Building): string | null {
  if (!b.done) return t('rts.m.site', { pct: Math.floor(b.progress * 100) });
  const s = BUILDINGS[b.kind];
  if (s.holds) return t('rts.m.inside', { n: inside(m, b).length, max: s.holds });
  if (s.powered && m.share[0] < 1) return t('rts.m.offline');
  const k = b.queue[0];
  if (!k) return null;
  if (b.waiting && !b.training) return t('rts.m.waitSupply');
  const pct = Math.floor((1 - b.trainLeft / UNITS[k].time) * 100);
  return t('rts.m.training', { name: t(nameKey(k)), pct }) + (b.queue.length > 1 ? `  +${b.queue.length - 1}` : '');
}

/** What the selection is, in a line or two: counts by kind, or one thing's state. */
function summary(m: Match, things: Thing[]): string[] {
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
  const state = buildingState(m, one);
  return state ? [head, state] : [head];
}

function progressOf(things: Thing[]): number | null {
  const one = things[0];
  if (things.length !== 1 || !isBuilding(one) || one.side !== 0) return null;
  if (!one.done) return one.progress;
  const k = one.queue[0];
  return k && one.training ? 1 - one.trainLeft / UNITS[k].time : null;
}

function hintOf(m: Match, mode: Mode): string | null {
  switch (mode.type) {
    case 'place':
      return t('rts.m.placeHint');
    case 'attack':
      return t('rts.m.attackHint');
    case 'line': {
      const plan = planOf(m, mode);
      if (!mode.from) return t('rts.m.lineStart');
      if (!mode.to || !plan) return t('rts.m.lineEnd');
      return t('rts.m.linePlan', { n: plan.count, name: t(nameKey(mode.kind)), cost: plan.cost });
    }
    case 'normal':
    case 'menu':
      return null;
    default:
      throw new Error(`unhandled: ${mode satisfies never}`);
  }
}

export function drawMatchPanel(ctx: CanvasRenderingContext2D, m: Match, ids: readonly number[], mode: Mode, time: number): void {
  const things = selectedThings(m, ids);
  const hint = hintOf(m, mode);
  if (things.length === 0 && !hint) return;
  drawPanel(ctx, { x: 8, y: TOP, w: 1264, h: 720 - TOP - 8 }, { fill: COLORS.panel, edge: COLORS.panelEdge });
  const lines = hint ? [hint] : summary(m, things);
  lines.forEach((l, i) => {
    text(ctx, l, 24, TOP + 30 + i * 26, { size: i === 0 ? 18 : 15, color: i === 0 ? COLORS.gold : COLORS.ink, maxWidth: 410 });
  });
  const p = progressOf(things);
  if (p !== null) drawBar(ctx, { x: 24, y: TOP + 72, w: 400, h: 8 }, p, COLORS.gold);
  for (const b of panelButtons(m, ids, mode)) drawButton(ctx, b, false, time);
}

export const PANEL_TOP = TOP;
