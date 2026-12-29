import { hasSheet } from '../../data/rts/art';
import type { Match } from '../../game/rts/match';
import { GROUND_KINDS, type Ground, type GroundKind } from '../../game/rts/terrain-types';
import { CELL_PX, DEPTH, worldToScreen, type Camera } from '../../game/rts/view';
import { drawBridges } from './bridge-look';
import type { SheetStore } from './sheet-store';

// The height terrain's look (doc 186): the plateaus' tops a shade lighter than the low ground, then the map's terrain
// sheet — cliffs, ramps, canyons, rivers and fords rendered in Blender, in chunks of 8 × 8 cells whose frames are named
// "cx,cy" with their anchor at the chunk's north-west corner — and the bridges over it. Until the sheet has arrived (or
// for a map without one) each feature cell is drawn in plain colours, so the ground's rules are always visible.

const CHUNK = 8;
/** How much lighter a plateau's top is drawn, a level. */
const TOP_LIGHT = 0.11; // 0.07 read too faintly on the dunes (2026-12-29)

export const terrainSheet = (m: Match): string | null => {
  const id = `terrain/${m.map}`; // its own set: a match loads only its map's sheet (doc 186)
  return hasSheet(id) ? id : null;
};

interface Run {
  x0: number;
  x1: number;
  y: number;
  level: number;
}

const runCache = new WeakMap<Ground, Run[]>();

/** The open plateau-top cells as runs along each row (computed once a match). */
function topRuns(g: Ground, n: number): Run[] {
  const have = runCache.get(g);
  if (have) return have;
  const out: Run[] = [];
  for (let y = 0; y < n; y++) {
    let x = 0;
    while (x < n) {
      const lv = g.level[y * n + x] ?? 0;
      if (lv === 0 || g.kind[y * n + x] !== 0) {
        x++;
        continue;
      }
      const x0 = x;
      while (x < n && g.level[y * n + x] === lv && g.kind[y * n + x] === 0) x++;
      out.push({ x0, x1: x, y, level: lv });
    }
  }
  runCache.set(g, out);
  return out;
}

function drawTops(ctx: CanvasRenderingContext2D, m: Match, cam: Camera): void {
  const s = CELL_PX * cam.zoom;
  for (const r of topRuns(m.ground, m.cells)) {
    const p = worldToScreen(cam, r.x0, r.y);
    if (p.y > 720 || p.y + s * DEPTH < 0) continue;
    ctx.fillStyle = `rgba(255,238,205,${TOP_LIGHT * r.level})`;
    ctx.fillRect(p.x, p.y, (r.x1 - r.x0) * s, s * DEPTH + 0.5);
  }
}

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

/** Each drawn chunk of the sheet: its frame and the screen point of its corner. */
function eachChunk(sheetFrames: readonly { name?: string }[], cam: Camera, fn: (i: number, x: number, y: number) => void): void {
  sheetFrames.forEach((f, i) => {
    const c = chunkOf(f.name);
    if (!c || !chunkShown(cam, c[0], c[1])) return;
    const p = worldToScreen(cam, c[0], c[1]);
    fn(i, p.x, p.y);
  });
}

const PLAIN: Partial<Record<GroundKind, string>> = {
  cliff: 'rgba(92,58,32,0.9)', ramp: 'rgba(196,150,96,0.55)', canyon: 'rgba(48,30,18,0.92)', river: 'rgba(52,70,62,0.92)',
  ford: 'rgba(120,112,92,0.85)', bridge: 'rgba(48,30,18,0.92)',
};

/** The stand-in: every feature cell a plain colour. */
function drawPlain(ctx: CanvasRenderingContext2D, m: Match, cam: Camera): void {
  const s = CELL_PX * cam.zoom;
  const n = m.cells;
  for (let i = 0; i < n * n; i++) {
    const fill = PLAIN[GROUND_KINDS[m.ground.kind[i] ?? 0] ?? 'open'];
    if (!fill) continue;
    const p = worldToScreen(cam, i % n, Math.floor(i / n));
    if (p.x < -s || p.x > 1280 || p.y < -s || p.y > 720) continue;
    ctx.fillStyle = fill;
    ctx.fillRect(p.x, p.y, s + 0.5, s * DEPTH + 0.5);
  }
}

/** The terrain over the ground: lighter tops, the cliffs and water, then the bridges. */
export function drawTerrain(ctx: CanvasRenderingContext2D, store: SheetStore, m: Match, cam: Camera): void {
  if (!m.ground.kind.some((k) => k !== 0)) return;
  drawTops(ctx, m, cam);
  const id = terrainSheet(m);
  const sheet = id ? store.ready(id) : null;
  if (sheet) eachChunk(sheet.manifest.frames, cam, (i, x, y) => sheet.draw(ctx, i, x, y, cam.zoom));
  else drawPlain(ctx, m, cam);
  drawBridges(ctx, store, m, cam);
}

/** The terrain's shadows, into the match's shadow layer. */
export function drawTerrainShadow(g: CanvasRenderingContext2D, store: SheetStore, m: Match, cam: Camera): void {
  const id = terrainSheet(m);
  const sheet = id ? store.ready(id) : null;
  if (sheet) eachChunk(sheet.manifest.frames, cam, (i, x, y) => sheet.drawShadow(g, i, x, y, cam.zoom));
}
