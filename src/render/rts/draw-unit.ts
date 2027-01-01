import type { MapArt } from '../../data/rts/art';
import { dugSheet, UNIT_ART, worn } from '../../data/rts/art';
import { WEAR_FADE, type CamoScheme, type Wear } from '../../data/rts/camo';
import { UNITS } from '../../data/rts/match-kinds';
import { dirIndex } from '../../game/rts/facing';
import type { CrawlerLoads } from '../../game/rts/crawler-load';
import type { Unit } from '../../game/rts/match';
import { AIR_RISE } from '../../game/rts/match-intent';
import { CELL_PX, DEPTH, worldToScreen, type Camera } from '../../game/rts/view';
import { isSquad } from '../../game/rts/squads';
import { unitPose, type Pose } from './art-pose';
import { drawCrawlerLoad } from './crawler-look';
import type { DugPose } from './dug-poses';
import { drawRotors } from './rotor-look';
import { contact, contactRadius } from './shadow-layer';
import { poseFrame, type Sheet } from './sheet';
import type { SheetStore } from './sheet-store';
import { fallenAlpha, type Fallen } from './squad-figures';
import type { DugFigures } from './trench-figures';
import type { Blow } from '../../game/rts/wind';

// A unit from its Blender sheets (doc 145): the body in its pose and heading (a vehicle's hull), the turret at its own
// heading, and a flier's rotors (rotor-look.ts). Camo-masked sheets draw from a copy tinted with the scheme. Returns false while a
// sheet is still loading, and the caller draws the stand-in. Its shadows go into the match's shadow layer (doc 151):
// a contact shadow at its feet, its sheets' shadow passes (the unworn sheet's: wear does not change a shadow), a
// flier's shadow sheet.

export interface ArtView {
  store: SheetStore;
  /** The sheets of the map's world (doc 224). */
  world: MapArt;
  cam: Camera;
  scheme: CamoScheme;
  /** The match clock, for poses, rotors and fire. */
  time: number;
  /** The wind of a world that has one (doc 260); null elsewhere. */
  blow: Blow | null;
  /** Who blows the Ice Hewers' horn just now (doc 274); 0 for nobody. */
  horn: number;
  /** What the mining crawlers show in their hoppers (doc 247). */
  loads: CrawlerLoads;
  /** Who stands in a trench (doc 252). */
  dug: DugFigures;
}

/** How far up a point one cell above the ground is drawn. */
const UP = Math.sqrt(1 - DEPTH * DEPTH);

function sheetsOf(v: ArtView, u: Unit, wear: Wear): { body: Sheet; turret: Sheet | null } | null {
  const a = UNIT_ART[u.kind];
  const body = v.store.ready(a.wear ? worn(a.body, wear) : a.body);
  const turret = a.turret ? v.store.ready(a.wear ? worn(a.turret, wear) : a.turret) : null;
  if (!body || (a.turret && !turret)) return null;
  return { body, turret };
}

/** Where the body faces: its hull, except a gunship, which has no turret sheet and turns its whole body to aim. */
export const bodyFacing = (u: Pick<Unit, 'kind' | 'hull' | 'turret'>): number =>
  !UNIT_ART[u.kind].turret && UNITS[u.kind].vehicle ? u.turret : u.hull;

/** The pose of a squad's figure: the squad's, each slot walking at its own phase. */
const figurePose = (u: Unit, slot: number, time: number): Pose => unitPose({ ...u, id: u.id * 8 + slot }, time);

/** The sheet and frame a figure is drawn from: down in a trench its trench sheet (doc 256), once that has loaded. */
function figureFrame(v: ArtView, u: Unit, slot: number, dug: DugPose | null, own: string, body: Sheet): { sheet: Sheet; frame: number } {
  const low = dug ? v.store.ready(dugSheet(own)) : null;
  const sheet = low ?? body;
  const pose = low && dug ? dug : figurePose(u, slot, v.time);
  return { sheet, frame: poseFrame(sheet.manifest, pose, dirIndex(u.hull, sheet.manifest.dirs)) };
}

/** A squad's figures alive, back to front, the leader from its own sheet once that has loaded. */
function drawSquad(ctx: CanvasRenderingContext2D, v: ArtView, u: Unit, x: number, y: number, body: Sheet,
  tint: (sh: Sheet) => HTMLCanvasElement | undefined): void {
  const { body: own, leader: lead } = UNIT_ART[u.kind];
  const leader = lead ? v.store.ready(lead) : null;
  const cell = CELL_PX * v.cam.zoom;
  for (const s of [...v.dug.spots(u, x, y, v.time)].sort((p, q) => p.y - q.y)) {
    const first = s.slot === 0 && lead && leader;
    const { sheet, frame } = figureFrame(v, u, s.slot, 'pose' in s ? s.pose : null, first ? lead : own, first ? leader : body);
    const g = worldToScreen(v.cam, s.x, s.y);
    const down = 'sink' in s ? s.sink * UP * cell : 0;
    const bank = 'bank' in s && s.bank !== null ? worldToScreen(v.cam, s.x, s.bank).y : null;
    ctx.save();
    if (bank !== null) { // the near bank stands before them
      ctx.beginPath();
      ctx.rect(g.x - cell, bank - cell * 2, cell * 2, cell * 2);
      ctx.clip();
    }
    sheet.draw(ctx, frame, g.x, g.y + down, v.cam.zoom, tint(sheet));
    ctx.restore();
  }
}

/** Draws the unit at (x, y) on the map with the given wear; false if its sheets are not in yet. */
export function drawUnitArt(ctx: CanvasRenderingContext2D, v: ArtView, u: Unit, x: number, y: number, wear: Wear): boolean {
  const s = sheetsOf(v, u, wear);
  if (!s) return false;
  const a = UNIT_ART[u.kind];
  const zoom = v.cam.zoom;
  const fade = a.wear ? WEAR_FADE[wear] ?? 0 : 0;
  const tint = (sh: Sheet): HTMLCanvasElement | undefined => (a.tint ? sh.tinted(v.scheme.id, v.scheme, fade) ?? undefined : undefined);
  if (isSquad(u.kind) || v.dug.of(u.id)) {
    drawSquad(ctx, v, u, x, y, s.body, tint);
    return true;
  }
  const m = s.body.manifest;
  const frame = poseFrame(m, unitPose(u, v.time, v.horn), dirIndex(bodyFacing(u), m.dirs));
  const up = worldToScreen(v.cam, x, UNITS[u.kind].air ? y - AIR_RISE : y);
  s.body.draw(ctx, frame, up.x, up.y, zoom, tint(s.body));
  if (a.load) drawCrawlerLoad(ctx, v.store.ready(a.load), v.loads, u, dirIndex(bodyFacing(u), m.dirs), up.x, up.y, zoom, v.time);
  if (s.turret) s.turret.draw(ctx, dirIndex(u.turret, s.turret.manifest.dirs), up.x, up.y, zoom, tint(s.turret));
  if (a.rotor) drawRotors(ctx, a.rotor, up.x, up.y, zoom, v.time, u.id, bodyFacing(u));
  return true;
}

/** A fallen figure (doc 152): lying in the sand, then fading. */
export function drawFallen(ctx: CanvasRenderingContext2D, v: ArtView, f: Fallen, shadow: boolean): void {
  const a = UNIT_ART[f.kind];
  const lead = f.slot === 0 && a.leader ? v.store.ready(a.leader) : null;
  const sheet = lead ?? v.store.ready(a.body);
  const alpha = fallenAlpha(v.time - f.at);
  if (!sheet || alpha === null) return;
  const g = worldToScreen(v.cam, f.x, f.y);
  const frame = poseFrame(sheet.manifest, 'down', dirIndex(f.facing, sheet.manifest.dirs));
  ctx.save();
  ctx.globalAlpha = alpha;
  if (shadow) sheet.drawShadow(ctx, frame, g.x, g.y, v.cam.zoom);
  else sheet.draw(ctx, frame, g.x, g.y, v.cam.zoom, a.tint ? sheet.tinted(v.scheme.id, v.scheme, 0) ?? undefined : undefined);
  ctx.restore();
}

/** A squad's shadows: each figure's contact shadow and shadow pass. */
function squadShadow(g: CanvasRenderingContext2D, v: ArtView, u: Unit, x: number, y: number): void {
  if ((v.dug.of(u.id)?.down ?? 0) > 0.5) return; // down in a trench: in its shade (doc 252)
  const a = UNIT_ART[u.kind];
  const body = v.store.ready(a.body);
  const lead = a.leader ? v.store.ready(a.leader) : null;
  const r = contactRadius(u.kind) * CELL_PX * v.cam.zoom;
  for (const s of v.dug.spots(u, x, y, v.time)) {
    const p = worldToScreen(v.cam, s.x, s.y);
    contact(g, p.x, p.y, r, r * DEPTH);
    const sheet = s.slot === 0 && lead ? lead : body;
    if (!sheet) continue;
    const frame = poseFrame(sheet.manifest, figurePose(u, s.slot, v.time), dirIndex(u.hull, sheet.manifest.dirs));
    sheet.drawShadow(g, frame, p.x, p.y, v.cam.zoom);
  }
}

/** A unit's shadows, drawn into the shadow layer `g` (doc 151). */
export function drawUnitShadow(g: CanvasRenderingContext2D, v: ArtView, u: Unit, x: number, y: number): void {
  if (isSquad(u.kind)) return squadShadow(g, v, u, x, y);
  const a = UNIT_ART[u.kind];
  const p = worldToScreen(v.cam, x, y);
  const zoom = v.cam.zoom;
  const r = contactRadius(u.kind) * CELL_PX * zoom;
  if (r > 0) contact(g, p.x, p.y, r, r * DEPTH);
  const body = v.store.ready(a.wear ? worn(a.body, 0) : a.body);
  if (!body) return;
  const frame = poseFrame(body.manifest, unitPose(u, v.time, v.horn), dirIndex(bodyFacing(u), body.manifest.dirs));
  const own = a.shadow ? v.store.ready(a.shadow) : null;
  if (own) own.draw(g, frame % own.manifest.frames.length, p.x, p.y, zoom);
  if (a.shadow) return;
  body.drawShadow(g, frame, p.x, p.y, zoom);
  const turret = a.turret ? v.store.ready(a.wear ? worn(a.turret, 0) : a.turret) : null;
  if (turret) turret.drawShadow(g, dirIndex(u.turret, turret.manifest.dirs), p.x, p.y, zoom);
}
