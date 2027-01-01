import { BASE_KINDS, BUILDINGS, builds, DEFENCE_KINDS, UNITS, type BuildingKind, type UnitKind } from '../../data/rts/match-kinds';
import { hotkeyLabel } from '../../game/rts/control-groups';
import { isBuilding, isPatch, isUnit, isVent, isWreck, type Building, type Match, type Thing } from '../../game/rts/match';
import { MEND_COST } from '../../game/rts/bridges';
import { FIELD_COST } from '../../game/rts/mines';
import { aboard } from '../../game/rts/match-defence';
import { extractorOn } from '../../game/rts/match-sites';
import { researchDone } from '../../game/rts/match-tech';
import type { Met } from '../../game/rts/matchups';
import { tileRow } from '../../game/rts/panel-tiles';
import { rallies, ralliesOf } from '../../game/rts/rally';
import { attended, builderFor } from '../../game/rts/site-help';
import { t } from '../../i18n/i18n';
import type { PanelArt } from '../../render/rts/match-art';
import { drawPrice } from '../../render/rts/price-look';
import { drawSideButton, drawTile, isSideSign } from '../../render/rts/tile-look';
import { COLORS, text } from '../../render/text';
import { drawBar, drawButton, drawPanel, type Button } from '../../ui/widgets';
import { infoLines } from './match-panel-info';
import { makeSpec, nameKey, open, researchLine, researchSpecs, type Spec } from './match-panel-tech';
import {
  bridgeSpecs, burnSpecs, carrierSpecs, carryLine, chargeSpecs, flareSpecs, minesSpecs, smokeSpecs, squadSpecs, trenchSpecs, unitLine,
} from './match-panel-squad';
import { coldNote, sureSpecs, winterLine, winterSpecs } from './match-panel-winter';
import { planOf, type Mode } from './match-place';

export { nameKey } from './match-panel-tech';

// The match's bottom panel (docs 127, 132, 138, 145, 152, 246): what is selected, with its portrait, and what it can do:
// picture tiles for what is trained or built, word buttons for orders and research; more than five of those go in two
// rows. Each has its hotkey by place (doc 143). panelButtons() is the layout the scene hit-tests;
// drawMatchPanel() paints it.

const TOP = 618;
const BW = 150;
const BX = 446;
const GAP = 10;
const PER_ROW = 5;

/** A laid-out panel button; `why` is said when a disabled one is pressed. */
export type PanelButton = Button & Spec;

function row(specs: readonly Spec[]): PanelButton[] {
  const two = specs.length > PER_ROW;
  const h = two ? 42 : 50;
  return specs.map((s, i) => {
    const [col, line] = [i % PER_ROW, Math.floor(i / PER_ROW)];
    return { ...s, x: BX + col * (BW + GAP), y: two ? TOP + 6 + line * (h + 4) : TOP + 40, w: BW, h };
  });
}

/** Picture tiles in one row, narrow buttons (CANCEL, BACK, the rally point's flag) at its end (docs 246, 258). */
function tiles(specs: readonly Spec[], ...side: Spec[]): PanelButton[] {
  const rects = tileRow(specs.length, side.length);
  return [...specs, ...side].flatMap((s, i) => {
    const r = rects[i];
    return r ? [{ ...s, ...r }] : [];
  });
}

const selectedThings = (m: Match, ids: readonly number[]): Thing[] =>
  ids.map((id) => m.byId.get(id)).filter((x): x is Thing => x !== undefined);

const menuButtons = (m: Match, kinds: readonly BuildingKind[]): PanelButton[] =>
  tiles(open(m, kinds).map((k) => makeSpec(m, `b:${k}`, k)), { id: 'back', label: t('rts.m.back') });

function buildingButtons(m: Match, b: Building): PanelButton[] {
  const winter = winterSpecs(m, b); // doc 267
  if (BUILDINGS[b.kind].holds) return row([{ id: 'leave', label: t('rts.m.leave'), enabled: aboard(m, b) > 0 }, ...winter]);
  const trains = open(m, BUILDINGS[b.kind].trains).map((k) => makeSpec(m, `t:${k}`, k, b));
  if (trains.length > 0) return tiles(trains, { id: 'rally', label: t('rts.m.rally') }, { id: 'cancel', label: t('rts.m.cancel'), enabled: b.queue.length > 0 }, ...winter);
  const research = researchSpecs(m, b);
  if (b.research !== null) return row([...research, { id: 'stopResearch', label: t('rts.m.cancel') }]);
  return row([...research, ...winter]);
}

/** An unfinished site: go on with it when nobody works on it (doc 251), or give it up (doc 231). */
function siteSpecs(m: Match, b: Building): Spec[] {
  const scrap = { id: 'scrap', label: t('rts.m.scrap') };
  if (attended(m, b)) return [scrap];
  return [{ id: 'resume', label: t('rts.m.goOn'), primary: true, enabled: builderFor(m, 0, b) !== null, why: t('rts.m.goOnNone') }, scrap];
}

/** Setting a rally point (doc 258): for this building or all of its kind, or none any more. */
function rallySpecs(m: Match, b: Building, all: boolean): Spec[] {
  const same = ralliesOf(m, b, true);
  const out: Spec[] = [{ id: 'cancel', label: t('rts.m.back') }];
  if (same.length > 1) out.push({ id: 'rallyAll', label: t('rts.m.rallyAll', { n: same.length }), primary: all });
  if (ralliesOf(m, b, all).some((x) => x.rally)) out.push({ id: 'unrally', label: t('rts.m.unrally') });
  return out;
}

/** The buttons for this selection and mode. */
export function panelButtons(m: Match, ids: readonly number[], mode: Mode): PanelButton[] {
  const things = selectedThings(m, ids);
  const units = things.filter(isUnit).filter((u) => u.side === 0 && !u.held);
  if (mode.type === 'place' || mode.type === 'line') return row([{ id: 'cancel', label: t('rts.m.cancel') }]);
  if (units.length > 0) {
    const engineers = units.some((u) => builds(u.kind));
    if (mode.type === 'menu' && engineers) return menuButtons(m, mode.menu === 'build' ? BASE_KINDS : DEFENCE_KINDS);
    const base: Spec[] = [
      { id: 'attack', label: t('rts.m.attack'), primary: mode.type === 'attack' },
      { id: 'stop', label: t('rts.m.stop') },
      ...squadSpecs(m, units),
      ...trenchSpecs(m, units),
      ...flareSpecs(m, units, mode),
      ...bridgeSpecs(m, units, mode),
      ...carrierSpecs(m, units),
      ...minesSpecs(units, mode),
      ...chargeSpecs(units, mode),
      ...burnSpecs(m, units, mode),
      ...smokeSpecs(m, units, mode),
    ];
    return row(engineers ? [...base, { id: 'build', label: t('rts.m.build') }, { id: 'defend', label: t('rts.m.defend') }] : base);
  }
  const b = things.find(isBuilding);
  if (!b || b.side !== 0 || b.held) return [];
  if (mode.type === 'rally' && rallies(b)) return row(rallySpecs(m, b, mode.all));
  if (mode.type === 'burnDown') return row(sureSpecs(b));
  return b.done ? buildingButtons(m, b) : row(siteSpecs(m, b));
}

/** A building's second line: its site, what it trains, who is inside, or that it has no power. */
function buildingState(m: Match, b: Building): string | null {
  if (!b.done) return t(attended(m, b) ? 'rts.m.site' : 'rts.m.siteIdle', { pct: Math.floor(b.progress * 100) });
  const s = BUILDINGS[b.kind];
  if (s.holds) return t('rts.m.inside', { n: aboard(m, b), max: s.holds });
  if (s.powered && m.share[0] < 1) return t('rts.m.offline');
  const research = researchLine(m, b);
  if (research) return research;
  const k = b.queue[0];
  if (!k) return winterLine(m, b);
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
  if (isVent(one)) {
    const free = extractorOn(m, one) === null;
    return [t('rts.u.vent'), free ? t('rts.m.ventFree') : t('rts.m.fuelLeft', { n: one.amount })];
  }
  if (isUnit(one)) return [t(nameKey(one.kind)), one.held && one.side === 0 ? t('rts.m.cutOff') : unitLine(one) + carryLine(m, one) + coldNote(m, one)];
  if (isWreck(one)) return [t(one.battle ? 'rts.u.wreck' : 'rts.u.heap'), t('rts.m.scrapLeft', { n: one.amount })];
  const head = `${t(nameKey(one.kind))}  ${Math.ceil(one.hp)} / ${BUILDINGS[one.kind].hp}`;
  if (one.held) return [head, t('rts.m.cutOff')];
  if (one.kind === 'cocoon') return [head, t('rts.m.asleep')];
  if (one.side !== 0) return [head]; // what the enemy trains stays hidden
  const state = buildingState(m, one);
  return state ? [head, state] : [head];
}

function progressOf(m: Match, things: Thing[]): number | null {
  const one = things[0];
  if (things.length !== 1 || !isBuilding(one) || one.side !== 0) return null;
  if (!one.done) return one.progress;
  if (one.research !== null) return researchDone(m, one);
  const k = one.queue[0];
  return k && one.training ? 1 - one.trainLeft / UNITS[k].time : null;
}

function hintOf(m: Match, mode: Mode): string | null {
  switch (mode.type) {
    case 'place':
      return t('rts.m.placeHint');
    case 'attack':
      return t('rts.m.attackHint');
    case 'flare':
      return t('rts.m.flareHint');
    case 'bridge':
      return t('rts.m.bridgeHint', { cost: MEND_COST });
    case 'mines':
      return t('rts.m.minesHint', { cost: FIELD_COST });
    case 'charge':
      return t('rts.m.chargeHint');
    case 'burn':
      return t('rts.m.burnHint');
    case 'smoke':
      return t('rts.m.smokeHint');
    case 'rally':
      return t(mode.all ? 'rts.m.rallyHintAll' : 'rts.m.rallyHint');
    case 'line': {
      const plan = planOf(m, mode);
      if (!mode.from) return t('rts.m.lineStart');
      if (!mode.to || !plan) return t('rts.m.lineEnd');
      return t('rts.m.linePlan', { n: plan.count, name: t(nameKey(mode.kind)), cost: plan.cost });
    }
    case 'normal': case 'burnDown':
    case 'menu':
      return null;
    default:
      throw new Error(`unhandled: ${mode satisfies never}`);
  }
}

const PORTRAIT = 80;

function drawPanelButton(ctx: CanvasRenderingContext2D, b: PanelButton, i: number, time: number, art: PanelArt): void {
  const key = hotkeyLabel(i);
  if (b.tile) return drawTile(ctx, b, b.tile, key, art.world, art.picture, t('rts.m.new'));
  if (b.w < BW && isSideSign(b.id)) return drawSideButton(ctx, b, b.id, key);
  drawButton(ctx, b, false, time);
  if (b.price) drawPrice(ctx, b.price, b.x + b.w - 7, b.y + b.h - 5, 11, b.w - 20, 'right');
  if (key) text(ctx, key, b.x + 7, b.y + 13, { size: 10, color: COLORS.dim });
  if (b.fresh) text(ctx, t('rts.m.new'), b.x + b.w - 6, b.y + 13, { size: 10, align: 'right', color: COLORS.gold, display: true });
}

export function drawMatchPanel(ctx: CanvasRenderingContext2D, m: Match, ids: readonly number[], mode: Mode, time: number,
  met: Met, art: PanelArt): void {
  const things = selectedThings(m, ids);
  const hint = hintOf(m, mode);
  if (things.length === 0 && !hint) return;
  drawPanel(ctx, { x: 8, y: TOP, w: 1264, h: 720 - TOP - 8 }, { fill: COLORS.panel, edge: COLORS.panelEdge });
  const pic = !hint && art.portrait(18, TOP + 7, PORTRAIT);
  const x = pic ? 18 + PORTRAIT + 12 : 24;
  const lines = hint ? hint.split('\n') : summary(m, things);
  lines.forEach((l, i) => {
    text(ctx, l, x, TOP + 30 + i * 26, { size: i === 0 ? 18 : 15, color: i === 0 ? COLORS.gold : COLORS.ink, maxWidth: 434 - x });
  });
  const info = hint ? [] : infoLines(m, things, met); // what beats what (doc 231)
  info.forEach((l, i) => text(ctx, l, x, TOP + 90 - (info.length - 1 - i) * 16, { size: 12, color: COLORS.cyan, maxWidth: 434 - x }));
  const p = progressOf(m, things);
  if (p !== null) drawBar(ctx, { x, y: TOP + 66, w: 424 - x, h: 8 }, p, COLORS.gold);
  panelButtons(m, ids, mode).forEach((b, i) => drawPanelButton(ctx, b, i, time, art));
}

export const PANEL_TOP = TOP;
