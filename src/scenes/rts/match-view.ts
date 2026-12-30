import { mapArt, type WorldLook } from '../../data/rts/art';
import { wearOf, type CamoScheme } from '../../data/rts/camo';
import { BUILDINGS, UNITS } from '../../data/rts/match-kinds';
import type { CampLife } from '../../game/rts/camp-life';
import { seesThing } from '../../game/rts/fog';
import { isSquad, rank, squadSize } from '../../game/rts/squads';
import { shieldMax } from '../../game/rts/shields';
import type { Building, Match, Unit } from '../../game/rts/match';
import { AIR_RISE } from '../../game/rts/match-intent';
import { CELL_PX, DEPTH, worldToScreen, type Camera } from '../../game/rts/view';
import type { FogLayer } from '../../render/rts/fog-layer';
import type { GlowLayer } from '../../render/rts/glow-layer';
import type { SaltLayer } from '../../render/rts/salt-layer';
import type { GroundMarks } from '../../render/rts/ground-marks';
import type { MatchFx } from '../../render/rts/match-fx';
import { drawBuildingArt, drawBuildingShadow, lineGrid, type BuildingScene } from '../../render/rts/draw-building';
import { drawFallen, drawUnitArt, drawUnitShadow, type ArtView } from '../../render/rts/draw-unit';
import { figureSpots, spreadOf, type FallenFigures } from '../../render/rts/squad-figures';
import { drawLineShadows } from '../../render/rts/line-shadows';
import type { ShadowLayer } from '../../render/rts/shadow-layer';
import type { SheetStore } from '../../render/rts/sheet-store';
import { drawTerrain, drawTerrainShadow } from '../../render/rts/terrain-layer';
import { buildingHeight, drawBuilding, drawFigure } from '../../render/rts/standins';
import { drawRoleLook, HIDDEN_ALPHA } from '../../render/rts/roles-look';
import { drawRoleMachine, isRoleMachine } from '../../render/rts/standins-roles';
import { drawMachine, isTechMachine } from '../../render/rts/standins-tech';
import type { Ghost } from './match-place';
import { campItems, drawFootprints, drawnBuildings, onScreen, scenery, shown, type Item } from './match-scenery';
import { drawBurnt } from '../../render/rts/thicket-look';
import type { Box } from './touch-camera';
import { drawFear, drawStormGlow } from '../../render/rts/war-cry-look';
import { drawPackMarks } from '../../render/rts/pack-look';
import { drawWeaveMarks } from '../../render/rts/weave-look';
import { circleOffset } from '../../render/rts/flight-look';
import { drawRaids } from '../../render/rts/mine-look';

// Drawing the match world (docs 127, 132, 138, 139, 145, 151, 166, 186): desert, salt, the height terrain, glowing ground, footprints,
// marks, every shadow in one layer, selection rings, then rocks, patches, vents, buildings and units sorted by ground
// row (trenches first, fliers last), the fog, health bars, the building ghosts, shots, and the selection box.
// Everything draws from its Blender sheet once that has loaded, from the stand-in until then. Enemies show only where the commander sees them; enemy buildings out of sight
// are drawn as it remembers them.

export interface MatchView {
  m: Match;
  store: SheetStore;
  cam: Camera;
  /** How far the clock is between the last tick and the next (units are drawn in between). */
  alpha: number;
  selected: ReadonlySet<number>;
  marks: GroundMarks;
  camp: CampLife;
  fx: MatchFx;
  scheme: CamoScheme;
  ghosts: readonly Ghost[];
  box: Box | null;
  fog: FogLayer;
  glow: GlowLayer;
  salt: SaltLayer;
  shadows: ShadowLayer;
  look: WorldLook;
  fallen: FallenFigures;
}

/** Where a unit is drawn: between its last two spots, a waiting plane on its circle (doc 194). */
function at(u: Unit, v: Pick<MatchView, 'alpha' | 'm'>): { x: number; y: number } {
  const c = circleOffset(u, v.m.time);
  return { x: u.px + (u.x - u.px) * v.alpha + (c?.dx ?? 0), y: u.py + (u.y - u.py) * v.alpha + (c?.dy ?? 0) };
}

function drawGround(ctx: CanvasRenderingContext2D, v: MatchView): void {
  const art = mapArt(v.m.map);
  ctx.fillStyle = art.groundFill;
  ctx.fillRect(0, 0, 1280, 720);
  const g = v.store.ready(art.ground);
  if (!g) return;
  const [ax, ay] = g.manifest.anchorCell ?? [0, 32];
  const n = g.manifest.cells ?? 32;
  for (let oy = 0; oy < v.m.cells; oy += n) {
    for (let ox = 0; ox < v.m.cells; ox += n) {
      const p = worldToScreen(v.cam, ox + ax, oy + ay);
      g.draw(ctx, 0, p.x, p.y, v.cam.zoom);
    }
  }
}

function drawRings(ctx: CanvasRenderingContext2D, v: MatchView): void {
  ctx.lineWidth = 2;
  for (const id of v.selected) {
    const t = v.m.byId.get(id);
    if (!t || t.cat === 'patch' || t.cat === 'vent' || t.cat === 'wreck' || !shown(v.m, t)) continue;
    ctx.strokeStyle = t.side === 0 ? 'rgba(110,255,140,0.9)' : 'rgba(255,90,90,0.9)';
    if (t.cat === 'building') {
      const a = worldToScreen(v.cam, t.cx - 0.1, t.cy - 0.1);
      const b = worldToScreen(v.cam, t.cx + t.size + 0.1, t.cy + t.size + 0.1);
      ctx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
      continue;
    }
    if (t.inside !== 0) continue;
    const p = at(t, v);
    const g = worldToScreen(v.cam, p.x, p.y);
    const r = (UNITS[t.kind].radius + 0.12) * CELL_PX * v.cam.zoom;
    ctx.beginPath();
    ctx.ellipse(g.x, g.y, r, r * DEPTH, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

/** Wear (doc 132): shots fired plus two for every minute out, a level per 15. */
const wearLevel = (m: Match, u: Unit): number => Math.floor((u.exp + ((m.time - u.born) / 60) * 2) / 15);

const artOf = (v: MatchView): ArtView => ({ store: v.store, world: mapArt(v.m.map), cam: v.cam, scheme: v.scheme, time: v.m.time });

function drawUnit(ctx: CanvasRenderingContext2D, v: MatchView, a: ArtView, u: Unit): void {
  if (!u.hidden) return drawUnitBody(ctx, v, a, u);
  ctx.save();
  ctx.globalAlpha *= HIDDEN_ALPHA;
  drawUnitBody(ctx, v, a, u);
  ctx.restore();
}

function drawUnitBody(ctx: CanvasRenderingContext2D, v: MatchView, a: ArtView, unit: Unit): void {
  const p = at(unit, v);
  const c = circleOffset(unit, v.m.time);
  const u = c ? { ...unit, hull: c.hull, turret: c.hull } : unit; // nose along its circle
  if (drawUnitArt(ctx, a, u, p.x, p.y, wearOf(wearLevel(v.m, u)))) return;
  if (isTechMachine(u.kind)) return drawMachine(ctx, v.cam, u.kind, p.x, p.y, u.hull, u.turret, v.m.time);
  if (isRoleMachine(u.kind)) return drawRoleMachine(ctx, v.cam, u.kind, p.x, p.y, u.hull, u.turret, v.m.time);
  if (u.kind !== 'tank') drawFigure(ctx, v.cam, u.kind, p.x, p.y, u.hull);
}

/** The units to draw: out in the open, on screen, and the enemy's only where the commander sees them (never hidden). */
function drawnUnits(v: MatchView): Unit[] {
  return v.m.units.filter((u) => {
    const p = at(u, v);
    return u.inside === 0 && onScreen(v.cam, p.x, p.y) && (u.side === 0 || seesThing(v.m, 0, u));
  });
}

/** Squads that lost figures since the last frame leave them lying (doc 152). */
function watchFalls(v: MatchView): void {
  const squads = drawnUnits(v).filter((u) => isSquad(u.kind)).map((u) => {
    const p = at(u, v);
    return { u, spots: figureSpots(u, p.x, p.y, v.m.time) };
  });
  v.fallen.update(squads, (id) => !v.m.byId.has(id), v.m.time);
}

/** Camo nets lie over the ground units, see-through so the commander still sees their own under them (doc 183). */
const NET_ALPHA = 0.7;

/** Where a building sorts: a solid one by its foot, a trench under everything, a net over the ground units (fliers,
 * at +1000, stay on top). */
const buildingY = (b: Building): number => (b.kind === 'net' ? 900 + b.cy : BUILDINGS[b.kind].solid ? b.cy + b.size : b.cy - 1);

function items(ctx: CanvasRenderingContext2D, v: MatchView, a: ArtView, sc: BuildingScene, buildings: readonly Building[]): Item[] {
  const out: Item[] = [];
  scenery(ctx, v.m, a, out);
  campItems(ctx, v.camp, v.m.time, a, out);
  for (const b of buildings) {
    const draw = (): void => {
      ctx.save();
      if (b.kind === 'net') ctx.globalAlpha = NET_ALPHA;
      if (!drawBuildingArt(ctx, a, b, sc)) drawBuilding(ctx, v.cam, b);
      ctx.restore();
    };
    out.push({ y: buildingY(b), draw, shadow: (g) => drawBuildingShadow(g, a, b) });
  }
  for (const f of v.fallen.list) {
    if (onScreen(v.cam, f.x, f.y)) out.push({ y: f.y - 0.3, draw: () => drawFallen(ctx, a, f, false), shadow: (g) => drawFallen(g, a, f, true) });
  }
  for (const u of drawnUnits(v)) {
    const p = at(u, v);
    const shadow = (g: CanvasRenderingContext2D): void => drawUnitShadow(g, a, u, p.x, p.y);
    const draw = (): void => {
      drawStormGlow(ctx, v.cam, v.m, u, p.x, p.y);
      drawPackMarks(ctx, v.cam, v.m, u, p.x, p.y);
      drawWeaveMarks(ctx, v.cam, v.m, u, p.x, p.y);
      drawUnit(ctx, v, a, u);
    };
    out.push({ y: UNITS[u.kind].air ? p.y + 1000 : p.y, draw, shadow });
  }
  return out.sort((a, b) => a.y - b.y);
}

/** Every shadow at once (doc 151): lines' code shadows and the items' shadow passes, tinted and laid down together. */
function drawShadows(ctx: CanvasRenderingContext2D, v: MatchView, sc: BuildingScene, list: readonly Item[], buildings: readonly Building[]): void {
  const g = v.shadows.begin(ctx);
  if (!g) return;
  drawTerrainShadow(g, v.store, v.m, v.cam);
  drawLineShadows(g, v.cam, buildings.filter((b) => b.side === 0), sc.grid, sc.cells);
  for (const it of list) it.shadow?.(g);
  v.shadows.finish(ctx, v.look);
}

function bar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, ratio: number, side: number): void {
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(x - w / 2 - 1, y - 1, w + 2, 5);
  ctx.fillStyle = ratio > 0.5 ? (side === 0 ? '#5be37d' : '#ff7a5a') : ratio > 0.25 ? '#ffc83d' : '#ff4f4f';
  ctx.fillRect(x - w / 2, y, w * Math.max(0, ratio), 3);
}

/** A thing's health bar, with a thin violet shield bar on top when it has a shield (doc 161). */
function bars(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, t: Unit | Building, max: number): void {
  bar(ctx, x, y, w, t.hp / max, t.side);
  const sm = shieldMax(t);
  if (sm <= 0) return;
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(x - w / 2 - 1, y - 4, w + 2, 3);
  ctx.fillStyle = '#c9a2ff';
  ctx.fillRect(x - w / 2, y - 3.5, w * Math.max(0, t.shield / sm), 2);
}

/** Whether a thing's bars show: hurt, shield down or selected. */
const barred = (v: MatchView, t: Unit | Building, max: number): boolean =>
  t.hp < max || t.shield < shieldMax(t) || v.selected.has(t.id);

/** A squad's rank (doc 152): gold chevrons over its bar. */
function chevrons(ctx: CanvasRenderingContext2D, x: number, y: number, n: number): void {
  ctx.strokeStyle = '#ffd25a';
  ctx.lineWidth = 2;
  for (let i = 0; i < n; i++) {
    const cx = x + (i - (n - 1) / 2) * 9;
    ctx.beginPath();
    ctx.moveTo(cx - 4, y + 2);
    ctx.lineTo(cx, y - 2);
    ctx.lineTo(cx + 4, y + 2);
    ctx.stroke();
  }
}

function drawBars(ctx: CanvasRenderingContext2D, v: MatchView): void {
  const s = CELL_PX * v.cam.zoom;
  for (const u of v.m.units) {
    const max = UNITS[u.kind].hp;
    if (u.inside !== 0 || !barred(v, u, max) || !shown(v.m, u)) continue;
    const p = at(u, v);
    const g = worldToScreen(v.cam, p.x, p.y - (UNITS[u.kind].air ? AIR_RISE : 0));
    const top = g.y - s * (u.kind === 'tank' ? 0.95 : isSquad(u.kind) ? 0.75 + spreadOf(squadSize(u.kind)) : 0.75);
    bars(ctx, g.x, top, s * 0.6, u, max);
    const r = rank(u);
    if (r > 0) chevrons(ctx, g.x, top - 7, r);
    drawFear(ctx, u, g.x, top - (r > 0 ? 12 : 4), v.m.time);
  }
  for (const b of v.m.buildings) {
    const max = BUILDINGS[b.kind].hp;
    if (!b.done || !barred(v, b, max) || !shown(v.m, b)) continue;
    const g = worldToScreen(v.cam, b.x, b.cy);
    bars(ctx, g.x, g.y - buildingHeight(b, v.cam) - 8, s * b.size * 0.8, b, max);
  }
}

function drawGhosts(ctx: CanvasRenderingContext2D, v: MatchView): void {
  for (const gh of v.ghosts) {
    const size = BUILDINGS[gh.kind].size;
    const a = worldToScreen(v.cam, gh.cx, gh.cy);
    const b = worldToScreen(v.cam, gh.cx + size, gh.cy + size);
    ctx.fillStyle = gh.ok ? 'rgba(90,255,120,0.28)' : 'rgba(255,80,80,0.32)';
    ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
    ctx.strokeStyle = gh.ok ? '#6fff8a' : '#ff5a5a';
    ctx.lineWidth = 2;
    ctx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
  }
}

export function drawMatchWorld(ctx: CanvasRenderingContext2D, v: MatchView): void {
  const buildings = drawnBuildings(v.m, v.cam);
  drawGround(ctx, v);
  v.salt.draw(ctx, v.cam);
  drawTerrain(ctx, v.store, v.m, v.cam);
  v.glow.draw(ctx, v.m, v.cam);
  drawBurnt(ctx, v.cam, v.m); // the jungle's burnt green (doc 224)
  drawFootprints(ctx, v.cam, v.m, buildings, v.look);
  v.marks.draw(ctx, v.cam);
  drawRaids(ctx, v.cam, v.m); // mines and charges (doc 197)
  const a = artOf(v);
  const sc: BuildingScene = { grid: lineGrid(v.m.buildings, v.m.cells), cells: v.m.cells, walkers: v.m.units };
  watchFalls(v);
  const list = items(ctx, v, a, sc, buildings);
  drawShadows(ctx, v, sc, list, buildings);
  drawRings(ctx, v);
  for (const it of list) it.draw();
  v.fog.draw(ctx, v.m, v.cam);
  drawBars(ctx, v);
  drawGhosts(ctx, v);
  drawRoleLook(ctx, v.cam, v.m, (u) => at(u, v));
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
