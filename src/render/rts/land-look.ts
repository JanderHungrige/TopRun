import { plantAlpha, wind, type LandLife } from '../../game/rts/land-life';
import { leanOf } from '../../game/rts/gusts';
import { DEPTH, worldToScreen, type Camera } from '../../game/rts/view';
import type { ArtView } from './draw-unit';
import { frameIndex, type Sheet } from './sheet';

// The land's look (docs 242–244): the flat pieces under everything, then what stands on the blocked areas and grows in
// the open as items of the ground order. Plants lean with the wind about their foot; a tree turns see-through while a
// unit the commander can see is behind it.

/** Something drawn in ground-row order (the scenery's item). */
export interface LandItem {
  y: number;
  draw: () => void;
  shadow?: (g: CanvasRenderingContext2D) => void;
}

/** A unit's ground point, where it is drawn. */
export interface Spot {
  x: number;
  y: number;
}

/** How far the wind bends things: grass and bushes, trees (shear, screen px a px of height). */
export const SWAY = { bush: 0.055, tree: 0.016 } as const;
/** A tree's crown over a unit: this much is left of it. */
const SEE_THROUGH = 0.38;

function onScreen(cam: Camera, x: number, y: number, reach: number): boolean {
  const p = worldToScreen(cam, x, y);
  const m = reach * cam.zoom;
  return p.x > -m && p.x < 1280 + m && p.y > -m && p.y < 720 + m;
}

/** Draws frame `i` leaning by `lean` about its foot at screen (x, y). */
export function drawLeaning(ctx: CanvasRenderingContext2D, sheet: Sheet, i: number, x: number, y: number, zoom: number, lean: number): void {
  if (lean === 0) return sheet.draw(ctx, i, x, y, zoom);
  ctx.transform(1, 0, -lean, 1, lean * y, 0);
  sheet.draw(ctx, i, x, y, zoom);
  ctx.transform(1, 0, lean, 1, -lean * y, 0);
}

/** How much of a tree shows with these units about: less, the deeper one stands behind its crown. */
export function crownAlpha(sheet: Sheet, i: number, x: number, y: number, size: number, units: readonly Spot[]): number {
  const f = sheet.manifest.frames[i];
  if (!f) return 1;
  const px = sheet.manifest.pxPerCell / size;
  const [half, high] = [(f.w / px) * 0.42, f.ay / px / DEPTH];
  let hid = 0;
  for (const u of units) {
    const side = half - Math.abs(u.x - x);
    const back = Math.min(y - u.y, u.y - (y - high));
    if (side > 0 && back > 0) hid = Math.max(hid, Math.min(1, side / 0.3, back / 0.3));
  }
  return 1 - (1 - SEE_THROUGH) * hid;
}

/** The flat pieces, over the ground tile and under everything else. */
export function drawLandPieces(ctx: CanvasRenderingContext2D, a: ArtView, l: LandLife): void {
  const sheet = a.store.ready(a.world.land);
  if (!sheet) return;
  for (const p of l.pieces) {
    if (!onScreen(a.cam, p.x, p.y, 200)) continue;
    const g = worldToScreen(a.cam, p.x, p.y);
    sheet.draw(ctx, frameIndex(sheet.manifest, p.frame), g.x, g.y, a.cam.zoom);
  }
}

export interface Standing {
  sheet: Sheet;
  frame: string;
  x: number;
  y: number;
  size: number;
  sway: number;
  alpha: number;
}

/** A standing picture as an item with its shadow. */
export function standingItem(ctx: CanvasRenderingContext2D, a: ArtView, s: Standing): LandItem | null {
  const i = frameIndex(s.sheet.manifest, s.frame);
  if (i < 0 || s.alpha <= 0) return null;
  const zoom = a.cam.zoom * s.size;
  const draw = (): void => {
    const g = worldToScreen(a.cam, s.x, s.y);
    ctx.globalAlpha = s.alpha;
    drawLeaning(ctx, s.sheet, i, g.x, g.y, zoom, a.store.still ? 0 : s.sway * (a.blow ? leanOf(a.blow, a.time, s.x, s.y) : wind(a.time, s.x, s.y)));
    ctx.globalAlpha = 1;
  };
  const shadow = (g: CanvasRenderingContext2D): void => {
    const p = worldToScreen(a.cam, s.x, s.y);
    s.sheet.drawShadow(g, i, p.x, p.y, zoom);
  };
  return { y: s.y, draw, shadow };
}

/** What stands on the land beyond the map's edge (doc 254). */
function beyondItems(ctx: CanvasRenderingContext2D, a: ArtView, l: LandLife, units: readonly Spot[], out: LandItem[]): void {
  const sheets = { props: a.store.ready(a.world.props), plants: a.store.ready(a.world.plants), trees: a.world.trees ? a.store.ready(a.world.trees) : null };
  for (const b of l.beyond) {
    const sheet = sheets[b.sheet];
    if (!sheet || !onScreen(a.cam, b.x, b.y, b.sheet === 'plants' ? 120 : 300)) continue;
    const tree = b.sheet === 'trees';
    const alpha = tree ? crownAlpha(sheet, frameIndex(sheet.manifest, b.frame), b.x, b.y, b.size, units) : 1;
    const it = standingItem(ctx, a, { ...b, sheet, sway: tree ? SWAY.tree : b.sheet === 'plants' ? SWAY.bush : 0, alpha });
    if (it) out.push(it);
  }
}

/** What stands on the blocked areas and grows in the open. */
export function landItems(ctx: CanvasRenderingContext2D, a: ArtView, l: LandLife, cells: number, units: readonly Spot[], out: LandItem[]): void {
  const [props, plants, trees] = [a.store.ready(a.world.props), a.store.ready(a.world.plants), a.world.trees ? a.store.ready(a.world.trees) : null];
  beyondItems(ctx, a, l, units, out);
  const add = (it: LandItem | null): void => void (it && out.push(it));
  for (const s of l.stands) {
    const sheet = s.sheet === 'trees' ? trees : props;
    if (!sheet || !onScreen(a.cam, s.x, s.y, 300)) continue;
    const tree = s.sheet === 'trees';
    const alpha = tree ? crownAlpha(sheet, frameIndex(sheet.manifest, s.frame), s.x, s.y, 1, units) : 1;
    add(standingItem(ctx, a, { sheet, frame: s.frame, x: s.x, y: s.y, size: 1, sway: tree ? SWAY.tree : 0, alpha }));
  }
  if (!plants) return;
  for (const [i, p] of l.small) {
    if (i < 0 || i >= cells * cells || !onScreen(a.cam, p.x, p.y, 120)) continue;
    add(standingItem(ctx, a, { sheet: plants, frame: p.frame, x: p.x, y: p.y, size: p.size, sway: p.tall ? SWAY.tree : SWAY.bush, alpha: plantAlpha(l, i, a.time) }));
  }
}
