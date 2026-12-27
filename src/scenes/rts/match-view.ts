import { wearOf, WEAR_FADE, type CamoScheme } from '../../data/rts/camo';
import { tankSheets, type LookTestArt } from '../../data/rts/look-test-art';
import { BUILDINGS, UNITS, type BuildingKind } from '../../data/rts/match-kinds';
import { SKIRMISH_MAP } from '../../data/rts/match-map';
import { dirIndex } from '../../game/rts/facing';
import type { Building, Match, Unit } from '../../game/rts/match';
import { CELL_PX, DEPTH, worldToScreen, type Camera } from '../../game/rts/view';
import type { GroundMarks } from '../../render/rts/ground-marks';
import type { MatchFx } from '../../render/rts/match-fx';
import { frameIndex } from '../../render/rts/sheet';
import { buildingHeight, drawBuilding, drawFigure, drawPatch } from '../../render/rts/standins';
import type { Box } from './touch-camera';

// Drawing the match world (doc 127): desert, tracks, selection rings, then rocks, patches, buildings and units sorted
// by ground row, health bars, the building ghost, shots, and the selection box.

export interface MatchView {
  m: Match;
  art: LookTestArt;
  cam: Camera;
  /** How far the clock is between the last tick and the next (units are drawn in between). */
  alpha: number;
  selected: ReadonlySet<number>;
  marks: GroundMarks;
  fx: MatchFx;
  scheme: CamoScheme;
  ghost: { kind: BuildingKind; cx: number; cy: number; ok: boolean } | null;
  box: Box | null;
}

interface Rock {
  x: number;
  y: number;
  frame: string;
}

const ROCK_FRAMES = ['rock_a', 'rock_b', 'rock_c'];
let rocks: Rock[] | null = null;

/** Rock sprites over the map's blocked rectangles, placed once. */
function rockSprites(): Rock[] {
  if (rocks) return rocks;
  rocks = [];
  for (const [x0, y0, x1, y1] of SKIRMISH_MAP.rocks) {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const h = (x * 73 + y * 151) % 7;
        rocks.push({ x: x + 0.5 + (h - 3) * 0.06, y: y + 0.7, frame: ROCK_FRAMES[h % 3] ?? 'rock_a' });
      }
    }
  }
  return rocks;
}

const at = (u: Unit, alpha: number): { x: number; y: number } => ({ x: u.px + (u.x - u.px) * alpha, y: u.py + (u.y - u.py) * alpha });

function onScreen(cam: Camera, x: number, y: number): boolean {
  const p = worldToScreen(cam, x, y);
  const m = 260 * cam.zoom;
  return p.x > -m && p.x < 1280 + m && p.y > -m && p.y < 720 + m;
}

function drawGround(ctx: CanvasRenderingContext2D, v: MatchView): void {
  ctx.fillStyle = '#6b4d2e';
  ctx.fillRect(0, 0, 1280, 720);
  const g = v.art.ground_desert;
  const [ax, ay] = g.manifest.anchorCell ?? [0, 32];
  const n = g.manifest.cells ?? 32;
  for (let oy = 0; oy < v.m.cells; oy += n) {
    for (let ox = 0; ox < v.m.cells; ox += n) {
      const p = worldToScreen(v.cam, ox + ax, oy + ay);
      g.draw(ctx, 0, p.x, p.y, v.cam.zoom);
    }
  }
  ctx.fillStyle = 'rgba(60,40,24,0.22)';
  for (const [x0, y0, x1, y1] of SKIRMISH_MAP.rocks) {
    const a = worldToScreen(v.cam, x0 + 0.15, y0 + 0.15);
    const b = worldToScreen(v.cam, x1 + 0.85, y1 + 0.85);
    ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
  }
}

function drawRings(ctx: CanvasRenderingContext2D, v: MatchView): void {
  ctx.lineWidth = 2;
  for (const id of v.selected) {
    const t = v.m.byId.get(id);
    if (!t || t.cat === 'patch') continue;
    ctx.strokeStyle = t.side === 0 ? 'rgba(110,255,140,0.9)' : 'rgba(255,90,90,0.9)';
    if (t.cat === 'building') {
      const a = worldToScreen(v.cam, t.cx - 0.1, t.cy - 0.1);
      const b = worldToScreen(v.cam, t.cx + t.size + 0.1, t.cy + t.size + 0.1);
      ctx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
      continue;
    }
    const p = at(t, v.alpha);
    const g = worldToScreen(v.cam, p.x, p.y);
    const r = (UNITS[t.kind].radius + 0.12) * CELL_PX * v.cam.zoom;
    ctx.beginPath();
    ctx.ellipse(g.x, g.y, r, r * DEPTH, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawUnit(ctx: CanvasRenderingContext2D, v: MatchView, u: Unit): void {
  const p = at(u, v.alpha);
  if (u.kind !== 'tank') return drawFigure(ctx, v.cam, u.kind, p.x, p.y, u.hull);
  const wear = wearOf(Math.floor(u.exp / 15));
  const { hull, turret } = tankSheets(v.art, wear);
  const g = worldToScreen(v.cam, p.x, p.y);
  const fade = WEAR_FADE[wear] ?? 0;
  hull.draw(ctx, dirIndex(u.hull, hull.manifest.dirs), g.x, g.y, v.cam.zoom, hull.tinted(v.scheme.id, v.scheme, fade) ?? undefined);
  turret.draw(ctx, dirIndex(u.turret, turret.manifest.dirs), g.x, g.y, v.cam.zoom, turret.tinted(v.scheme.id, v.scheme, fade) ?? undefined);
}

function drawHq(ctx: CanvasRenderingContext2D, v: MatchView, b: Building): void {
  if (!b.done || !v.art.hq.ready) return drawBuilding(ctx, v.cam, b);
  const g = worldToScreen(v.cam, b.x, b.y + 0.2);
  v.art.hq.draw(ctx, 0, g.x, g.y, v.cam.zoom * 0.72);
}

type Item = { y: number; draw: () => void };

function items(ctx: CanvasRenderingContext2D, v: MatchView): Item[] {
  const out: Item[] = [];
  const props = v.art.props;
  for (const r of rockSprites()) {
    if (!onScreen(v.cam, r.x, r.y)) continue;
    const draw = (): void => {
      const g = worldToScreen(v.cam, r.x, r.y);
      props.draw(ctx, frameIndex(props.manifest, r.frame), g.x, g.y, v.cam.zoom * 0.8);
    };
    out.push({ y: r.y, draw });
  }
  for (const p of v.m.patches) if (onScreen(v.cam, p.x, p.y)) out.push({ y: p.y + 0.4, draw: () => drawPatch(ctx, v.cam, p) });
  for (const b of v.m.buildings) {
    if (!onScreen(v.cam, b.x, b.y)) continue;
    out.push({ y: b.cy + b.size, draw: () => (b.kind === 'hq' ? drawHq(ctx, v, b) : drawBuilding(ctx, v.cam, b)) });
  }
  for (const u of v.m.units) {
    const p = at(u, v.alpha);
    if (onScreen(v.cam, p.x, p.y)) out.push({ y: p.y, draw: () => drawUnit(ctx, v, u) });
  }
  return out.sort((a, b) => a.y - b.y);
}

function bar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, ratio: number, side: number): void {
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, 5);
  ctx.fillStyle = ratio > 0.5 ? (side === 0 ? '#5be37d' : '#ff7a5a') : ratio > 0.25 ? '#ffc83d' : '#ff4f4f';
  ctx.fillRect(x - w / 2, y, w * Math.max(0, ratio), 3);
}

function drawBars(ctx: CanvasRenderingContext2D, v: MatchView): void {
  const s = CELL_PX * v.cam.zoom;
  for (const u of v.m.units) {
    const max = UNITS[u.kind].hp;
    if (u.hp >= max && !v.selected.has(u.id)) continue;
    const p = at(u, v.alpha);
    const g = worldToScreen(v.cam, p.x, p.y);
    bar(ctx, g.x, g.y - s * (u.kind === 'tank' ? 0.95 : 0.75), s * 0.6, u.hp / max, u.side);
  }
  for (const b of v.m.buildings) {
    const max = BUILDINGS[b.kind].hp;
    if (!b.done || (b.hp >= max && !v.selected.has(b.id))) continue;
    const g = worldToScreen(v.cam, b.x, b.cy);
    bar(ctx, g.x, g.y - buildingHeight(b, v.cam) - 8, s * b.size * 0.8, b.hp / max, b.side);
  }
}

function drawGhost(ctx: CanvasRenderingContext2D, v: MatchView): void {
  const gh = v.ghost;
  if (!gh) return;
  const size = BUILDINGS[gh.kind].size;
  const a = worldToScreen(v.cam, gh.cx, gh.cy);
  const b = worldToScreen(v.cam, gh.cx + size, gh.cy + size);
  ctx.fillStyle = gh.ok ? 'rgba(90,255,120,0.28)' : 'rgba(255,80,80,0.32)';
  ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
  ctx.strokeStyle = gh.ok ? '#6fff8a' : '#ff5a5a';
  ctx.lineWidth = 2;
  ctx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
}

export function drawMatchWorld(ctx: CanvasRenderingContext2D, v: MatchView): void {
  drawGround(ctx, v);
  v.marks.draw(ctx, v.cam);
  drawRings(ctx, v);
  for (const it of items(ctx, v)) it.draw();
  drawBars(ctx, v);
  drawGhost(ctx, v);
  v.fx.draw(ctx, v.cam);
  if (v.box) {
    const { x0, y0, x1, y1 } = v.box;
    ctx.strokeStyle = 'rgba(110,255,140,0.95)';
    ctx.lineWidth = 1.5;
    ctx.fillStyle = 'rgba(110,255,140,0.12)';
    ctx.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0));
    ctx.strokeRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0));
  }
}
