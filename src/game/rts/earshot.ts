import { worldToScreen, type Camera } from './view';

// Where a sound on the field is heard from (doc 233): full on the screen, quieter beyond its edge and when zoomed out,
// left and right as it lies. Pure.

/** Logical px beyond the screen's edge at which a sound is gone. */
export const EARSHOT = 1100;
const [W, H] = [1280, 720];

export interface Heard { volume: number; pan: number }

/** How a sound at a world point is heard; null out of earshot. */
export function heardAt(cam: Camera, x: number, y: number): Heard | null {
  const p = worldToScreen(cam, x, y);
  const out = Math.hypot(Math.max(0, -p.x, p.x - W), Math.max(0, -p.y, p.y - H));
  if (out >= EARSHOT) return null;
  const pan = Math.max(-0.8, Math.min(0.8, (p.x - W / 2) / W * 1.4));
  return { volume: (1 - out / EARSHOT) * (0.6 + 0.4 * Math.min(1, cam.zoom)), pan };
}
