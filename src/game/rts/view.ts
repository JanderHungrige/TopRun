import { LOGICAL_H, LOGICAL_W } from '../../core/canvas';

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
