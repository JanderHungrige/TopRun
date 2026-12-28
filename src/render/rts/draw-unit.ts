import { UNIT_ART, worn } from '../../data/rts/art';
import { WEAR_FADE, type CamoScheme, type Wear } from '../../data/rts/camo';
import { UNITS } from '../../data/rts/match-kinds';
import { dirIndex } from '../../game/rts/facing';
import type { Unit } from '../../game/rts/match';
import { AIR_RISE } from '../../game/rts/match-intent';
import { CELL_PX, DEPTH, PITCH_DEG, worldToScreen, type Camera } from '../../game/rts/view';
import { isSquad } from '../../game/rts/squads';
import { unitPose, type Pose } from './art-pose';
import { contact, contactRadius } from './shadow-layer';
import { poseFrame, type Sheet } from './sheet';
import type { SheetStore } from './sheet-store';
import { fallenAlpha, figureSpots, type Fallen } from './squad-figures';

// A unit from its Blender sheets (doc 145): the body in its pose and heading (a vehicle's hull), the turret at its own
// heading, and a gunship's rotor. Camo-masked sheets draw from a copy tinted with the scheme. Returns false while a
// sheet is still loading, and the caller draws the stand-in. Its shadows go into the match's shadow layer (doc 151):
// a contact shadow at its feet, its sheets' shadow passes (the unworn sheet's: wear does not change a shadow), a
// flier's shadow sheet.

export interface ArtView {
  store: SheetStore;
  cam: Camera;
  scheme: CamoScheme;
  /** The match clock, for poses, rotors and fire. */
  time: number;
}

const UP = Math.cos((PITCH_DEG * Math.PI) / 180);
/** The gunship's rotor: hub height and blade length, in cells. */
const HUB = 0.56;
const BLADE = 0.95;

function sheetsOf(v: ArtView, u: Unit, wear: Wear): { body: Sheet; turret: Sheet | null } | null {
  const a = UNIT_ART[u.kind];
  const body = v.store.ready(a.wear ? worn(a.body, wear) : a.body);
  const turret = a.turret ? v.store.ready(a.wear ? worn(a.turret, wear) : a.turret) : null;
  if (!body || (a.turret && !turret)) return null;
  return { body, turret };
}

function rotor(ctx: CanvasRenderingContext2D, x: number, y: number, zoom: number, time: number, id: number): void {
  const r = BLADE * CELL_PX * zoom;
  ctx.fillStyle = 'rgba(20,22,20,0.16)';
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * DEPTH, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(25,27,24,0.7)';
  ctx.lineWidth = Math.max(1.5, 3 * zoom);
  ctx.beginPath();
  for (let k = 0; k < 2; k++) {
    const a = time * 31 + id + k * Math.PI;
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * DEPTH);
  }
  ctx.stroke();
}

/** Where the body faces: its hull, except a gunship, which has no turret sheet and turns its whole body to aim. */
export const bodyFacing = (u: Pick<Unit, 'kind' | 'hull' | 'turret'>): number =>
  !UNIT_ART[u.kind].turret && UNITS[u.kind].vehicle ? u.turret : u.hull;

/** The pose of a squad's figure: the squad's, each slot walking at its own phase. */
const figurePose = (u: Unit, slot: number, time: number): Pose => unitPose({ ...u, id: u.id * 8 + slot }, time);

/** A squad's figures alive, back to front, the leader from its own sheet once that has loaded. */
function drawSquad(ctx: CanvasRenderingContext2D, v: ArtView, u: Unit, x: number, y: number, body: Sheet,
  tint: (sh: Sheet) => HTMLCanvasElement | undefined): void {
  const lead = UNIT_ART[u.kind].leader;
  const leader = lead ? v.store.ready(lead) : null;
  for (const s of figureSpots(u, x, y, v.time).sort((p, q) => p.y - q.y)) {
    const sheet = s.slot === 0 && leader ? leader : body;
    const g = worldToScreen(v.cam, s.x, s.y);
    const frame = poseFrame(sheet.manifest, figurePose(u, s.slot, v.time), dirIndex(u.hull, sheet.manifest.dirs));
    sheet.draw(ctx, frame, g.x, g.y, v.cam.zoom, tint(sheet));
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
  if (isSquad(u.kind)) {
    drawSquad(ctx, v, u, x, y, s.body, tint);
    return true;
  }
  const m = s.body.manifest;
  const frame = poseFrame(m, unitPose(u, v.time), dirIndex(bodyFacing(u), m.dirs));
  const up = worldToScreen(v.cam, x, UNITS[u.kind].air ? y - AIR_RISE : y);
  s.body.draw(ctx, frame, up.x, up.y, zoom, tint(s.body));
  if (s.turret) s.turret.draw(ctx, dirIndex(u.turret, s.turret.manifest.dirs), up.x, up.y, zoom, tint(s.turret));
  if (a.rotor) rotor(ctx, up.x, up.y - HUB * CELL_PX * zoom * UP, zoom, v.time, u.id);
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
  const a = UNIT_ART[u.kind];
  const body = v.store.ready(a.body);
  const lead = a.leader ? v.store.ready(a.leader) : null;
  const r = contactRadius(u.kind) * CELL_PX * v.cam.zoom;
  for (const s of figureSpots(u, x, y, v.time)) {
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
  const frame = poseFrame(body.manifest, unitPose(u, v.time), dirIndex(bodyFacing(u), body.manifest.dirs));
  const own = a.shadow ? v.store.ready(a.shadow) : null;
  if (own) own.draw(g, frame % own.manifest.frames.length, p.x, p.y, zoom);
  if (a.shadow) return;
  body.drawShadow(g, frame, p.x, p.y, zoom);
  const turret = a.turret ? v.store.ready(a.wear ? worn(a.turret, 0) : a.turret) : null;
  if (turret) turret.drawShadow(g, dirIndex(u.turret, turret.manifest.dirs), p.x, p.y, zoom);
}
