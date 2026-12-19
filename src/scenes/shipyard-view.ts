import { formatMoney } from '../core/math';
import { MAX_LASER_LEVEL, PLACEABLE, SHIP_MARK_FAMILIES, type ModuleId, type ShipMarkFamily } from '../data/ship-modules';
import { shipStats } from '../game/ship';
import { powerShort } from '../game/ship-build';
import { canBuyLaser, canBuyModule, canBuyShipMark, laserPrice, markValue, modulePrice, shipMarkPrice } from '../game/ship-shop';
import type { SaveData } from '../game/save';
import { t } from '../i18n/i18n';
import type { UiKey } from '../i18n/ui-en';
import { liveryLook } from '../render/livery-art';
import { drawModuleIcon } from '../render/ship';
import { drawLoadoutBackdrop } from '../render/loadout-backdrop';
import { COLORS, paragraph, text } from '../render/text';
import { drawButton, drawPanel, type Rect } from '../ui/widgets';
import { markName } from './hangar-items';
import { trayParts } from './shipyard-canvas';

// The shipyard's screen (doc 55): the shop list, the stats and the BUY button; the ship canvas, the parts tray and the
// power bar are shipyard-canvas.ts's.

export type YardRow = 'power' | ModuleId;

export const ROWS: readonly YardRow[] = ['power', ...PLACEABLE];

/** The row's module family when it has marks (doc 57). */
export const familyOf = (row: YardRow): ShipMarkFamily | null => SHIP_MARK_FAMILIES.find((f) => f === row) ?? null;

export interface YardView {
  save: SaveData;
  row: YardRow;
  rowIndex: number;
  mode: 'list' | 'grid';
  note: string;
  time: number;
}

const LIST = { x: 538, y: 96, w: 332, row: 55 };
const DETAIL: Rect = { x: 884, y: 96, w: 368, h: 550 };
export const BTN = Object.freeze({
  map: { x: 1150, y: 22, w: 110, h: 44 },
  base: { x: 1030, y: 22, w: 110, h: 44 },
  eye: { x: 966, y: 22, w: 54, h: 44 }, // picture mode (doc 76)
  buy: { x: DETAIL.x + 20, y: DETAIL.y + DETAIL.h - 66, w: DETAIL.w - 40, h: 48 },
  mark: { x: DETAIL.x + 20, y: DETAIL.y + DETAIL.h - 120, w: DETAIL.w - 40, h: 44 },
});

const MODULE_KEY: Readonly<Record<YardRow, { name: UiKey; desc: UiKey }>> = {
  power: { name: 'shipyard.power', desc: 'shipyard.powerDesc' },
  core: { name: 'module.core', desc: 'moduleDesc.core' },
  capsule: { name: 'module.capsule', desc: 'moduleDesc.capsule' },
  plate: { name: 'module.plate', desc: 'moduleDesc.plate' },
  engine: { name: 'module.engine', desc: 'moduleDesc.engine' },
  laser: { name: 'module.laser', desc: 'moduleDesc.laser' },
  rockets: { name: 'module.rockets', desc: 'moduleDesc.rockets' },
  torpedo: { name: 'module.torpedo', desc: 'moduleDesc.torpedo' },
  shield: { name: 'module.shield', desc: 'moduleDesc.shield' },
  pointdef: { name: 'module.pointdef', desc: 'moduleDesc.pointdef' },
  reactor: { name: 'module.reactor', desc: 'moduleDesc.reactor' },
};

export const rowRect = (i: number): Rect => ({ x: LIST.x, y: LIST.y + i * LIST.row, w: LIST.w, h: LIST.row - 6 });
function rowSub(v: YardView, row: YardRow): string {
  if (row === 'power' || row === 'core') return t('shipyard.powerSub', { level: v.save.ship.laserLevel, max: MAX_LASER_LEVEL });
  const placed = v.save.ship.modules.filter((m) => m.id === row).length;
  const f = familyOf(row);
  const counts = { stock: v.save.ship.stock[row], placed };
  return f ? t('shipyard.markSub', { mark: markName(v.save.ship.marks[f]), ...counts }) : t('shipyard.stockSub', counts);
}

const GAIN: Readonly<Record<ShipMarkFamily, UiKey>> = {
  plate: 'shipyard.gainPlate', engine: 'shipyard.gainEngine', shield: 'shipyard.gainShield', rockets: 'shipyard.gainRockets', torpedo: 'shipyard.gainTorpedo',
  reactor: 'shipyard.gainReactor',
};

/** The family's value now and at the next mark, and the UPGRADE button (doc 57). */
function drawMark(ctx: CanvasRenderingContext2D, v: YardView, f: ShipMarkFamily): void {
  const mark = v.save.ship.marks[f];
  const price = shipMarkPrice(v.save, f);
  const fmt = (n: number): string => String(Math.round(n * 100) / 100);
  const line = price === null ? t('shipyard.markTop', { mark: markName(mark) }) : t(GAIN[f], { now: fmt(markValue(f, mark)), next: fmt(markValue(f, mark + 1)) });
  text(ctx, line, DETAIL.x + 20, DETAIL.y + 182, { size: 14, color: COLORS.gold, maxWidth: DETAIL.w - 40 });
  const ok = canBuyShipMark(v.save, f).ok;
  const label = price === null ? t('hangar.maxed') : `${markName(mark + 1)} · ${t('hangar.upgrade', { price: formatMoney(price) })}`;
  drawButton(ctx, { id: 'mark', label, ...BTN.mark, enabled: ok, hint: 'U' }, false, v.time);
}

const priceOf = (v: YardView, row: YardRow): number | null =>
  (row === 'power' || row === 'core' ? laserPrice(v.save) : modulePrice(v.save, row));

/** The Reactor row glows while a part in the tray needs more power than the ship has left (doc 55). */
const reactorWanted = (save: SaveData): boolean => trayParts(save.ship).some((id) => powerShort(save.ship, id));

function drawList(ctx: CanvasRenderingContext2D, v: YardView, rows: readonly YardRow[]): void {
  const look = liveryLook('starship', v.save.livery.starship);
  const glow = reactorWanted(v.save) && 0.5 + Math.sin(v.time * 5) * 0.5;
  rows.forEach((row, i) => {
    const r = rowRect(i);
    const on = i === v.rowIndex;
    const edge = row === 'reactor' && glow !== false ? `rgba(242,201,76,${(0.35 + glow * 0.65).toFixed(2)})` : on ? COLORS.gold : COLORS.panelEdge;
    drawPanel(ctx, r, { fill: on ? 'rgba(30,52,80,0.95)' : 'rgba(10,18,30,0.9)', edge, radius: 8 });
    drawModuleIcon(ctx, row === 'power' ? 'laser' : row, r.x + 30, r.y + r.h / 2, 30, look, v.time);
    text(ctx, t(MODULE_KEY[row].name), r.x + 58, r.y + 20, { size: 15, display: true, color: on ? COLORS.gold : COLORS.ink, maxWidth: r.w - 150 });
    text(ctx, rowSub(v, row), r.x + 58, r.y + 38, { size: 11, color: COLORS.dim, maxWidth: r.w - 66 });
    const price = priceOf(v, row);
    text(ctx, price === null ? t('hangar.maxed') : formatMoney(price), r.x + r.w - 12, r.y + 21, { size: 14, align: 'right', color: price === null ? COLORS.dim : COLORS.green });
  });
}

function statLine(ctx: CanvasRenderingContext2D, label: UiKey, value: string, y: number): void {
  text(ctx, t(label), DETAIL.x + 20, y, { size: 12, color: COLORS.dim, letterSpacing: 1.5 });
  text(ctx, value, DETAIL.x + DETAIL.w - 20, y, { size: 15, align: 'right', display: true });
}

function drawDetail(ctx: CanvasRenderingContext2D, v: YardView): void {
  drawPanel(ctx, DETAIL);
  text(ctx, t(MODULE_KEY[v.row].name).toUpperCase(), DETAIL.x + 20, DETAIL.y + 36, { size: 22, display: true, italic: true, maxWidth: DETAIL.w - 40 });
  const st = shipStats(v.save.ship);
  paragraph(ctx, t(MODULE_KEY[v.row].desc, { barrels: st.barrels.length }), DETAIL.x + 20, DETAIL.y + 68, DETAIL.w - 40, { size: 14, color: COLORS.ink });
  const stats: readonly [UiKey, string][] = [
    ['shipyard.hull', String(st.hull)], ['shipyard.shield', String(st.shield)], ['shipyard.speed', `${st.speed} kn`],
    ['shipyard.powerLeft', String(st.power)], ['shipyard.mass', String(st.mass)], ['shipyard.lasers', String(st.barrels.length)],
    ['shipyard.wings', String(st.rocketWings)], ['shipyard.torpedoes', String(st.torpedoBays)], ['shipyard.pointDefence', String(st.pointDefence)],
  ];
  stats.forEach(([label, value], i) => statLine(ctx, label, value, DETAIL.y + 212 + i * 24));
  const f = familyOf(v.row);
  if (f) drawMark(ctx, v, f);
  const price = priceOf(v, v.row);
  const ok = v.row === 'power' || v.row === 'core' ? canBuyLaser(v.save).ok : canBuyModule(v.save, v.row).ok;
  const label = price === null ? t('hangar.maxed') : t('shipyard.buy', { price: formatMoney(price) });
  drawButton(ctx, { id: 'buy', label, ...BTN.buy, primary: true, enabled: ok, hint: 'ENTER' }, v.mode === 'list' && ok, v.time);
}

function drawStars(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#060a16';
  ctx.fillRect(0, 0, 1280, 720);
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = i % 9 === 0 ? 'rgba(255,255,255,0.8)' : 'rgba(190,205,255,0.35)';
    ctx.fillRect((i * 137.3) % 1280, (i * 71.9 + 13) % 720, 1.5, 1.5);
  }
}

/** The orbital shipyard's picture, under its wash unless in picture mode (doc 76). */
export function drawYardBackdrop(ctx: CanvasRenderingContext2D, wash = true): void {
  if (!drawLoadoutBackdrop(ctx, 'ship', wash)) drawStars(ctx);
}

export function drawShipyard(ctx: CanvasRenderingContext2D, v: YardView, rows: readonly YardRow[] = ROWS): void {
  drawYardBackdrop(ctx);
  text(ctx, t('shipyard.title'), 40, 58, { size: 34, display: true, italic: true, color: COLORS.gold });
  text(ctx, formatMoney(v.save.money), 950, 56, { size: 26, display: true, align: 'right', color: COLORS.green });
  drawButton(ctx, { id: 'base', label: t('hangar.base'), ...BTN.base, hint: 'B' }, false, v.time);
  drawButton(ctx, { id: 'map', label: t('shipyard.map'), ...BTN.map, hint: 'ESC' }, false, v.time);
  drawList(ctx, v, rows);
  drawDetail(ctx, v);
  const hint = t(v.mode === 'grid' ? 'shipyard.hintGrid' : 'shipyard.hintList');
  text(ctx, v.note || hint, 640, 700, { size: 14, align: 'center', color: v.note ? COLORS.gold : COLORS.faint });
}
