import { medalCitation, medalName } from '../../i18n/content';
import { FIELD_AMBIENT, FIELD_AREAS, type FieldAreaId } from '../../data/rts/field-base';
import type { MedalId } from '../../data/medals';
import type { ReelId } from '../../data/rts/reels';
import type { BaseLight } from '../../game/base-light';
import { t } from '../../i18n/i18n';
import { drawMedal } from '../medals';
import { pixelButton, type Rect } from '../rooms-chrome';
import { COLORS, paragraph, text } from '../text';
import { drawPanel } from '../../ui/widgets';
import { drawReelThumb } from './newsreel';

// Camp Promise's picture (doc 220): the plate in the base's light, its small life (chimney smoke from the village,
// drifting dust, the map lamp's glow, the radar's blinking top light, lit windows at night), the picked area's frame
// (no labels), and the two panels — the billboard's reel shelf and the ribbon board.

type Ctx = CanvasRenderingContext2D;

const FILES = import.meta.glob<string>('../../assets/rts/field/*.png', { eager: true, query: '?url', import: 'default' });
const images = new Map<BaseLight, HTMLImageElement>();

function plate(light: BaseLight): HTMLImageElement | null {
  let img = images.get(light);
  if (!img) {
    const url = FILES[`../../assets/rts/field/${light}.png`] ?? FILES['../../assets/rts/field/day.png'];
    if (!url || typeof Image === 'undefined') return null;
    img = new Image();
    img.src = url;
    images.set(light, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export const preloadField = (light: BaseLight): void => void plate(light);

const PX = 4;
const snap = (v: number): number => Math.round(v / PX) * PX;
const hash = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** The plate and its ambient life. */
export function drawField(ctx: Ctx, light: BaseLight, time: number): void {
  const img = plate(light);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (img) ctx.drawImage(img, 0, 0, 1280, 720);
  else {
    ctx.fillStyle = '#c8945a';
    ctx.fillRect(0, 0, 1280, 720);
  }
  ctx.restore();
  drawSmoke(ctx, time, light);
  drawDust(ctx, time, light);
  drawLights(ctx, time, light);
}

function drawSmoke(ctx: Ctx, time: number, light: BaseLight): void {
  const shade = light === 'night' ? '90,90,110' : '226,214,196';
  FIELD_AMBIENT.chimneys.forEach((c, k) => {
    for (let i = 0; i < 6; i++) {
      const u = ((time * 0.18 + i / 6 + k * 0.29) % 1 + 1) % 1;
      const x = c.x + Math.sin(time * 0.9 + i + k) * 3 + u * 22;
      const y = c.y - u * 46;
      ctx.fillStyle = `rgba(${shade},${(0.4 * (1 - u)).toFixed(2)})`;
      const s = PX * (1 + Math.round(u * 2));
      ctx.fillRect(snap(x), snap(y), s, s);
    }
  });
}

function drawDust(ctx: Ctx, time: number, light: BaseLight): void {
  const a = light === 'night' ? 0.18 : 0.35;
  for (let i = 0; i < 26; i++) {
    const x = (((hash(i) * 1400 + time * 30 * (0.5 + hash(i * 7))) % 1400) + 1400) % 1400 - 60;
    const y = 470 + hash(i * 3) * 240 + Math.sin(time * 1.1 + i) * 6;
    ctx.fillStyle = `rgba(232,200,150,${a})`;
    ctx.fillRect(snap(x), snap(y), PX, PX);
  }
}

function drawLights(ctx: Ctx, time: number, light: BaseLight): void {
  const { lamp, radar, tent } = FIELD_AMBIENT;
  const sway = Math.sin(time * 1.4) * 3;
  const glow = light === 'day' ? 0.12 : light === 'evening' ? 0.3 : 0.45;
  const g = ctx.createRadialGradient(lamp.x + sway, lamp.y + 70, 10, lamp.x + sway, lamp.y + 70, 200);
  g.addColorStop(0, `rgba(255,214,140,${glow})`);
  g.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = g;
  ctx.fillRect(lamp.x - 220, lamp.y - 130, 440, 400);
  if (Math.floor(time * 1.25) % 2 === 0) {
    ctx.fillStyle = 'rgba(255,70,50,0.95)';
    ctx.fillRect(snap(radar.x), snap(radar.y), PX * 2, PX * 2);
  }
  if (light === 'night') {
    ctx.fillStyle = `rgba(255,190,110,${(0.16 + 0.05 * Math.sin(time * 3)).toFixed(3)})`;
    ctx.fillRect(tent.x - 60, tent.y - 40, 120, 110);
  }
}

/** The picked area's frame, once the player picks with the keys; the camp itself carries no labels (owner, 2026-12-29). */
export function drawAreas(ctx: Ctx, focus: FieldAreaId | null, time: number): void {
  const a = FIELD_AREAS.find((x) => x.id === focus);
  if (!a) return;
  ctx.strokeStyle = `rgba(255,215,106,${(0.6 + Math.sin(time * 5) * 0.3).toFixed(2)})`;
  ctx.lineWidth = 3;
  ctx.strokeRect(a.hot.x, a.hot.y, a.hot.w, a.hot.h);
}

export const PANEL: Rect = { x: 240, y: 200, w: 800, h: 456 };
export const CLOSE_BTN: Rect = { x: PANEL.x + PANEL.w - 180, y: PANEL.y + PANEL.h - 58, w: 156, h: 40 };
/** A reel's thumbnail on the shelf, by its place. */
export const reelSlot = (i: number): Rect => ({ x: PANEL.x + 40 + (i % 2) * 370, y: PANEL.y + 84 + Math.floor(i / 2) * 210, w: 320, h: 180 });

function frame(ctx: Ctx, title: string): void {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(0, 0, 1280, 720);
  drawPanel(ctx, PANEL, { fill: 'rgba(28,20,10,0.94)', edge: '#e8d4a0' });
  text(ctx, title, PANEL.x + PANEL.w / 2, PANEL.y + 46, { size: 26, display: true, align: 'center', color: '#f3ead2', letterSpacing: 3, maxWidth: PANEL.w - 60 });
}

/** The billboard's reel shelf: a thumbnail and the issue's name per reel seen. */
export function drawReelShelf(ctx: Ctx, reels: readonly ReelId[], focus: number, closeHot: boolean): void {
  frame(ctx, t('base.c.reelsTitle'));
  reels.forEach((id, i) => {
    const r = reelSlot(i);
    if (!drawReelThumb(ctx, id, r)) {
      ctx.fillStyle = '#3a2c18';
      ctx.fillRect(r.x, r.y, r.w, r.h);
    }
    ctx.strokeStyle = i === focus ? '#ffd76a' : '#8a7a5a';
    ctx.lineWidth = i === focus ? 4 : 2;
    ctx.strokeRect(r.x, r.y, r.w, r.h);
    text(ctx, t(`reel.name.${id}`), r.x + r.w / 2, r.y + r.h + 24, { size: 15, display: true, align: 'center', color: i === focus ? COLORS.gold : '#e8d4a0', maxWidth: r.w });
  });
  pixelButton(ctx, CLOSE_BTN, t('base.c.close'), closeHot, 'ESC');
}

/** The ribbon board: each Ground Command ribbon with its name and citation, or how to earn it. */
export function drawRibbonBoard(ctx: Ctx, ribbons: readonly MedalId[], earned: readonly MedalId[], closeHot: boolean, time: number): void {
  frame(ctx, t('base.c.ribbonsTitle'));
  ribbons.forEach((id, i) => {
    const y = PANEL.y + 96 + i * 150;
    const has = earned.includes(id);
    ctx.save();
    if (!has) ctx.globalAlpha = 0.3;
    drawMedal(ctx, id, PANEL.x + 110, y, 120, { shine: has ? (time * 0.3) % 1 : undefined });
    ctx.restore();
    text(ctx, medalName(id), PANEL.x + 210, y + 30, { size: 22, display: true, color: has ? COLORS.gold : COLORS.dim, maxWidth: PANEL.w - 250 });
    paragraph(ctx, has ? medalCitation(id) : t('base.c.locked'), PANEL.x + 210, y + 62, PANEL.w - 250, { size: 16, color: has ? '#f3ead2' : COLORS.dim });
  });
  pixelButton(ctx, CLOSE_BTN, t('base.c.close'), closeHot, 'ESC');
}
