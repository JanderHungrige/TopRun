import { hasSheet, worldOf } from '../../data/rts/art';
import { RIM } from '../../data/rts/rims';
import type { Match } from '../../game/rts/match';
import { inMap, type Rim } from '../../game/rts/rim';
import { GROUND_KINDS, type GroundKind } from '../../game/rts/terrain-types';
import { CELL_PX, DEPTH, worldToScreen, type Camera } from '../../game/rts/view';
import { drawBridges } from './bridge-look';
import type { Point } from './sheet';
import type { SheetStore } from './sheet-store';
import { drawTops } from './tops-layer';

// The height terrain's look (doc 186): the plateaus' tops a shade lighter than the low ground, then the map's terrain
// sheet — cliffs, ramps, canyons, rivers and fords rendered in Blender, in chunks of 8 × 8 cells whose frames are named
// "cx,cy" with their anchor at the chunk's north-west corner — and the bridges over it. Until the sheet has arrived (or
// for a map without one) each feature cell is drawn in plain colours, so the ground's rules are always visible. The land
// beyond the map's edge (doc 254) has a sheet of its own, `terrain/<map>_rim`.

const CHUNK = 8;

export const terrainSheet = (m: Match): string | null => {
  const id = `terrain/${m.map}`; // its own set: a match loads only its map's sheet (doc 186)
  return hasSheet(id) ? id : null;
};

/** The sheet of the land beyond the map's edge. */
export const rimSheet = (m: Match): string | null => {
  const id = `terrain/${m.map}_rim`;
  return hasSheet(id) ? id : null;
};

const chunkOf = (name: string | undefined): [number, number] | null => {
  const parts = (name ?? '').split(',').map(Number);
  const [cx, cy] = parts;
  return parts.length === 2 && cx !== undefined && cy !== undefined && Number.isFinite(cx) && Number.isFinite(cy) ? [cx, cy] : null;
};

/** Whether a chunk's box shows on the screen. */
function chunkShown(cam: Camera, cx: number, cy: number): boolean {
  const a = worldToScreen(cam, cx, cy);
  const b = worldToScreen(cam, cx + CHUNK, cy + CHUNK);
  return b.x > 0 && a.x < 1280 && b.y > 0 && a.y < 720;
}

/** Each drawn chunk of the sheet: its frame, the screen point of its corner and that of the next one's. */
function eachChunk(sheetFrames: readonly { name?: string }[], cam: Camera, fn: (i: number, at: Point, next: Point) => void): void {
  sheetFrames.forEach((f, i) => {
    const c = chunkOf(f.name);
    if (!c || !chunkShown(cam, c[0], c[1])) return;
    fn(i, worldToScreen(cam, c[0], c[1]), worldToScreen(cam, c[0] + CHUNK, c[1] + CHUNK));
  });
}

const PLAIN: Partial<Record<GroundKind, string>> = {
  cliff: 'rgba(92,58,32,0.9)', ramp: 'rgba(196,150,96,0.55)', canyon: 'rgba(48,30,18,0.92)', river: 'rgba(52,70,62,0.92)',
  ford: 'rgba(120,112,92,0.85)', bridge: 'rgba(48,30,18,0.92)',
};

/** The stand-in: every feature cell of an n x n grid that begins at cell (off, off) a plain colour. */
function drawPlain(ctx: CanvasRenderingContext2D, kind: Uint8Array, n: number, off: number, cam: Camera, only: (x: number, y: number) => boolean): void {
  const s = CELL_PX * cam.zoom;
  for (let i = 0; i < n * n; i++) {
    const fill = PLAIN[GROUND_KINDS[kind[i] ?? 0] ?? 'open'];
    const [x, y] = [(i % n) + off, Math.floor(i / n) + off];
    if (!fill || !only(x, y)) continue;
    const p = worldToScreen(cam, x, y);
    if (p.x < -s || p.x > 1280 || p.y < -s || p.y > 720) continue;
    ctx.fillStyle = fill;
    ctx.fillRect(p.x, p.y, s + 0.5, s * DEPTH + 0.5);
  }
}

/** A terrain sheet's chunks on screen; false while it loads. */
function drawChunks(ctx: CanvasRenderingContext2D, store: SheetStore, id: string | null, cam: Camera, shadow = false): boolean {
  const sheet = id ? store.ready(id) : null;
  if (sheet) eachChunk(sheet.manifest.frames, cam, (i, at, next) => sheet.drawTile(ctx, i, at, next, cam.zoom, shadow));
  return sheet !== null;
}

/** The terrain over the ground, the map's and its rim's: lighter tops, the cliffs and water, then the bridges. */
export function drawTerrain(ctx: CanvasRenderingContext2D, store: SheetStore, m: Match, cam: Camera, rim: Rim): void {
  drawTops(ctx, m.ground, m.cells, cam, rim, worldOf(m.map));
  if (!drawChunks(ctx, store, rimSheet(m), cam)) drawPlain(ctx, rim.kind, rim.size, -RIM, cam, (x, y) => !inMap(m.cells, x, y));
  if (!drawChunks(ctx, store, terrainSheet(m), cam)) drawPlain(ctx, m.ground.kind, m.cells, 0, cam, () => true);
  drawBridges(ctx, store, m, cam);
}

/** The terrain's shadows, into the match's shadow layer. */
export function drawTerrainShadow(g: CanvasRenderingContext2D, store: SheetStore, m: Match, cam: Camera): void {
  for (const id of [rimSheet(m), terrainSheet(m)]) drawChunks(g, store, id, cam, true);
}
