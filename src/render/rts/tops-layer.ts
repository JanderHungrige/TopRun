import { KIND } from '../../game/rts/terrain';
import type { Ground } from '../../game/rts/terrain-types';
import { CELL_PX, DEPTH, worldToScreen, type Camera } from '../../game/rts/view';
import { GREEN } from '../../game/rts/thickets';
import { maskPicture, softMask } from './soft-mask';

// Light and shade over whole areas (docs 186, 241, 242): a plateau's top a shade lighter than the low ground, a level;
// the ground under the green darker. Cliffs and thickets wander between the cells, so neither stops at a cell's edge:
// both are soft pictures laid over the map.

/** How much lighter a plateau's top is drawn, a level. */
const TOP_LIGHT = 0.11; // 0.07 read too faintly on the dunes (2026-12-29)
const LIGHT: readonly [number, number, number] = [255, 238, 205];
/** How much of its level a cliff or ramp cell has. */
const EDGE = 0.45;
/** The green's floor: its shade and how strong it is. */
const FLOOR: readonly [number, number, number] = [14, 26, 12];
const FLOOR_SHADE = 0.5;

/** The light a picture pixel gets, in levels. */
export function topLight(g: Ground, n: number): Float32Array {
  return softMask(n, (i) => {
    const level = g.level[i] ?? 0;
    return level === 0 ? 0 : g.kind[i] === KIND.open ? level : level - 1 + EDGE;
  });
}

const lights = new WeakMap<Ground, HTMLCanvasElement | null>();

function light(g: Ground, n: number): HTMLCanvasElement | null {
  const have = lights.get(g);
  if (have !== undefined) return have;
  const c = g.level.some((l) => l > 0) ? maskPicture(n, topLight(g, n), LIGHT, TOP_LIGHT) : null;
  lights.set(g, c);
  return c;
}

const floors = new WeakMap<Ground, { green: number; picture: HTMLCanvasElement | null }>();

/** The green's shade, painted anew when a fire has taken some of it. */
function floor(g: Ground, n: number): HTMLCanvasElement | null {
  let green = 0;
  for (const b of g.brush) if (b === GREEN) green++;
  const have = floors.get(g);
  if (have?.green === green) return have.picture;
  if (have?.picture) have.picture.width = 0;
  const picture = green > 0 ? maskPicture(n, softMask(n, (i) => (g.brush[i] === GREEN ? 1 : 0)), FLOOR, FLOOR_SHADE) : null;
  floors.set(g, { green, picture });
  return picture;
}

/** Lays the light and the shade over the map. */
export function drawTops(ctx: CanvasRenderingContext2D, g: Ground, n: number, cam: Camera): void {
  const s = CELL_PX * cam.zoom;
  const o = worldToScreen(cam, 0, 0);
  for (const c of [light(g, n), floor(g, n)]) if (c) ctx.drawImage(c, o.x, o.y, n * s, n * s * DEPTH);
}
