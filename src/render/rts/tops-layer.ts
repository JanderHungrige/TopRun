import { RIM } from '../../data/rts/rims';
import { inMap, type Rim } from '../../game/rts/rim';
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

/** The light a picture pixel gets, in levels; `g` is a map's ground or the padded one with its rim (doc 254). */
export function topLight(g: Pick<Ground, 'level' | 'kind'>, n: number): Float32Array {
  return softMask(n, (i) => {
    const level = g.level[i] ?? 0;
    return level === 0 ? 0 : g.kind[i] === KIND.open ? level : level - 1 + EDGE;
  });
}

const lights = new WeakMap<Rim, HTMLCanvasElement | null>();

function light(g: Rim): HTMLCanvasElement | null {
  const have = lights.get(g);
  if (have !== undefined) return have;
  const c = g.level.some((l) => l > 0) ? maskPicture(g.size, topLight(g, g.size), LIGHT, TOP_LIGHT) : null;
  lights.set(g, c);
  return c;
}

const floors = new WeakMap<Ground, { green: number; picture: HTMLCanvasElement | null }>();

/** The green's shade, the forest's beyond the edge with it, painted anew when a fire has taken some of it. */
function floor(g: Ground, n: number, rim: Rim): HTMLCanvasElement | null {
  let green = 0;
  for (const b of g.brush) if (b === GREEN) green++;
  const have = floors.get(g);
  if (have?.green === green) return have.picture;
  if (have?.picture) have.picture.width = 0;
  const grown = (j: number): boolean => {
    const [x, y] = [(j % rim.size) - RIM, Math.floor(j / rim.size) - RIM];
    return inMap(n, x, y) ? g.brush[y * n + x] === GREEN : rim.wood[j] === 1;
  };
  const any = green > 0 || rim.wood.includes(1);
  const picture = any ? maskPicture(rim.size, softMask(rim.size, (j) => (grown(j) ? 1 : 0)), FLOOR, FLOOR_SHADE) : null;
  floors.set(g, { green, picture });
  return picture;
}

/** Lays the light and the shade over the map and its rim. */
export function drawTops(ctx: CanvasRenderingContext2D, g: Ground, n: number, cam: Camera, rim: Rim): void {
  const s = CELL_PX * cam.zoom;
  const o = worldToScreen(cam, -RIM, -RIM);
  for (const c of [light(rim), floor(g, n, rim)]) if (c) ctx.drawImage(c, o.x, o.y, rim.size * s, rim.size * s * DEPTH);
}
