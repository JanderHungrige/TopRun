import { medalCitation, medalName } from '../../i18n/content';
import type { FieldAreaId, FieldCamp, WispKind } from '../../data/rts/field-base';
import type { MedalId } from '../../data/medals';
import type { ReelId } from '../../data/rts/reels';
import type { BaseLight } from '../../game/base-light';
import { t } from '../../i18n/i18n';
import { drawMedal } from '../medals';
import { pixelButton, type Rect } from '../rooms-chrome';
import { COLORS, paragraph, text } from '../text';
import { drawPanel } from '../../ui/widgets';
import { drawReelStill } from './reel-plates';

// The field base's picture (docs 220, 227): the camp's plate in the base's light, its small life (Camp Promise's
// chimney smoke, soup steam and drifting dust, Camp Patience's steam and rain; the map lamp's glow, the blinking red
// light, the film on the desert's screen, the lit tents at night), the picked area's frame (no labels), and the two panels — the reel shelf and the ribbon board.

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

/** What shows before the plate has loaded. */
const GROUND: Readonly<Record<FieldCamp['weather'], string>> = { dust: '#c8945a', rain: '#3e4a34', chaff: '#8d8258', snow: '#aab8c6' };

function drawWeather(ctx: Ctx, camp: FieldCamp, time: number, light: BaseLight): void {
  switch (camp.weather) {
    case 'dust': return drawDust(ctx, time, light);
    case 'rain': return drawRain(ctx, time, light);
    case 'chaff': return drawChaff(ctx, time, light);
    case 'snow': return drawSnow(ctx, time, light);
    default: throw new Error(`unhandled: ${camp.weather satisfies never}`);
  }
}

/** The camp's plate and its ambient life. */
export function drawField(ctx: Ctx, camp: FieldCamp, light: BaseLight, time: number): void {
  const img = plate(camp, light);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (img) ctx.drawImage(img, 0, 0, 1280, 720);
  else {
    ctx.fillStyle = GROUND[camp.weather];
    ctx.fillRect(0, 0, 1280, 720);
  }
  ctx.restore();
  drawWisps(ctx, camp, time, light);
  drawWeather(ctx, camp, time, light);
  drawLights(ctx, camp, time, light);
}

/** How each kind rises: turns a second, sway and drift to the right, height, strength, growth, colour. */
const WISPS: Readonly<Record<WispKind, { rate: number; sway: number; drift: number; rise: number; alpha: number; grow: number; rgb: string }>> = {
  smoke: { rate: 0.18, sway: 3, drift: 22, rise: 46, alpha: 0.4, grow: 2, rgb: '226,214,196' },
  pot: { rate: 0.3, sway: 5, drift: 40, rise: 74, alpha: 0.42, grow: 2, rgb: '246,238,214' },
  steam: { rate: 0.08, sway: 8, drift: 6, rise: 70, alpha: 0.22, grow: 4, rgb: '214,224,214' },
};

/** The camp's chimney smoke, the soup pot's steam, the jungle's slow wide steam. */
function drawWisps(ctx: Ctx, camp: FieldCamp, time: number, light: BaseLight): void {
  camp.wisps.forEach((c, k) => {
    const w = WISPS[c.kind];
    for (let i = 0; i < 6; i++) {
      const u = ((time * w.rate + i / 6 + k * 0.29) % 1 + 1) % 1;
      const x = c.x + Math.sin(time * 0.9 + i + k) * w.sway + u * w.drift;
      const y = c.y - u * w.rise;
      ctx.fillStyle = `rgba(${light === 'night' ? '90,90,110' : w.rgb},${(w.alpha * (1 - u)).toFixed(2)})`;
      const s = PX * (1 + Math.round(u * w.grow));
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

/** Straw blown over the yard in gusts (doc 265). */
function drawChaff(ctx: Ctx, time: number, light: BaseLight): void {
  const gust = 0.55 + 0.45 * Math.sin(time * 0.6) * Math.sin(time * 0.23 + 1);
  ctx.fillStyle = `rgba(228,208,146,${((light === 'night' ? 0.2 : 0.5) * gust).toFixed(2)})`;
  for (let i = 0; i < 34; i++) {
    const x = (((hash(i) * 1400 + time * (90 + hash(i * 7) * 150)) % 1400) + 1400) % 1400 - 60;
    const y = 330 + hash(i * 3) * 380 + Math.sin(time * 1.9 + i * 1.7) * 14;
    const lying = Math.sin(time * 6 + i) > -0.2;
    ctx.fillRect(snap(x), snap(y), lying ? PX * 2 : PX, PX);
  }
}

/** Snow sinking over the camp in two depths (doc 272). */
function drawSnow(ctx: Ctx, time: number, light: BaseLight): void {
  for (let i = 0; i < 90; i++) {
    const near = 0.4 + hash(i * 5) * 0.6;
    const y = (hash(i * 3) * 780 + time * (34 + 46 * near)) % 760 - 20;
    const x = (((hash(i) * 1400 + time * 22 * near + Math.sin(time * 0.8 * near + i * 1.3) * 18) % 1400) + 1400) % 1400 - 60;
    ctx.fillStyle = `rgba(240,246,252,${((light === 'night' ? 0.4 : 0.75) * near).toFixed(2)})`;
    ctx.fillRect(snap(x), snap(y), PX, PX);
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
  const { lamp, beacon } = camp;
  const sway = Math.sin(time * 1.4) * 3;
  const glow = camp.glow * (light === 'day' ? 0.12 : light === 'evening' ? 0.3 : 0.45);
  const g = ctx.createRadialGradient(lamp.x + sway, lamp.y + 70, 10, lamp.x + sway, lamp.y + 70, 200);
  g.addColorStop(0, `rgba(255,214,140,${glow})`);
  g.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = g;
  ctx.fillRect(lamp.x - 220, lamp.y - 130, 440, 400);
  if (Math.floor(time * 1.25) % 2 === 0) {
    ctx.fillStyle = 'rgba(255,70,50,0.95)';
    ctx.fillRect(snap(beacon.x), snap(beacon.y), PX * 2, PX * 2);
  }
  if (camp.screen) drawFilm(ctx, camp.screen, time, light);
  if (light === 'night') camp.tentGlows.forEach((r, i) => drawTentGlow(ctx, r, 0.16 + 0.05 * Math.sin(time * 3 + i * 2)));
}

/** The film on the camp's screen: its light trembles and a bright line runs down it, as in the reels (doc 221); after
 *  dark it spills out. */
function drawFilm(ctx: Ctx, s: Rect, time: number, light: BaseLight): void {
  const frame = Math.floor(time * 12);
  ctx.fillStyle = hash(frame) > 0.5 ? `rgba(255,244,214,${(0.12 * hash(frame * 3)).toFixed(3)})` : `rgba(20,12,24,${(0.14 * hash(frame * 5)).toFixed(3)})`;
  ctx.fillRect(s.x, s.y, s.w, s.h);
  ctx.fillStyle = 'rgba(200,236,255,0.22)';
  ctx.fillRect(s.x, s.y + snap(((time * 0.22) % 1) * (s.h - PX)), s.w, PX);
  if (light === 'day') return;
  const [cx, cy] = [s.x + s.w / 2, s.y + s.h];
  const g = ctx.createRadialGradient(cx, cy, 20, cx, cy, 220);
  g.addColorStop(0, `rgba(255,206,176,${(0.05 + 0.04 * hash(frame)).toFixed(3)})`);
  g.addColorStop(1, 'rgba(255,206,176,0)');
  ctx.fillStyle = g;
  ctx.fillRect(cx - 220, cy, 440, 160);
}

function drawTentGlow(ctx: Ctx, t: Rect, alpha: number): void {
  const colour = (a: number): string => `rgba(255,190,110,${a.toFixed(3)})`;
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
export function drawAreas(ctx: Ctx, camp: FieldCamp, focus: FieldAreaId | null, time: number): void {
  const a = camp.areas.find((x) => x.id === focus);
  if (!a) return;
  // The dark edge under the gold keeps the frame readable on the bright sand.
  for (const [width, colour] of [[7, 'rgba(24,14,8,0.6)'], [3, `rgba(255,215,106,${(0.75 + Math.sin(time * 5) * 0.25).toFixed(2)})`]] as const) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.strokeRect(a.hot.x, a.hot.y, a.hot.w, a.hot.h);
  }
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
    if (!drawReelStill(ctx, id, r)) {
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

/** A ribbon's row on the board: its top and the medal's height, so that every world's ribbon fits above the panel's lower edge. */
export function ribbonRow(i: number, count: number): { y: number; medal: number } {
  const pitch = Math.min(150, Math.floor((PANEL.h - 100) / count));
  return { y: PANEL.y + 76 + i * pitch, medal: Math.min(120, pitch - 12) };
}

/** The ribbon board: each Ground Command ribbon with its name and citation, or how to earn it. */
export function drawRibbonBoard(ctx: Ctx, ribbons: readonly MedalId[], earned: readonly MedalId[], closeHot: boolean, time: number): void {
  frame(ctx, t('base.c.ribbonsTitle'));
  ribbons.forEach((id, i) => {
    const { y, medal } = ribbonRow(i, ribbons.length);
    const has = earned.includes(id);
    ctx.save();
    if (!has) ctx.globalAlpha = 0.3;
    drawMedal(ctx, id, PANEL.x + 110, y, medal, { shine: has ? (time * 0.3) % 1 : undefined });
    ctx.restore();
    text(ctx, medalName(id), PANEL.x + 210, y + 26, { size: 22, display: true, color: has ? COLORS.gold : COLORS.dim, maxWidth: PANEL.w - 250 });
    paragraph(ctx, has ? medalCitation(id) : t('base.c.locked'), PANEL.x + 210, y + 54, PANEL.w - 250, { size: 16, color: has ? '#f3ead2' : COLORS.dim });
  });
  pixelButton(ctx, CLOSE_BTN, t('base.c.close'), closeHot, 'ESC');
}
