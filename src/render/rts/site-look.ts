import { CRANE_SHEET, MAST, SITE_SHEET, TIER } from '../../data/rts/site-art';
import { iceBuilding } from '../../data/rts/families';
import { BUILDINGS } from '../../data/rts/match-kinds';
import type { Building } from '../../game/rts/match';
import { bays, siteStage, worked, type SiteStage } from '../../game/rts/site-stage';
import { DT } from '../../game/rts/match';
import { CELL_PX, DEPTH, worldToScreen } from '../../game/rts/view';
import type { ArtView } from './draw-unit';
import { drawIceGround } from './ice-site';
import { frameIndex, type Sheet } from './sheet';
import { drawCrane } from './site-crane';
import { drawBar, drawDust, drawEarth, drawIdle, drawWelding, FALL, type Spot } from './site-fx';

// A building site (doc 249): the ground with what lies ready, the scaffold's tiers behind the building, its steel frame,
// its walls closing bay by bay, the tiers before it, the crane, and the welder's light where the walls grow. The steel
// frame is the building's own outline filled with girders, made once from its picture.

/** How far up a point one cell above the ground is drawn. */
const UP = Math.sqrt(1 - DEPTH * DEPTH);
/** Cells across one bay of wall and up one course of panels. */
const BAY = 0.27;
const COURSE = 0.17;
/** The dust over an Ice Hewers' site is snow. */
const SNOW_DUST = '240,246,252';

/** Girders in the picture's own pixels: posts, beams a storey, braces in every other field. */
function girders(g: CanvasRenderingContext2D, w: number, h: number, cell: number): void {
  const [post, beam] = [cell * 0.42, cell * TIER * UP];
  const lines = (dx: number): void => {
    g.beginPath();
    for (let x = (w % post) / 2; x <= w; x += post) [g.moveTo(x + dx, 0), g.lineTo(x + dx, h)];
    for (let y = h - beam * 0.3; y > 0; y -= beam) [g.moveTo(0, y + dx), g.lineTo(w, y + dx)];
    g.stroke();
    g.lineWidth *= 0.5;
    g.beginPath();
    for (let i = 0, y = h - beam * 0.3; y > 0; y -= beam, i++) {
      for (let k = i % 2, x = (w % post) / 2 + k * post; x < w; x += post * 2, k++) [g.moveTo(x + dx, y + dx), g.lineTo(x + post + dx, y - beam + dx)];
    }
    g.stroke();
    g.lineWidth *= 2;
  };
  g.lineWidth = cell * 0.055;
  g.strokeStyle = '#2a1a12';
  lines(cell * 0.014);
  g.lineWidth = cell * 0.032;
  g.strokeStyle = '#a0522f';
  lines(0);
}

/** The building's outline as a steel frame: its picture made see-through dark, girders over it. */
function steel(cell: number) {
  return (g: CanvasRenderingContext2D, w: number, h: number): void => {
    const c = document.createElement('canvas');
    [c.width, c.height] = [w, h];
    const b = c.getContext('2d');
    if (!b) return;
    girders(b, w, h, cell);
    b.globalCompositeOperation = 'destination-in';
    b.drawImage(g.canvas, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = 'rgba(34,26,20,0.3)';
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
    g.drawImage(c, 0, 0);
  };
}

interface Place { x: number; y: number; cell: number; zoom: number }

function tiers(ctx: CanvasRenderingContext2D, sheet: Sheet, side: 'back' | 'front', b: Building, n: number, p: Place): void {
  const i = frameIndex(sheet.manifest, `${side}${b.size}`);
  for (let k = 0; i >= 0 && k < n; k++) sheet.draw(ctx, i, p.x, p.y - k * TIER * UP * p.cell, p.zoom);
}

/** The finished picture as far as its walls stand, and where the last course went up (for the welder). */
function walls(ctx: CanvasRenderingContext2D, sheet: Sheet, i: number, b: Building, share: number, p: Place): Spot | null {
  const f = sheet.manifest.frames[i];
  if (!f || share <= 0) return null;
  const s = p.cell / sheet.manifest.pxPerCell;
  const [left, foot, w, h] = [p.x - f.ax * s, p.y + (f.h - f.ay) * s, f.w * s, f.h * s];
  const n = Math.max(3, Math.round(w / (BAY * p.cell)));
  const up = bays(b.id, share, n, Math.max(3, Math.round(h / (COURSE * p.cell))));
  ctx.save();
  ctx.beginPath();
  up.forEach((v, k) => v > 0 && ctx.rect(left + (w * k) / n, foot - h * v, w / n + 0.5, h * v));
  ctx.clip();
  sheet.draw(ctx, i, p.x, p.y, p.zoom);
  ctx.restore();
  const half = (b.size / 2) * p.cell * 0.8;
  const open = up.map((v, k) => ({ x: left + (w * (k + 0.5)) / n, y: foot - h * v, v })).filter((q) => q.v > 0 && q.v < 1 && Math.abs(q.x - p.x) < half);
  return open[Math.floor(b.progress * BUILDINGS[b.kind].time * 0.8) % Math.max(1, open.length)] ?? null;
}

function frame(ctx: CanvasRenderingContext2D, sheet: Sheet, i: number, st: SiteStage, p: Place): void {
  const f = sheet.manifest.frames[i];
  const made = st.frame > 0 && st.walls < 1 ? sheet.frameVariant(`steel${i}`, i, steel(sheet.manifest.pxPerCell)) : null;
  if (!f || !made) return;
  const s = p.cell / sheet.manifest.pxPerCell;
  const [h, foot] = [f.h * s, p.y + (f.h - f.ay) * s];
  ctx.save();
  ctx.beginPath();
  ctx.rect(p.x - f.ax * s, foot - h * st.frame, f.w * s, h * st.frame);
  ctx.clip();
  sheet.drawVariant(ctx, made, i, p.x, p.y, p.zoom);
  ctx.restore();
}

/** A site with everything on it; `i` is the finished building's frame in its sheet (null while that is on its way). */
export function drawSite(ctx: CanvasRenderingContext2D, v: ArtView, sheet: Sheet | null, i: number, b: Building): void {
  const g = worldToScreen(v.cam, b.x, b.y);
  const p: Place = { x: g.x, y: g.y, cell: CELL_PX * v.cam.zoom, zoom: v.cam.zoom };
  const st = siteStage(b.kind, b.progress);
  const kit = v.store.ready(SITE_SHEET);
  const ice = iceBuilding(b.kind);
  const base = ctx.globalAlpha; // a camo net is drawn see-through (doc 183)
  ctx.globalAlpha = base * st.ground;
  if (kit && st.scaffold) kit.draw(ctx, Math.max(0, frameIndex(kit.manifest, `ground${b.size}`)), p.x, p.y, p.zoom);
  else if (ice) drawIceGround(ctx, b, p.x, p.y, p.cell);
  else if (b.kind !== 'net') drawEarth(ctx, b, p.x, p.y, p.cell);
  ctx.globalAlpha = base;
  if (kit) tiers(ctx, kit, 'back', b, st.tiers, p);
  if (sheet) frame(ctx, sheet, i, st, p);
  const spot = sheet ? walls(ctx, sheet, i, b, st.walls, p) : null;
  if (kit) tiers(ctx, kit, 'front', b, st.tiers, p);
  const busy = worked(v.time / DT, b.builtAt);
  const clock = b.progress * BUILDINGS[b.kind].time;
  const crane = v.store.ready(CRANE_SHEET);
  if (st.crane && kit && crane) drawCrane(ctx, v.cam, kit, crane, b, clock, (st.tiers * TIER) / MAST);
  if (busy) drawDust(ctx, b, p.x, p.y, p.cell, v.time, st.scaffold ? 0.5 : 1, ice ? SNOW_DUST : undefined);
  if (busy && spot && st.scaffold) drawWelding(ctx, spot, p.cell, v.time, b.id);
  drawBar(ctx, b, p.x, p.y, p.cell);
  if (!busy && b.side === 0) drawIdle(ctx, p.x, p.y - p.cell * 0.2, p.cell, v.time);
}

/** The scaffold dropping away in dust just after a building is done; before = the part behind it. */
export function drawFinish(ctx: CanvasRenderingContext2D, v: ArtView, b: Building, before: boolean): void {
  const age = b.builtAt < 0 ? FALL : v.time - b.builtAt * DT;
  if (!b.done || age < 0 || age >= FALL) return;
  const st = siteStage(b.kind, 1);
  const kit = v.store.ready(SITE_SHEET);
  const g = worldToScreen(v.cam, b.x, b.y);
  const cell = CELL_PX * v.cam.zoom;
  const t = age / FALL;
  ctx.save();
  ctx.globalAlpha *= Math.max(0, 1 - t * 1.6);
  const p: Place = { x: g.x, y: g.y, cell, zoom: v.cam.zoom };
  for (let k = 0; kit && k < st.tiers; k++) {
    const drop = Math.min(k * TIER, t * t * 6) * UP * cell;
    const i = frameIndex(kit.manifest, `${before ? 'back' : 'front'}${b.size}`);
    if (i >= 0) kit.draw(ctx, i, p.x, p.y - k * TIER * UP * cell + drop, p.zoom);
  }
  ctx.restore();
  if (!before) drawDust(ctx, b, g.x, g.y, cell, v.time, 2.2 * (1 - t), iceBuilding(b.kind) ? SNOW_DUST : undefined);
}
