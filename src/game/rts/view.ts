import { LOGICAL_H, LOGICAL_W } from '../../core/canvas';
import { mainKind } from '../../data/rts/families';
import type { Match } from './match';

// The strategy campaign's angled view (docs 121, 122): an orthographic camera looking north and down at 40°. A cell is
// 64 logical px wide at zoom 1 and 64 × sin 40° deep. World points are (x east, y south) in cells.

export const CELL_PX = 64;
export const PITCH_DEG = 40;
export const DEPTH = Math.sin((PITCH_DEG * Math.PI) / 180);
export const ZOOM_MIN = 0.5;
export const ZOOM_MAX = 2;

export interface Camera {
  /** The world point at the middle of the screen. */
  x: number;
  y: number;
  zoom: number;
}

export interface Point {
  x: number;
  y: number;
}

export function worldToScreen(cam: Camera, x: number, y: number): Point {
  const s = CELL_PX * cam.zoom;
  return { x: (x - cam.x) * s + LOGICAL_W / 2, y: (y - cam.y) * s * DEPTH + LOGICAL_H / 2 };
}

export function screenToWorld(cam: Camera, sx: number, sy: number): Point {
  const s = CELL_PX * cam.zoom;
  return { x: (sx - LOGICAL_W / 2) / s + cam.x, y: (sy - LOGICAL_H / 2) / (s * DEPTH) + cam.y };
}

/** Keeps the middle of the screen over the map, so an edge never leaves more than half a screen empty. */
export function clampCamera(cam: Camera, cells: number): Camera {
  const clamp = (v: number): number => Math.min(cells, Math.max(0, v));
  return { x: clamp(cam.x), y: clamp(cam.y), zoom: Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, cam.zoom)) };
}

/** Zooms by `factor`, keeping the world point under screen (sx, sy) where it is. */
export function zoomAt(cam: Camera, factor: number, sx: number, sy: number): Camera {
  const zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, cam.zoom * factor));
  const before = screenToWorld(cam, sx, sy);
  const after = screenToWorld({ ...cam, zoom }, sx, sy);
  return { x: cam.x + before.x - after.x, y: cam.y + before.y - after.y, zoom };
}

/** Moves the view so the ground follows a finger dragged by (dx, dy) logical px. */
export function panBy(cam: Camera, dx: number, dy: number): Camera {
  const s = CELL_PX * cam.zoom;
  return { ...cam, x: cam.x - dx / s, y: cam.y - dy / (s * DEPTH) };
}

/** Where a match's camera starts: on the commander's HQ, a little south of it so the base fills the view — wherever the
 * map puts the base (docs 127, 225); the south-west if there is none. The view stays on the map (no ground beyond its
 * edge), where the map is larger than the view. */
export function startCamera(m: Match): Camera {
  const hq = m.buildings.find((b) => b.side === 0 && b.kind === mainKind(m, 0));
  const at = hq ? { x: hq.x, y: hq.y + 3 } : { x: 11, y: 50 };
  const [hw, hh] = [LOGICAL_W / 2 / CELL_PX, LOGICAL_H / 2 / (CELL_PX * DEPTH)];
  const inside = (v: number, half: number): number => (m.cells > 2 * half ? Math.min(m.cells - half, Math.max(half, v)) : v);
  return clampCamera({ x: inside(at.x, hw), y: inside(at.y, hh), zoom: 1 }, m.cells);
}
