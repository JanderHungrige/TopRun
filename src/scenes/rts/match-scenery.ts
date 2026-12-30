import type { WorldLook } from '../../data/rts/art';
import { CLUTTER_SHEET } from '../../data/rts/camp-clutter';
import { BUILDINGS } from '../../data/rts/match-kinds';
import { MAPS } from '../../data/rts/maps';
import { pieceAlpha, type CampLife } from '../../game/rts/camp-life';
import { explored, seesThing } from '../../game/rts/fog';
import type { Building, Match, Target } from '../../game/rts/match';
import type { LandLife } from '../../game/rts/land-life';
import { extractorOn } from '../../game/rts/match-sites';
import { worldToScreen, type Camera } from '../../game/rts/view';
import { patchFrame } from '../../render/rts/building-look';
import { drawPatchArt, drawPropShadow, drawVentArt } from '../../render/rts/draw-building';
import type { ArtView } from '../../render/rts/draw-unit';
import { landItems, type Spot } from '../../render/rts/land-look';
import { drawFoot, FOOT_REACH, ROCK_REACH } from '../../render/rts/footprints';
import { isLine } from '../../render/rts/line-pieces';
import { frameIndex } from '../../render/rts/sheet';
import { drawPatch } from '../../render/rts/standins-patch';
import { drawVent } from '../../render/rts/standins-tech';
import { drawWreck, drawWreckArt, wreckFrame } from '../../render/rts/draw-wreck';
import { thicketItems } from '../../render/rts/thicket-look';

// The match's scenery and what grounds it (docs 127, 151, 157, 224, 242, 243): what stands on the map's blocked areas and
// grows in the open (land-look.ts), the jungle's green, mineral patches, fuel vents and wrecks as y-sorted items with their shadows, and the
// footprints of trodden ground under buildings and rocks.

/** Something drawn in ground-row order, and its shadow for the shadow layer. */
export interface Item {
  y: number;
  draw: () => void;
  shadow?: (g: CanvasRenderingContext2D) => void;
}

/** A rock area's footprint is fainter than a building's. */
const ROCK_FOOT = 0.7;

export function onScreen(cam: Camera, x: number, y: number): boolean {
  const p = worldToScreen(cam, x, y);
  const m = 260 * cam.zoom;
  return p.x > -m && p.x < 1280 + m && p.y > -m && p.y < 720 + m;
}

/** Whether the commander sees a unit or building now (its own always). */
export const shown = (m: Match, t: Target): boolean => t.side === 0 || seesThing(m, 0, t);

/** The buildings to draw: those seen now, and enemy buildings out of sight as the commander remembers them. */
export function drawnBuildings(m: Match, cam: Camera): Building[] {
  const remembered = m.fog ? [...m.memory[0].values()].filter((c) => !m.buildings.some((b) => b.id === c.id && shown(m, b))) : [];
  return [...m.buildings.filter((x) => shown(m, x)), ...remembered].filter((b) => onScreen(cam, b.x, b.y));
}

export function scenery(ctx: CanvasRenderingContext2D, m: Match, a: ArtView, land: LandLife, units: readonly Spot[], out: Item[]): void {
  const cam = a.cam;
  landItems(ctx, a, land, m.cells, units, out);
  for (const p of m.patches) {
    if (!onScreen(cam, p.x, p.y)) continue;
    const shadow = (g: CanvasRenderingContext2D): void => drawPropShadow(g, a, a.world.resources, patchFrame(p.amount, p.start), p.x, p.y);
    out.push({ y: p.y + 0.4, draw: () => void (drawPatchArt(ctx, a, p) || drawPatch(ctx, cam, p)), shadow });
  }
  for (const vt of m.vents) {
    if (!onScreen(cam, vt.x, vt.y)) continue;
    const pumped = extractorOn(m, vt)?.done === true;
    const shadow = pumped ? undefined : (g: CanvasRenderingContext2D): void => drawPropShadow(g, a, a.world.resources, 'vent', vt.x, vt.y);
    out.push({ y: vt.cy, draw: () => void (drawVentArt(ctx, a, vt, pumped) || drawVent(ctx, cam, vt, m.time)), shadow });
  }
  for (const w of m.wrecks) {
    if (!onScreen(cam, w.x, w.y) || (m.fog && !explored(m, 0, w.x, w.y))) continue;
    const shadow = (g: CanvasRenderingContext2D): void => drawPropShadow(g, a, a.world.wrecks, wreckFrame(w), w.x, w.y);
    out.push({ y: w.y - 0.2, draw: () => void (drawWreckArt(ctx, a, w) || drawWreck(ctx, cam, w)), shadow });
  }
  thicketItems(ctx, m, a, land.trees, units, out);
}

/** The camp's clutter (doc 239): each piece fades in and out, its shadow stands while it does. */
export function campItems(ctx: CanvasRenderingContext2D, camp: CampLife, time: number, a: ArtView, out: Item[]): void {
  const sheet = a.store.ready(CLUTTER_SHEET);
  if (!sheet) return;
  for (const p of camp.pieces) {
    const alpha = pieceAlpha(p, time);
    if (alpha <= 0 || !onScreen(a.cam, p.x, p.y)) continue;
    const draw = (): void => {
      const g = worldToScreen(a.cam, p.x, p.y);
      ctx.globalAlpha = alpha;
      sheet.draw(ctx, frameIndex(sheet.manifest, p.kind), g.x, g.y, a.cam.zoom);
      ctx.globalAlpha = 1;
    };
    out.push({ y: p.y, draw, shadow: alpha > 0.5 ? (g) => drawPropShadow(g, a, CLUTTER_SHEET, p.kind, p.x, p.y) : undefined });
  }
}

/** Trodden ground under the buildings drawn and the rock areas (doc 151), over the ground and under its marks. */
export function drawFootprints(ctx: CanvasRenderingContext2D, cam: Camera, m: Match, buildings: readonly Building[], look: WorldLook): void {
  for (const b of buildings) {
    if (!isLine(b.kind) && BUILDINGS[b.kind].solid) drawFoot(ctx, cam, b.cx, b.cy, b.size, b.size, FOOT_REACH, look);
  }
  for (const [x0, y0, x1, y1] of MAPS[m.map].rocks) {
    if (onScreen(cam, (x0 + x1) / 2, (y0 + y1) / 2)) drawFoot(ctx, cam, x0, y0, x1 - x0 + 1, y1 - y0 + 1, ROCK_REACH, look, ROCK_FOOT);
  }
}
