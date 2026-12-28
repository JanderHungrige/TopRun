import { WEAR_FADE, WEAR_LABELS, wearOf, type CamoScheme } from '../../data/rts/camo';
import { tankSheets, type LookTestArt } from '../../data/rts/look-test-art';
import { LOOK_TEST_THINGS, MAP_CELLS } from '../../data/rts/look-test-map';
import { dirIndex } from '../../game/rts/facing';
import type { Tank } from '../../game/rts/look-sim';
import { CELL_PX, DEPTH, worldToScreen, type Camera } from '../../game/rts/view';
import { t } from '../../i18n/i18n';
import type { GroundMarks } from '../../render/rts/ground-marks';
import { frameIndex } from '../../render/rts/sheet';
import { COLORS, text } from '../../render/text';
import { drawButton, type Button } from '../../ui/widgets';

// Drawing the look test (doc 122): the desert piece and its tread tracks, then the HQ, props and tanks sorted by ground
// row so nearer things cover farther ones, then the buttons and the frame-rate meter.

export type Art = LookTestArt;

export const BUTTONS = {
  all: { id: 'all', x: 1000, y: 16, w: 124, h: 40 },
  stress: { id: 'stress', x: 1136, y: 16, w: 128, h: 40 },
  camo: { id: 'camo', x: 16, y: 664, w: 250, h: 40 },
  wear: { id: 'wear', x: 278, y: 664, w: 310, h: 40 },
} as const;

export interface Meter {
  fps: number;
  upd: number;
  draw: number;
}

/** What the world is drawn with this frame. */
export interface WorldView {
  art: Art;
  cam: Camera;
  tanks: readonly Tank[];
  selected: ReadonlySet<number>;
  marks: GroundMarks;
  scheme: CamoScheme;
}

/** A thing to draw this frame: a placed sprite (index into LOOK_TEST_THINGS) or a tank. */
interface Item {
  y: number;
  thing: number;
  tank: Tank | null;
}

function visible(cam: Camera, x: number, y: number): boolean {
  const p = worldToScreen(cam, x, y);
  const m = 380 * cam.zoom;
  return p.x > -m && p.x < 1280 + m && p.y > -m && p.y < 720 + m * 1.6;
}

function drawGround(ctx: CanvasRenderingContext2D, art: Art, cam: Camera): void {
  ctx.fillStyle = '#5a4026';
  ctx.fillRect(0, 0, 1280, 720);
  const ground = art.ground_desert;
  const [cx, cy] = ground.manifest.anchorCell ?? [0, MAP_CELLS];
  const p = worldToScreen(cam, cx, cy);
  ground.draw(ctx, 0, p.x, p.y, cam.zoom);
}

function drawRing(ctx: CanvasRenderingContext2D, cam: Camera, tk: Tank): void {
  const p = worldToScreen(cam, tk.x, tk.y);
  const r = 0.55 * CELL_PX * cam.zoom;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, r, r * DEPTH, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(110,255,140,0.9)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawTank(ctx: CanvasRenderingContext2D, v: WorldView, tk: Tank): void {
  if (v.selected.has(tk.id)) drawRing(ctx, v.cam, tk);
  const wear = wearOf(tk.wear);
  const { hull, turret } = tankSheets(v.art, wear);
  const fade = WEAR_FADE[wear] ?? 0;
  const p = worldToScreen(v.cam, tk.x, tk.y);
  const hullFrom = hull.tinted(v.scheme.id, v.scheme, fade) ?? undefined;
  const turretFrom = turret.tinted(v.scheme.id, v.scheme, fade) ?? undefined;
  hull.draw(ctx, dirIndex(tk.hull, hull.manifest.dirs), p.x, p.y, v.cam.zoom, hullFrom);
  turret.draw(ctx, dirIndex(tk.turret, turret.manifest.dirs), p.x, p.y, v.cam.zoom, turretFrom);
}

function drawItem(ctx: CanvasRenderingContext2D, v: WorldView, it: Item): void {
  if (it.tank) return drawTank(ctx, v, it.tank);
  const thing = LOOK_TEST_THINGS[it.thing];
  if (!thing) return;
  const p = worldToScreen(v.cam, thing.x, thing.y);
  if (thing.sprite === 'hq') return v.art.hq.draw(ctx, 0, p.x, p.y, v.cam.zoom);
  v.art.props.draw(ctx, frameIndex(v.art.props.manifest, thing.sprite), p.x, p.y, v.cam.zoom);
}

/** A selected tank's wear level, under its ring. */
function drawLabels(ctx: CanvasRenderingContext2D, v: WorldView): void {
  for (const tk of v.tanks) {
    if (!v.selected.has(tk.id) || !visible(v.cam, tk.x, tk.y)) continue;
    const p = worldToScreen(v.cam, tk.x, tk.y);
    const label = WEAR_LABELS[wearOf(tk.wear)];
    const y = p.y + 0.55 * CELL_PX * DEPTH * v.cam.zoom + 16;
    if (label) text(ctx, t(label), p.x, y, { size: 13, align: 'center', color: COLORS.ink, shadow: true });
  }
}

export function drawWorld(ctx: CanvasRenderingContext2D, v: WorldView): void {
  drawGround(ctx, v.art, v.cam);
  v.marks.draw(ctx, v.cam);
  const items: Item[] = [];
  LOOK_TEST_THINGS.forEach((th, i) => {
    if (visible(v.cam, th.x, th.y)) items.push({ y: th.y, thing: i, tank: null });
  });
  for (const tk of v.tanks) if (visible(v.cam, tk.x, tk.y)) items.push({ y: tk.y, thing: -1, tank: tk });
  items.sort((a, b) => a.y - b.y);
  for (const it of items) drawItem(ctx, v, it);
  drawLabels(ctx, v);
}

export interface HudState {
  meter: Meter;
  tanks: number;
  stressOn: boolean;
  time: number;
  ready: boolean;
  scheme: CamoScheme;
  /** The selected tanks' wear level (−1 when none is selected). */
  wear: number;
}

export function drawHud(ctx: CanvasRenderingContext2D, h: HudState): void {
  ctx.fillStyle = 'rgba(6,10,18,0.55)';
  ctx.fillRect(0, 0, 1280, 72);
  text(ctx, t('rts.lab.title'), 20, 34, { size: 20, display: true, color: COLORS.gold, shadow: true });
  text(ctx, h.ready ? t('rts.lab.help') : t('rts.lab.loading'), 20, 58, { size: 14, color: COLORS.ink, shadow: true });
  const m = h.meter;
  const line = t('rts.lab.meter', { fps: m.fps.toFixed(0), upd: m.upd.toFixed(1), draw: m.draw.toFixed(1), n: h.tanks });
  text(ctx, line, 984, 34, { size: 14, align: 'right', color: COLORS.ink, shadow: true });
  const wearLabel = h.wear < 0 ? undefined : WEAR_LABELS[wearOf(h.wear)];
  const buttons: Button[] = [
    { ...BUTTONS.all, label: t('rts.lab.all') },
    { ...BUTTONS.stress, label: h.stressOn ? t('rts.lab.stressOff') : t('rts.lab.stress'), primary: true },
    { ...BUTTONS.camo, label: t('rts.lab.camo', { name: t(h.scheme.label) }) },
    { ...BUTTONS.wear, label: wearLabel ? t('rts.lab.wear', { name: t(wearLabel).toUpperCase() }) : t('rts.lab.wearPick') },
  ];
  for (const b of buttons) drawButton(ctx, b, false, h.time);
}
