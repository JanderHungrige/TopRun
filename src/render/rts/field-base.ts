import { medalCitation, medalName } from '../../i18n/content';
import { FIELD_AMBIENT, FIELD_AREAS, type FieldAreaId, type FieldCamp } from '../../data/rts/field-base';
import type { MedalId } from '../../data/medals';
import type { ReelId } from '../../data/rts/reels';
import type { BaseLight } from '../../game/base-light';
import { t } from '../../i18n/i18n';
import { drawMedal } from '../medals';
import { pixelButton, type Rect } from '../rooms-chrome';
import { COLORS, paragraph, text } from '../text';
import { drawPanel } from '../../ui/widgets';
import { drawReelThumb } from './newsreel';

// The field base's picture (docs 220, 227): the camp's plate in the base's light, its small life (Camp Promise's
// chimney smoke and drifting dust, Camp Patience's steam and rain; the map lamp's glow, the radar's blinking top light,
// the lit tent at night), the picked area's frame (no labels), and the two panels — the reel shelf and the ribbon board.

type Ctx = CanvasRenderingContext2D;

const FILES = import.meta.glob<string>('../../assets/rts/field/*.png', { eager: true, query: '?url', import: 'default' });
const images = new Map<string, HTMLImageElement>();

function plate(camp: FieldCamp, light: BaseLight): HTMLImageElement | null {
  const key = `${camp.prefix}${light}`;
  let img = images.get(key);
  if (!img) {
    const url = FILES[`../../assets/rts/field/${key}.png`] ?? FILES[`../../assets/rts/field/${camp.prefix}day.png`];
    if (!url || typeof Image === 'undefined') return null;
    img = new Image();
    img.src = url;
    images.set(key, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export const preloadField = (camp: FieldCamp, light: BaseLight): void => void plate(camp, light);

const PX = 4;
const snap = (v: number): number => Math.round(v / PX) * PX;
const hash = (n: number): number => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** The camp's plate and its ambient life. */
export function drawField(ctx: Ctx, camp: FieldCamp, light: BaseLight, time: number): void {
  const img = plate(camp, light);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (img) ctx.drawImage(img, 0, 0, 1280, 720);
  else {
    ctx.fillStyle = camp.weather === 'rain' ? '#3e4a34' : '#c8945a';
    ctx.fillRect(0, 0, 1280, 720);
  }
  ctx.restore();
  drawWisps(ctx, camp, time, light);
  if (camp.weather === 'rain') drawRain(ctx, time, light);
  else drawDust(ctx, time, light);
  drawLights(ctx, camp, time, light);
}

/** Chimney smoke drifts off to the right; the jungle's steam rises slow, wide and pale. */
function drawWisps(ctx: Ctx, camp: FieldCamp, time: number, light: BaseLight): void {
  const steam = camp.wisp === 'steam';
  const shade = light === 'night' ? '90,90,110' : steam ? '214,224,214' : '226,214,196';
  camp.wisps.forEach((c, k) => {
    for (let i = 0; i < 6; i++) {
      const u = ((time * (steam ? 0.08 : 0.18) + i / 6 + k * 0.29) % 1 + 1) % 1;
      const x = c.x + Math.sin(time * 0.9 + i + k) * (steam ? 8 : 3) + u * (steam ? 6 : 22);
      const y = c.y - u * (steam ? 70 : 46);
      ctx.fillStyle = `rgba(${shade},${((steam ? 0.22 : 0.4) * (1 - u)).toFixed(2)})`;
      const s = PX * (1 + Math.round(u * (steam ? 4 : 2)));
      ctx.fillRect(snap(x), snap(y), s, s);
    }
  });
}

/** Thin slanted streaks of drizzle over the whole picture, a little splash where each lands. */
function drawRain(ctx: Ctx, time: number, light: BaseLight): void {
  const a = light === 'night' ? 0.22 : 0.34;
  ctx.fillStyle = `rgba(200,214,220,${a})`;
  for (let i = 0; i < 70; i++) {
    const fall = (hash(i * 5) * 720 + time * (520 + hash(i) * 160)) % 760;
    const x = snap(((hash(i * 11) * 1340 - fall * 0.18) % 1340 + 1340) % 1340 - 30);
    const y = snap(fall - 40);
    for (let k = 0; k < 3; k++) ctx.fillRect(x - k, y + k * PX, 2, PX);
    if (fall > 700) ctx.fillRect(x - 4, 712, 8, 2);
  }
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

function drawLights(ctx: Ctx, camp: FieldCamp, time: number, light: BaseLight): void {
  const { lamp, radar } = FIELD_AMBIENT;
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
  if (light === 'night') drawTentGlow(ctx, camp.tentGlow, 0.16 + 0.05 * Math.sin(time * 3));
}

function drawTentGlow(ctx: Ctx, t: FieldCamp['tentGlow'], alpha: number): void {
  const colour = (a: number): string => `rgba(255,190,110,${a.toFixed(3)})`;
  if (!t.soft) {
    ctx.fillStyle = colour(alpha);
    ctx.fillRect(t.x, t.y, t.w, t.h);
    return;
  }
  const [cx, cy, r] = [t.x + t.w / 2, t.y + t.h / 2, Math.max(t.w, t.h) / 2];
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, colour(alpha * 1.6));
  g.addColorStop(1, colour(0));
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(t.w / (2 * r), t.h / (2 * r));
  ctx.translate(-cx, -cy);
  ctx.fillStyle = g;
  ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r);
  ctx.restore();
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
/** A reel's thumbnail on the shelf, by its place: three a row (the welcome and a reel a world). */
export const reelSlot = (i: number): Rect => ({ x: PANEL.x + 56 + (i % 3) * 240, y: PANEL.y + 84 + Math.floor(i / 3) * 160, w: 208, h: 117 });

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
