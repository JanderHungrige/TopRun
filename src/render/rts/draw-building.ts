import { BUILDING_ART, MAP_ART } from '../../data/rts/art';
import { lightBuilding, livingBuilding } from '../../data/rts/families';
import { BUILDINGS } from '../../data/rts/match-kinds';
import { dirIndex } from '../../game/rts/facing';
import type { Building, Patch, Vent } from '../../game/rts/match';
import { CELL_PX, worldToScreen } from '../../game/rts/view';
import { plainName, variantName, variantOf, variantsOf } from './art-variant';
import { buildingLook, patchFrame } from './building-look';
import { drawBurning, drawPulse } from './burning';
import type { ArtView } from './draw-unit';
import { gateOpen, isLine, lineFrames, STEP, type Dir, type LineKind, type Neighbours, type Walker } from './line-pieces';
import { frameIndex, type Sheet } from './sheet';
import { buildingHeight, scaffold } from './standins';
import { drawSteam } from './standins-tech';
import { drawLightWork, drawSparks } from './steward-look';

// A building from its Blender sheet (doc 145): the commander's site as a blueprint filling up from the ground, the
// Swarm's growth swelling, the Stewards' light work over theirs (doc 166), the damaged frame, fire, ooze or sparks, a
// defence's gun turned to its aim, and line cells from their pieces. Returns false while a sheet is still loading, and the caller draws the stand-in. Shadow passes go into
// the match's shadow layer (doc 151); lines cast theirs in code (line-shadows.ts). Sandbags, trenches and bunkers show
// the look variant of their cell (docs 180–182), falling back to the plain frame.

/** A frame by name, else its plain twin (a sheet rendered before its variants), else -1. */
function variantFrame(sheet: Sheet, name: string): number {
  const i = frameIndex(sheet.manifest, name);
  return i >= 0 ? i : frameIndex(sheet.manifest, plainName(name));
}

/** A building's frame index for its look, in the variant of its cell. */
function lookFrame(sheet: Sheet, b: Building, frame: string): number {
  return Math.max(0, variantFrame(sheet, variantName(frame, variantOf(b.cx, b.cy, variantsOf(b.kind)))));
}

/** The line cells of the map by cell, so a piece knows its neighbours. */
export type LineGrid = ReadonlyMap<number, LineKind>;

export function lineGrid(buildings: readonly Building[], cells: number): LineGrid {
  const out = new Map<number, LineKind>();
  for (const b of buildings) if (isLine(b.kind)) out.set(b.cy * cells + b.cx, b.kind);
  return out;
}

export function neighbours(grid: LineGrid, cells: number, cx: number, cy: number): Neighbours {
  const out: Neighbours = {};
  for (const d of ['n', 'e', 's', 'w'] as const satisfies readonly Dir[]) {
    const [dx, dy] = STEP[d];
    const k = grid.get((cy + dy) * cells + cx + dx);
    if (k && cx + dx >= 0 && cx + dx < cells) out[d] = k;
  }
  return out;
}

function blueprint(g: CanvasRenderingContext2D, w: number, h: number): void {
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = 'rgba(90,180,255,0.72)';
  g.fillRect(0, 0, w, h);
}

/** A commander's site: the finished render faint and blue, the built part solid from the ground up. */
function drawSite(ctx: CanvasRenderingContext2D, v: ArtView, sheet: Sheet, i: number, b: Building, p: number): void {
  const g = worldToScreen(v.cam, b.x, b.y);
  const f = sheet.manifest.frames[i];
  const print = sheet.frameVariant(`blueprint${i}`, i, blueprint);
  if (!f) return;
  const s = (CELL_PX * v.cam.zoom) / sheet.manifest.pxPerCell;
  const [top, left, w, h] = [g.y - f.ay * s, g.x - f.ax * s, f.w * s, f.h * s];
  const cut = top + h * (1 - p);
  ctx.save();
  const base = ctx.globalAlpha; // a camo net is drawn see-through (doc 183)
  ctx.globalAlpha = base * 0.55;
  if (print) sheet.drawVariant(ctx, print, i, g.x, g.y, v.cam.zoom);
  ctx.globalAlpha = base;
  ctx.beginPath();
  ctx.rect(left, cut, w, top + h - cut);
  ctx.clip();
  sheet.draw(ctx, i, g.x, g.y, v.cam.zoom);
  ctx.restore();
  const half = (b.size * CELL_PX * v.cam.zoom) / 2;
  ctx.strokeStyle = 'rgba(170,230,255,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(g.x - half, cut);
  ctx.lineTo(g.x + half, cut);
  ctx.stroke();
  const a = worldToScreen(v.cam, b.cx, b.cy);
  const z = worldToScreen(v.cam, b.cx + b.size, b.cy + b.size);
  scaffold(ctx, a.x, a.y - buildingHeight(b, v.cam), z.x, z.y, p);
}

function drawLine(ctx: CanvasRenderingContext2D, v: ArtView, sheet: Sheet, b: Building, kind: LineKind, nb: Neighbours,
  walkers: readonly Walker[]): void {
  const g = worldToScreen(v.cam, b.x, b.y);
  const damaged = b.done && b.hp < BUILDINGS[kind].hp * 0.5;
  const open = kind === 'gate' && gateOpen(b.x, b.y, walkers);
  ctx.save();
  if (!b.done) ctx.globalAlpha = 0.3 + 0.7 * b.progress;
  for (const name of lineFrames(kind, nb, damaged, open, variantOf(b.cx, b.cy, variantsOf(kind)))) {
    const i = variantFrame(sheet, name);
    if (i >= 0) sheet.draw(ctx, i, g.x, g.y, v.cam.zoom);
  }
  ctx.restore();
}

export interface BuildingScene {
  grid: LineGrid;
  cells: number;
  walkers: readonly Walker[];
}

/** Draws a building; false if its sheets are not in yet. */
export function drawBuildingArt(ctx: CanvasRenderingContext2D, v: ArtView, b: Building, sc: BuildingScene): boolean {
  const art = BUILDING_ART[b.kind];
  const sheet = v.store.ready(art.sheet);
  const gun = art.gun ? v.store.ready(art.gun) : null;
  if (!sheet || (art.gun && !gun)) return false;
  if (isLine(b.kind)) {
    drawLine(ctx, v, sheet, b, b.kind, neighbours(sc.grid, sc.cells, b.cx, b.cy), sc.walkers);
    return true;
  }
  const look = buildingLook(b, BUILDINGS[b.kind].hp);
  const i = lookFrame(sheet, b, look.frame);
  if (look.site !== null) {
    drawSite(ctx, v, sheet, i, b, look.site);
    return true;
  }
  const g = worldToScreen(v.cam, b.x, b.y);
  ctx.save();
  ctx.globalAlpha *= look.fade;
  sheet.draw(ctx, i, g.x, g.y, v.cam.zoom * look.grow);
  ctx.restore();
  if (gun) gun.draw(ctx, dirIndex(b.aim, gun.manifest.dirs), g.x, g.y, v.cam.zoom);
  const width = b.size * CELL_PX * v.cam.zoom;
  const height = buildingHeight(b, v.cam);
  if (livingBuilding(b.kind)) drawPulse(ctx, b.id, g.x, g.y, width * look.grow, height * look.grow, v.time);
  if (lightBuilding(b.kind)) drawLightWork(ctx, b, look, g.x, g.y, CELL_PX * v.cam.zoom, height, v.time);
  if (look.burning === 'sparks') drawSparks(ctx, b.id, g.x, g.y, width * 0.8, height, v.time);
  else if (look.burning) drawBurning(ctx, look.burning, b.id, g.x, g.y, width * 0.8, height, v.time);
  return true;
}

/** A mineral patch from the desert's resource sheet, by what is left; false while it loads. */
export function drawPatchArt(ctx: CanvasRenderingContext2D, v: ArtView, p: Patch): boolean {
  const sheet = v.store.ready(MAP_ART.resources);
  if (!sheet) return false;
  const name = patchFrame(p.amount, p.start);
  const g = worldToScreen(v.cam, p.x, p.y);
  sheet.draw(ctx, Math.max(0, frameIndex(sheet.manifest, name)), g.x, g.y, v.cam.zoom);
  return true;
}

/** A fuel vent from the resource sheet, with the code-drawn steam over it; false while it loads. Under a finished pump
 * only the steam shows: the pump's render stands on the vent (doc 148). */
export function drawVentArt(ctx: CanvasRenderingContext2D, v: ArtView, vent: Vent, pumped: boolean): boolean {
  const sheet = v.store.ready(MAP_ART.resources);
  if (!sheet) return false;
  const g = worldToScreen(v.cam, vent.x, vent.y);
  if (!pumped) sheet.draw(ctx, Math.max(0, frameIndex(sheet.manifest, 'vent')), g.x, g.y, v.cam.zoom);
  drawSteam(ctx, v.cam, vent, v.time);
  return true;
}

/** A building's shadows into the shadow layer `g` (doc 151): its sheet's shadow pass (fading in with a site or the
 * Swarm's growth) and its gun's. Lines have none here. */
export function drawBuildingShadow(g: CanvasRenderingContext2D, v: ArtView, b: Building): void {
  const art = BUILDING_ART[b.kind];
  const sheet = isLine(b.kind) ? null : v.store.ready(art.sheet);
  if (!sheet?.hasShadow) return;
  const look = buildingLook(b, BUILDINGS[b.kind].hp);
  const p = worldToScreen(v.cam, b.x, b.y);
  g.globalAlpha = look.site ?? look.fade;
  sheet.drawShadow(g, lookFrame(sheet, b, look.frame), p.x, p.y, v.cam.zoom * look.grow);
  g.globalAlpha = 1;
  const gun = art.gun && look.site === null ? v.store.ready(art.gun) : null;
  if (gun) gun.drawShadow(g, dirIndex(b.aim, gun.manifest.dirs), p.x, p.y, v.cam.zoom);
}

/** A still picture's shadow (a rock, a patch, a vent) into the shadow layer, by frame name. */
export function drawPropShadow(g: CanvasRenderingContext2D, v: ArtView, id: string, name: string, x: number, y: number, scale = 1): void {
  const sheet = v.store.ready(id);
  const i = sheet ? frameIndex(sheet.manifest, name) : -1;
  if (!sheet || i < 0) return;
  const p = worldToScreen(v.cam, x, y);
  sheet.drawShadow(g, i, p.x, p.y, v.cam.zoom * scale);
}
