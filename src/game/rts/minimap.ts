import { LOGICAL_H, LOGICAL_W } from '../../core/canvas';
import { screenToWorld, type Camera, type Point } from './view';

// The minimap's geometry (doc 142): where it sits on the screen, and turning its points into map cells and back.

export const MINIMAP = { x: 1104, y: 56, w: 168, h: 168 } as const;

export const inMinimap = (p: Point): boolean =>
  p.x >= MINIMAP.x && p.x <= MINIMAP.x + MINIMAP.w && p.y >= MINIMAP.y && p.y <= MINIMAP.y + MINIMAP.h;

export const minimapToWorld = (p: Point, cells: number): Point => ({
  x: ((p.x - MINIMAP.x) / MINIMAP.w) * cells,
  y: ((p.y - MINIMAP.y) / MINIMAP.h) * cells,
});

export const worldToMinimap = (x: number, y: number, cells: number): Point => ({
  x: MINIMAP.x + (x / cells) * MINIMAP.w,
  y: MINIMAP.y + (y / cells) * MINIMAP.h,
});

/** The world rectangle the screen shows. */
export function viewOf(cam: Camera): { x0: number; y0: number; x1: number; y1: number } {
  const a = screenToWorld(cam, 0, 0);
  const b = screenToWorld(cam, LOGICAL_W, LOGICAL_H);
  return { x0: a.x, y0: a.y, x1: b.x, y1: b.y };
}
