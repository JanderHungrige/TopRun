import { GRID, PLACEABLE, type ModuleId } from '../data/ship-modules';
import { powerShort, type Cell } from '../game/ship-build';
import { allModules, powerBalance, powerSupply, type Placed, type ShipKit } from '../game/ship';
import { t } from '../i18n/i18n';
import type { Look } from '../render/livery-art';
import { drawModuleIcon, drawShip } from '../render/ship';
import { COLORS, paragraph, text } from '../render/text';
import { drawPanel, type Rect } from '../ui/widgets';

// The shipyard's building side (doc 55): the ship canvas that zooms to fit the ship, the parts tray next to it and the
// power bar under it. Geometry here, the drag in shipyard-drag.ts.

export const CANVAS: Rect = { x: 28, y: 96, w: 400, h: 500 };
export const POWER_BAR: Rect = { x: 28, y: 606, w: 400, h: 40 };
export const TRAY: Rect = { x: 440, y: 96, w: 84, h: 550 };
const INNER: Rect = { x: CANVAS.x + 10, y: CANVAS.y + 10, w: CANVAS.w - 20, h: CANVAS.h - 20 };
const SLOT_H = 60;
const MAX_CELL = 54;
const MARGIN = 2;
const MIN_VIEW = { cols: 7, rows: 9 };

/** Which cells the canvas shows and how big. */
export interface CanvasView { col0: number; row0: number; cols: number; rows: number; cell: number; x: number; y: number }

/** One axis of the view: the span plus a margin, at least `min` cells, kept inside the grid. */
function span(lo: number, hi: number, min: number, gridLo: number, gridHi: number): { start: number; n: number } {
  let a = lo - MARGIN;
  let b = hi + MARGIN;
  while (b - a + 1 < min) {
    a -= 1;
    if (b - a + 1 < min) b += 1;
  }
  const n = Math.min(b - a + 1, gridHi - gridLo + 1);
  const start = Math.max(gridLo, Math.min(a, gridHi - n + 1));
  return { start, n };
}

/** The view around the ship (and the keyboard cursor): its extent plus two cells, at least 7 × 9, cells ≤ 54 px. */
export function fitView(list: readonly Cell[]): CanvasView {
  const cols = list.map((c) => c.col);
  const rows = list.map((c) => c.row);
  const h = span(Math.min(...cols), Math.max(...cols), MIN_VIEW.cols, GRID.minCol, GRID.maxCol);
  const v = span(Math.min(...rows), Math.max(...rows), MIN_VIEW.rows, GRID.minRow, GRID.maxRow);
  const cell = Math.min(MAX_CELL, Math.floor(INNER.w / h.n), Math.floor(INNER.h / v.n));
  return {
    col0: h.start, row0: v.start, cols: h.n, rows: v.n, cell,
    x: INNER.x + (INNER.w - h.n * cell) / 2, y: INNER.y + (INNER.h - v.n * cell) / 2,
  };
}

/** A cell's centre on screen. */
export const cellCenter = (v: CanvasView, c: Cell): { x: number; y: number } =>
  ({ x: v.x + (c.col - v.col0 + 0.5) * v.cell, y: v.y + (c.row - v.row0 + 0.5) * v.cell });

/** A screen point in cells: whole numbers at a cell's centre. */
export const toCell = (v: CanvasView, p: { x: number; y: number }): Cell =>
  ({ col: v.col0 + (p.x - v.x) / v.cell - 0.5, row: v.row0 + (p.y - v.y) / v.cell - 0.5 });

export const roundCell = (c: Cell): Cell => ({ col: Math.round(c.col), row: Math.round(c.row) });

/** The parts in the tray (bought, not on the ship), in the shop list's order. */
export const trayParts = (ship: ShipKit): ModuleId[] => PLACEABLE.filter((id) => (ship.stock[id] ?? 0) > 0);

export const traySlot = (i: number): Rect => ({ x: TRAY.x + 6, y: TRAY.y + 34 + i * SLOT_H, w: TRAY.w - 12, h: SLOT_H - 6 });

/** A lightning sign: this part needs more power than the ship has left. */
function bolt(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath();
  for (const [px, py] of [[2, -8], [-5, 1], [0, 1], [-2, 8], [5, -1], [0, -1]] as const) ctx.lineTo(x + px, y + py);
  ctx.closePath();
  ctx.fill();
}

/** The tray: one slot per part type, its icon and ×N; dimmed with a lightning sign when the power runs short. */
export function drawTray(ctx: CanvasRenderingContext2D, ship: ShipKit, look: Look, time: number, lifted: ModuleId | null): void {
  drawPanel(ctx, TRAY, { fill: 'rgba(8,14,30,0.92)' });
  text(ctx, t('shipyard.tray'), TRAY.x + TRAY.w / 2, TRAY.y + 22, { size: 13, display: true, align: 'center', color: COLORS.gold });
  const parts = trayParts(ship);
  if (parts.length === 0) paragraph(ctx, t('shipyard.trayEmpty'), TRAY.x + 8, TRAY.y + 54, TRAY.w - 16, { size: 11, color: COLORS.dim });
  parts.forEach((id, i) => {
    const r = traySlot(i);
    const short = powerShort(ship, id);
    const left = ship.stock[id] - (lifted === id ? 1 : 0);
    drawPanel(ctx, r, { fill: 'rgba(20,34,56,0.95)', edge: COLORS.panelEdge, radius: 8 });
    ctx.save();
    ctx.globalAlpha = short || left <= 0 ? 0.4 : 1;
    drawModuleIcon(ctx, id, r.x + r.w / 2 - 8, r.y + r.h / 2, 38, look, time);
    ctx.restore();
    text(ctx, `×${left}`, r.x + r.w - 6, r.y + r.h - 8, { size: 13, display: true, align: 'right', color: COLORS.ink });
    if (short) bolt(ctx, r.x + r.w - 12, r.y + 14);
  });
}

/** The power bar: one segment per unit of supply, the used ones lit; past 40 units one smooth bar. */
export function drawPowerBar(ctx: CanvasRenderingContext2D, ship: ShipKit): void {
  const list = allModules(ship);
  const supply = powerSupply(list, ship.marks);
  const used = supply - powerBalance(list, ship.marks);
  drawPanel(ctx, POWER_BAR, { fill: 'rgba(8,14,30,0.92)' });
  text(ctx, t('shipyard.powerBar', { used, supply }), POWER_BAR.x + 14, POWER_BAR.y + 26, { size: 13, display: true, color: COLORS.ink });
  const x0 = POWER_BAR.x + 160;
  const w = POWER_BAR.w - 174;
  if (supply > 40) {
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(x0, POWER_BAR.y + 12, w, 16);
    ctx.fillStyle = COLORS.gold;
    ctx.fillRect(x0, POWER_BAR.y + 12, (w * used) / supply, 16);
    return;
  }
  const seg = Math.min(18, w / Math.max(1, supply));
  for (let i = 0; i < supply; i++) {
    ctx.fillStyle = i < used ? COLORS.gold : 'rgba(255,255,255,0.12)';
    ctx.fillRect(x0 + i * seg, POWER_BAR.y + 12, Math.max(1, seg - 2), 16);
  }
}

/** The canvas: the ship (without a carried part), a ghost where the carried part would snap, the keyboard cursor. */
export function drawCanvas(ctx: CanvasRenderingContext2D, v: CanvasView, modules: readonly Placed[], look: Look, time: number,
  extra: { ghost?: Placed | null; cursor?: Cell | null }): void {
  drawPanel(ctx, CANVAS, { fill: 'rgba(8,14,30,0.92)' });
  ctx.save();
  ctx.beginPath();
  ctx.rect(INNER.x, INNER.y, INNER.w, INNER.h);
  ctx.clip();
  const core = cellCenter(v, GRID.core);
  ctx.translate(core.x, core.y);
  drawShip(ctx, modules, look, { cell: v.cell, t: time, throttle: 0.5 });
  ctx.restore();
  const g = extra.ghost;
  if (g) {
    const c = cellCenter(v, g);
    ctx.save();
    ctx.globalAlpha = 0.55;
    drawModuleIcon(ctx, g.id, c.x, c.y, v.cell, look, time);
    ctx.restore();
    ctx.strokeStyle = COLORS.green;
    ctx.lineWidth = 2;
    ctx.strokeRect(c.x - v.cell / 2 + 2, c.y - v.cell / 2 + 2, v.cell - 4, v.cell - 4);
  }
  if (extra.cursor) {
    const c = cellCenter(v, extra.cursor);
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 3;
    ctx.strokeRect(c.x - v.cell / 2 + 2, c.y - v.cell / 2 + 2, v.cell - 4, v.cell - 4);
  }
}
