import { MAP_ART, type WorldLook } from '../../data/rts/art';
import { BUILDINGS } from '../../data/rts/match-kinds';
import { MAPS } from '../../data/rts/maps';
import type { MapId } from '../../data/rts/match-map';
import { explored, seesThing } from '../../game/rts/fog';
import type { Building, Match, Target } from '../../game/rts/match';
import { extractorOn } from '../../game/rts/match-sites';
import { worldToScreen, type Camera } from '../../game/rts/view';
import { patchFrame } from '../../render/rts/building-look';
import { drawPatchArt, drawPropShadow, drawVentArt } from '../../render/rts/draw-building';
import type { ArtView } from '../../render/rts/draw-unit';
import { drawFoot, FOOT_REACH, ROCK_REACH } from '../../render/rts/footprints';
import { isLine } from '../../render/rts/line-pieces';
import { frameIndex } from '../../render/rts/sheet';
import { drawPatch } from '../../render/rts/standins-patch';
import { drawVent } from '../../render/rts/standins-tech';
import { drawWreck, drawWreckArt, wreckFrame } from '../../render/rts/draw-wreck';

// The match's scenery and what grounds it (docs 127, 151, 157): rocks over the map's blocked areas, mineral patches,
// fuel vents and wrecks as y-sorted items with their shadows, and the footprints of trodden ground under buildings and rocks.

/** Something drawn in ground-row order, and its shadow for the shadow layer. */
export interface Item {
  y: number;
  draw: () => void;
  shadow?: (g: CanvasRenderingContext2D) => void;
}

interface Rock {
  x: number;
  y: number;
  frame: string;
}

const ROCK_FRAMES = ['rock_a', 'rock_b', 'rock_c'];
const ROCK_SCALE = 0.8;
/** A rock area's footprint is fainter than a building's. */
const ROCK_FOOT = 0.7;
const rockCache = new Map<MapId, Rock[]>();

/** Rock sprites over a map's blocked rectangles, placed once a map (doc 165). */
function rockSprites(map: MapId): Rock[] {
  const have = rockCache.get(map);
  if (have) return have;
  const rocks: Rock[] = [];
  rockCache.set(map, rocks);
  for (const [x0, y0, x1, y1] of MAPS[map].rocks) {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const h = (x * 73 + y * 151) % 7;
        rocks.push({ x: x + 0.5 + (h - 3) * 0.06, y: y + 0.7, frame: ROCK_FRAMES[h % 3] ?? 'rock_a' });
      }
    }
  }
  return rocks;
}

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

export function scenery(ctx: CanvasRenderingContext2D, m: Match, a: ArtView, out: Item[]): void {
  const cam = a.cam;
  const props = a.store.ready(MAP_ART.props);
  for (const r of props ? rockSprites(m.map) : []) {
    if (!onScreen(cam, r.x, r.y)) continue;
    const draw = (): void => {
      const g = worldToScreen(cam, r.x, r.y);
      props?.draw(ctx, frameIndex(props.manifest, r.frame), g.x, g.y, cam.zoom * ROCK_SCALE);
    };
    out.push({ y: r.y, draw, shadow: (g) => drawPropShadow(g, a, MAP_ART.props, r.frame, r.x, r.y, ROCK_SCALE) });
  }
  for (const p of m.patches) {
    if (!onScreen(cam, p.x, p.y)) continue;
    const shadow = (g: CanvasRenderingContext2D): void => drawPropShadow(g, a, MAP_ART.resources, patchFrame(p.amount, p.start), p.x, p.y);
    out.push({ y: p.y + 0.4, draw: () => void (drawPatchArt(ctx, a, p) || drawPatch(ctx, cam, p)), shadow });
  }
  for (const vt of m.vents) {
    if (!onScreen(cam, vt.x, vt.y)) continue;
    const pumped = extractorOn(m, vt)?.done === true;
    const shadow = pumped ? undefined : (g: CanvasRenderingContext2D): void => drawPropShadow(g, a, MAP_ART.resources, 'vent', vt.x, vt.y);
    out.push({ y: vt.cy, draw: () => void (drawVentArt(ctx, a, vt, pumped) || drawVent(ctx, cam, vt, m.time)), shadow });
  }
  for (const w of m.wrecks) {
    if (!onScreen(cam, w.x, w.y) || (m.fog && !explored(m, 0, w.x, w.y))) continue;
    const shadow = (g: CanvasRenderingContext2D): void => drawPropShadow(g, a, MAP_ART.wrecks, wreckFrame(w), w.x, w.y);
    out.push({ y: w.y - 0.2, draw: () => void (drawWreckArt(ctx, a, w) || drawWreck(ctx, cam, w)), shadow });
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
