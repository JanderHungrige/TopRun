import { UNIT_ART, worn } from '../../data/rts/art';
import { WEAR_FADE, type CamoScheme, type Wear } from '../../data/rts/camo';
import { UNITS } from '../../data/rts/match-kinds';
import { dirIndex } from '../../game/rts/facing';
import type { Unit } from '../../game/rts/match';
import { AIR_RISE } from '../../game/rts/match-intent';
import { CELL_PX, DEPTH, PITCH_DEG, worldToScreen, type Camera } from '../../game/rts/view';
import { unitPose } from './art-pose';
import { poseFrame, type Sheet } from './sheet';
import type { SheetStore } from './sheet-store';

// A unit from its Blender sheets (doc 145): a flier's shadow on the ground, the body in its pose and heading (a
// vehicle's hull), the turret at its own heading, and a gunship's rotor. Camo-masked sheets draw from a copy tinted
// with the scheme. Returns false while a sheet is still loading, and the caller draws the stand-in.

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

function sheetsOf(v: ArtView, u: Unit, wear: Wear): { body: Sheet; turret: Sheet | null; shadow: Sheet | null } | null {
  const a = UNIT_ART[u.kind];
  const body = v.store.ready(a.wear ? worn(a.body, wear) : a.body);
  const turret = a.turret ? v.store.ready(a.wear ? worn(a.turret, wear) : a.turret) : null;
  const shadow = a.shadow ? v.store.ready(a.shadow) : null;
  if (!body || (a.turret && !turret) || (a.shadow && !shadow)) return null;
  return { body, turret, shadow };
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

/** Draws the unit at (x, y) on the map with the given wear; false if its sheets are not in yet. */
export function drawUnitArt(ctx: CanvasRenderingContext2D, v: ArtView, u: Unit, x: number, y: number, wear: Wear): boolean {
  const s = sheetsOf(v, u, wear);
  if (!s) return false;
  const a = UNIT_ART[u.kind];
  const zoom = v.cam.zoom;
  const fade = a.wear ? WEAR_FADE[wear] ?? 0 : 0;
  const tint = (sh: Sheet): HTMLCanvasElement | undefined => (a.tint ? sh.tinted(v.scheme.id, v.scheme, fade) ?? undefined : undefined);
  const m = s.body.manifest;
  const frame = poseFrame(m, unitPose(u, v.time), dirIndex(bodyFacing(u), m.dirs));
  const g = worldToScreen(v.cam, x, y);
  if (s.shadow) s.shadow.draw(ctx, frame % s.shadow.manifest.frames.length, g.x, g.y, zoom);
  const up = UNITS[u.kind].air ? worldToScreen(v.cam, x, y - AIR_RISE) : g;
  s.body.draw(ctx, frame, up.x, up.y, zoom, tint(s.body));
  if (s.turret) s.turret.draw(ctx, dirIndex(u.turret, s.turret.manifest.dirs), up.x, up.y, zoom, tint(s.turret));
  if (a.rotor) rotor(ctx, up.x, up.y - HUB * CELL_PX * zoom * UP, zoom, v.time, u.id);
  return true;
}
