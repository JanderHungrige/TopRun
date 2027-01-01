import type { BuildingKind, UnitKind } from '../../data/rts/match-kinds';
import type { WorldLook } from '../../data/rts/art';
import type { PricePart, TileRect } from '../../game/rts/panel-tiles';
import { COLORS, text } from '../text';
import { drawPrice } from './price-look';

// A picture tile of the match panel (doc 246): what is trained or built on a patch of the world's ground, its name and
// its price; the queue's count and the training's progress; locked and unaffordable ones darkened.

/** Draws a kind's picture into a box; false while its sheet loads. */
export type KindPicture = (kind: UnitKind | BuildingKind, x: number, y: number, w: number, h: number) => boolean;

export interface TileLook {
  kind: UnitKind | BuildingKind;
  price: readonly PricePart[];
  extra: readonly PricePart[];
  /** What it needs first, already in words; null when open. */
  locked: string | null;
  /** How many of it are queued, and how far the one in training is (null: none is). */
  queued: number;
  progress: number | null;
}

export interface TileState extends TileRect {
  label: string;
  enabled?: boolean;
  primary?: boolean;
  fresh?: boolean;
}

type Ctx = CanvasRenderingContext2D;
const rgb = (c: readonly [number, number, number], k: number): string => `rgb(${c.map((v) => Math.round(v * k)).join(',')})`;

function pill(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.fill();
}

function ground(ctx: Ctx, r: TileRect, look: WorldLook, dark: boolean): void {
  const g = ctx.createRadialGradient(r.x + r.w / 2, r.y + r.h * 0.62, 4, r.x + r.w / 2, r.y + r.h * 0.5, r.w * 0.72);
  g.addColorStop(0, rgb(look.rim, dark ? 0.42 : 0.86));
  g.addColorStop(1, rgb(look.foot, dark ? 0.4 : 0.85));
  ctx.fillStyle = g;
  ctx.fillRect(r.x, r.y, r.w, r.h);
}

function padlock(ctx: Ctx, x: number, y: number): void {
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(x, y - 4, 5, Math.PI, 0);
  ctx.lineTo(x + 5, y);
  ctx.moveTo(x - 5, y - 4);
  ctx.lineTo(x - 5, y);
  ctx.stroke();
  pill(ctx, x - 8, y - 1, 16, 12, COLORS.ink);
  ctx.fillStyle = COLORS.hud;
  ctx.fillRect(x - 1, y + 3, 2, 5);
}

/** The part of the picture still to be made lies in the dark; it clears from below. */
function drawProgress(ctx: Ctx, r: TileRect, p: number): void {
  const h = r.h * (1 - Math.max(0, Math.min(1, p)));
  ctx.fillStyle = 'rgba(6,10,18,0.62)';
  ctx.fillRect(r.x, r.y, r.w, h);
  ctx.fillStyle = COLORS.gold;
  ctx.fillRect(r.x, r.y + h - 1, r.w, 2);
}

function drawPicture(ctx: Ctx, r: TileRect, tile: TileLook, off: boolean, look: WorldLook, picture: KindPicture): void {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.w, r.h, 6);
  ctx.clip();
  ground(ctx, r, look, tile.locked !== null);
  ctx.globalAlpha = tile.locked === null ? 1 : 0.4;
  picture(tile.kind, r.x + 3, r.y + 2, r.w - 6, r.h - 4);
  ctx.globalAlpha = 1;
  if (off && tile.locked === null) {
    ctx.fillStyle = 'rgba(8,12,18,0.5)';
    ctx.fillRect(r.x, r.y, r.w, r.h);
  }
  if (tile.progress !== null) drawProgress(ctx, r, tile.progress);
  ctx.restore();
}

const edgeOf = (b: TileState, off: boolean): string =>
  b.primary ? COLORS.gold : off ? 'rgba(120,130,140,0.35)' : 'rgba(150,190,230,0.55)';

/** Draws a tile; `hotkey` is the letter that presses it. */
export function drawTile(ctx: Ctx, b: TileState, tile: TileLook, hotkey: string | null, look: WorldLook, picture: KindPicture, fresh: string): void {
  const off = b.enabled === false;
  pill(ctx, b.x, b.y, b.w, b.h, 'rgba(8,13,21,0.92)');
  const r = { x: b.x + 2, y: b.y + 2, w: b.w - 4, h: b.h - 31 };
  drawPicture(ctx, r, tile, off, look, picture);
  if (tile.locked !== null) padlock(ctx, b.x + b.w / 2, r.y + r.h / 2);
  if (hotkey) {
    pill(ctx, r.x + 1, r.y + 1, 13, 13, 'rgba(6,10,18,0.72)');
    text(ctx, hotkey, r.x + 7.5, r.y + 11, { size: 10, align: 'center', color: COLORS.ink, display: true });
  }
  if (b.fresh) {
    pill(ctx, r.x + r.w - 27, r.y + 1, 26, 13, COLORS.gold);
    text(ctx, fresh, r.x + r.w - 14, r.y + 11, { size: 9, align: 'center', color: COLORS.hud, display: true, maxWidth: 24 });
  }
  if (tile.queued > 0) {
    pill(ctx, r.x + 1, r.y + r.h - 17, 18, 16, COLORS.gold);
    text(ctx, String(tile.queued), r.x + 10, r.y + r.h - 4.5, { size: 13, align: 'center', color: COLORS.hud, display: true });
  }
  if (tile.extra.length > 0 && tile.locked === null) {
    pill(ctx, r.x + r.w - 27 * tile.extra.length - 1, r.y + r.h - 15, 27 * tile.extra.length, 14, 'rgba(6,10,18,0.72)');
    drawPrice(ctx, tile.extra, r.x + r.w - 3, r.y + r.h - 4, 11, 27 * tile.extra.length - 4, 'right');
  }
  const mid = b.x + b.w / 2;
  text(ctx, b.label, mid, b.y + b.h - 18, { size: 10, align: 'center', color: off ? COLORS.dim : COLORS.ink, maxWidth: b.w - 6 });
  if (tile.locked === null) drawPrice(ctx, tile.price, mid, b.y + b.h - 5, 13, b.w - 8);
  else text(ctx, tile.locked, mid, b.y + b.h - 5, { size: 10, align: 'center', color: COLORS.amber, maxWidth: b.w - 6 });
  ctx.strokeStyle = edgeOf(b, off);
  ctx.lineWidth = b.primary ? 2.5 : 1.5;
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, 6);
  ctx.stroke();
}

export type SideSign = 'cancel' | 'back' | 'rally' | 'burnDown';
export const isSideSign = (id: string): id is SideSign => id === 'cancel' || id === 'back' || id === 'rally' || id === 'burnDown';

/** The narrow button at the end of a row of tiles: a cross to cancel, an arrow to go back, a flag for the rally point, a flame to
 * burn it down for its heat (doc 267). */
export function drawSideButton(ctx: Ctx, b: TileState, sign: SideSign, hotkey: string | null): void {
  const off = b.enabled === false;
  const color = off ? COLORS.faint : sign === 'cancel' || sign === 'burnDown' ? '#ff8f7a' : sign === 'rally' ? '#8fe08f' : COLORS.ink;
  pill(ctx, b.x, b.y, b.w, b.h, off ? 'rgba(18,24,32,0.8)' : 'rgba(30,48,70,0.9)');
  const [x, y, s] = [b.x + b.w / 2, b.y + b.h / 2 - 5, 9];
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (sign === 'cancel') {
    ctx.moveTo(x - s, y - s);
    ctx.lineTo(x + s, y + s);
    ctx.moveTo(x + s, y - s);
    ctx.lineTo(x - s, y + s);
  } else if (sign === 'rally') {
    ctx.moveTo(x - s * 0.7, y + s * 1.2);
    ctx.lineTo(x - s * 0.7, y - s * 1.2);
    ctx.lineTo(x + s, y - s * 0.5);
    ctx.lineTo(x - s * 0.7, y + s * 0.2);
  } else if (sign === 'burnDown') {
    ctx.moveTo(x, y - s * 1.3);
    ctx.bezierCurveTo(x + s * 1.5, y - s * 0.1, x + s, y + s * 1.2, x, y + s * 1.2);
    ctx.bezierCurveTo(x - s * 1.1, y + s * 1.2, x - s * 1.1, y, x - s * 0.3, y - s * 0.3);
  } else {
    ctx.moveTo(x + s, y);
    ctx.lineTo(x - s, y);
    ctx.lineTo(x - s * 0.2, y - s * 0.8);
    ctx.moveTo(x - s, y);
    ctx.lineTo(x - s * 0.2, y + s * 0.8);
  }
  ctx.stroke();
  ctx.lineCap = 'butt';
  if (hotkey) text(ctx, hotkey, b.x + 5, b.y + 12, { size: 10, color: COLORS.dim });
  text(ctx, b.label, x, b.y + b.h - 7, { size: 9, align: 'center', color: off ? COLORS.faint : COLORS.dim, maxWidth: b.w - 4 });
  ctx.strokeStyle = off ? 'rgba(120,130,140,0.3)' : COLORS.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(b.x, b.y, b.w, b.h, 6);
  ctx.stroke();
}
