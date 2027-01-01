import { calibreOf } from '../../data/rts/calibres';
import { bursts } from '../../game/rts/bursts';
import type { MatchEvent } from '../../game/rts/match';
import { CELL_PX, DEPTH, worldToScreen, type Camera } from '../../game/rts/view';
import { drawRoleFx, isRoleFx, ROLE_LIFE, roleFxOf, type RoleFx } from './roles-look';
import { drawLightFx, isLightFx, LIGHT_LIFE, type LightFx } from './steward-look';
import { drawFireFx, FIRE_LIFE, isFireFx, type FireFx } from './fire-look';
import { drawPackFx, isPackFx, PACK_LIFE, type PackFx } from './pack-fx';
import { BEAM_LIFE, drawBeamFx, isBeamFx, type BeamFx } from './beam-fx';
import { drawIceFx, ICE_LIFE, isIceFx, type IceFx } from './ice-fx';
import { drawShellFx, isShellFx, SHELL_LIFE, type ShellFx } from './shell-fx';
import { BROOD_LIFE, drawBroodFx, isBroodFx, type BroodFx } from './brood-fx';

// Shots and deaths in the match (docs 127, 129, 138, 152, 155), the Stewards' flashes (doc 166) and the new roles'
// flares and heals (doc 171), wave 14's flame and mortar shell (doc 191), wave 16's Warpack shots (doc 202), wave 17's
// Steward beams (doc 207), wave 18's Swarm shots (doc 212), the Ice Hewers' (doc 276): short-lived effects made from the match's events, in world
// positions.

type ShotFx =
  | 'rifle' | 'mg' | 'cannon' | 'flak' | 'acid' | 'melee' | 'rocket' | 'charge' | 'puff' | 'blast' | 'ping' | 'pingAttack'
  | 'beam' | 'orb' | 'promo';
type FxKind = ShotFx | LightFx | RoleFx | FireFx | PackFx | BeamFx | BroodFx | IceFx | ShellFx;

interface Fx {
  kind: FxKind;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  age: number;
  life: number;
  /** When it is over: a shell's flight ends where its burst begins (doc 277). */
  end: number;
}

const LIFE: Readonly<Record<FxKind, number>> = {
  rifle: 0.08, mg: 0.05, cannon: 0.35, flak: 0.4, acid: 0.3, melee: 0.15, rocket: 0.3, charge: 0.7, puff: 0.6, blast: 1.1,
  ping: 0.5, pingAttack: 0.5, beam: 0.1, orb: 0.8, promo: 1.6, ...LIGHT_LIFE, ...ROLE_LIFE, ...FIRE_LIFE, ...PACK_LIFE, ...BEAM_LIFE, ...BROOD_LIFE, ...ICE_LIFE,
  ...SHELL_LIFE,
};
const MAX = 400;
const RISE = 0.25; // cells: shots fly from a unit's middle, not its feet
const SPREAD = 0.4; // cells round a squad's middle its figures fire from
const TRACER = 0.1; // seconds a shell that lands at once is seen on its way

/** The Stewards' flash an event shows, if any (doc 166); a coat of ice chips and shatters, a horn rings (doc 276). */
function lightOf(e: MatchEvent): LightFx | IceFx | null {
  if (e.type === 'horn') return 'horn';
  if (e.type === 'shield' && e.ice) return e.broke ? 'shatter' : 'chip';
  if (e.type === 'shield') return e.broke ? 'shieldBreak' : 'shield';
  if (e.type === 'rift') return 'riftOpen';
  return e.type === 'stepped' || e.type === 'renewed' ? e.type : null;
}

export class MatchFx {
  private list: Fx[] = [];

  add(e: MatchEvent): void {
    if (this.list.length >= MAX) return;
    if (e.type === 'shot') this.volley(e);
    if (e.type === 'death' && !bursts(e)) this.push(e.building ? 'blast' : 'puff', e.x, e.y, e.x, e.y);
    if (e.type === 'bridge' && !e.up) this.push('blast', e.x, e.y, e.x, e.y); // a bridge blown (doc 185)
    if (e.type === 'ranked' && e.side === 0) this.push('promo', e.x, e.y, e.x + e.rank, e.y); // doc 232
    const light = lightOf(e);
    if (light && 'x' in e) this.push(light, e.x, e.y, e.x, e.y);
    const role = roleFxOf(e);
    if (role) this.push(role.kind, ...role.ends);
  }

  /** A shot, or a squad's volley: a tracer from each figure that fired, from round the squad's middle (doc 152). */
  private volley(e: Extract<MatchEvent, { type: 'shot' }>): void {
    const lands = e.air ? null : calibreOf(e.look, e.by);
    if (e.look === 'cannon' && lands) return this.shell(e, lands.calibre === 'gun155', Math.max(TRACER, lands.flight));
    const end = lands ? Math.max(TRACER, lands.flight + (e.look === 'salvo' ? 0.18 : 0)) : undefined;
    for (let i = 0; i < e.n; i++) {
      const [ox, oy] = i === 0 ? [0, 0] : [Math.sin(i * 2.4) * SPREAD, Math.cos(i * 2.4) * SPREAD];
      this.push(e.look, e.x0 + ox, e.y0 + oy - RISE, e.x1 + ox * 0.3, e.y1 + oy * 0.3 - RISE, end);
    }
  }

  /** A gun's round: the flash at its muzzle, where its barrel points just now, and the shell on its way (doc 277). */
  private shell(e: Extract<MatchEvent, { type: 'shot' }>, big: boolean, flight: number): void {
    const [x, y] = e.barrel === undefined ? [e.x1, e.y1] : [e.x0 + Math.sin(e.barrel), e.y0 - Math.cos(e.barrel)];
    this.push(big ? 'muzzleBig' : 'muzzle', e.x0, e.y0 - RISE, x, y - RISE);
    this.push(big ? 'howitzer' : 'round', e.x0, e.y0 - RISE, e.x1, e.y1, flight);
  }

  /** Marks where an order was given (a move, or an attack in red). */
  ping(x: number, y: number, attack: boolean): void {
    this.push(attack ? 'pingAttack' : 'ping', x, y, x, y);
  }

  private push(kind: FxKind, x0: number, y0: number, x1: number, y1: number, end = LIFE[kind]): void {
    this.list.push({ kind, x0, y0, x1, y1, age: 0, life: LIFE[kind], end });
  }

  update(dt: number): void {
    for (const f of this.list) f.age += dt;
    if (this.list.some((f) => f.age >= f.end)) this.list = this.list.filter((f) => f.age < f.end);
  }

  draw(ctx: CanvasRenderingContext2D, cam: Camera): void {
    ctx.save();
    for (const f of this.list) drawOne(ctx, cam, f);
    ctx.restore();
  }
}

type Pt = { x: number; y: number };

type FamilyFx = RoleFx | FireFx | PackFx | BeamFx | BroodFx | IceFx | ShellFx;

/** The shots kept in their own files (roles, fire, shells, the Warpacks', the Stewards', the Swarm's and the Ice Hewers'), drawn; false if not
 * one of them. */
function familyFx(ctx: CanvasRenderingContext2D, kind: Fx['kind'], a: Pt, b: Pt, k: number, s: number): kind is FamilyFx {
  if (isRoleFx(kind)) drawRoleFx(ctx, kind, a.x, a.y, b.x, b.y, k, s);
  else if (isFireFx(kind)) drawFireFx(ctx, kind, a.x, a.y, b.x, b.y, k, s);
  else if (isPackFx(kind)) drawPackFx(ctx, kind, a.x, a.y, b.x, b.y, k, s);
  else if (isBeamFx(kind)) drawBeamFx(ctx, kind, a.x, a.y, b.x, b.y, k, s);
  else if (isBroodFx(kind)) drawBroodFx(ctx, kind, a.x, a.y, b.x, b.y, k, s);
  else if (isIceFx(kind)) drawIceFx(ctx, kind, a.x, a.y, b.x, b.y, k, s);
  else if (isShellFx(kind)) drawShellFx(ctx, kind, a, b, k, s);
  else return false;
  return true;
}

function drawOne(ctx: CanvasRenderingContext2D, cam: Camera, f: Fx): void {
  const a = worldToScreen(cam, f.x0, f.y0);
  const b = worldToScreen(cam, f.x1, f.y1);
  const k = f.age / f.life;
  const s = CELL_PX * cam.zoom;
  if (isLightFx(f.kind)) return drawLightFx(ctx, f.kind, a.x, a.y, k, s);
  if (familyFx(ctx, f.kind, a, b, k, s)) return;
  switch (f.kind) {
    case 'rifle':
      return line(ctx, a.x, a.y, b.x, b.y, 'rgba(255,230,140,0.9)', 1.5);
    case 'mg':
      return line(ctx, a.x + (b.x - a.x) * 0.4, a.y + (b.y - a.y) * 0.4, b.x, b.y, 'rgba(255,210,110,0.95)', 1.2);
    case 'flak':
      if (k < 0.15) line(ctx, a.x, a.y, b.x, b.y, 'rgba(255,220,150,0.7)', 1.2);
      return blob(ctx, b.x, b.y, s * (0.15 + 0.3 * k), `rgba(70,64,58,${0.75 * (1 - k)})`);
    case 'cannon':
      if (k < 0.3) line(ctx, a.x, a.y, b.x, b.y, 'rgba(255,190,90,0.9)', 2.5);
      return blob(ctx, b.x, b.y, s * (0.2 + 0.35 * k), `rgba(255,${160 - 100 * k},60,${0.8 * (1 - k)})`);
    case 'acid':
      return blob(ctx, a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k - Math.sin(k * Math.PI) * s * 0.6, s * 0.1, 'rgba(140,255,90,0.95)');
    case 'melee':
      return blob(ctx, b.x, b.y, s * 0.12 * (1 + k), `rgba(255,255,220,${1 - k})`);
    case 'beam': // a Steward beam: thin magenta with a white core (doc 166)
      line(ctx, a.x, a.y, b.x, b.y, `rgba(255,63,191,${0.9 * (1 - k)})`, 3);
      return line(ctx, a.x, a.y, b.x, b.y, `rgba(255,235,250,${1 - k})`, 1);
    case 'orb': // a seer's light orb: slow and high, then a burst (doc 160)
      if (k > 0.85) return blob(ctx, b.x, b.y, s * (0.25 + (k - 0.85) * 3), `rgba(255,90,210,${(1 - k) * 6})`);
      return blob(ctx, a.x + (b.x - a.x) * (k / 0.85), a.y + (b.y - a.y) * (k / 0.85) - Math.sin((k / 0.85) * Math.PI) * s * 1.6, s * 0.13, 'rgba(255,120,220,0.95)');
    case 'charge': // a Warpack charge: slow, high, glowing orange, then a burst (doc 155)
      if (k > 0.8) return blob(ctx, b.x, b.y, s * (0.2 + (k - 0.8) * 2), `rgba(255,140,40,${(1 - k) * 4})`);
      return blob(ctx, a.x + (b.x - a.x) * (k / 0.8), a.y + (b.y - a.y) * (k / 0.8) - Math.sin((k / 0.8) * Math.PI) * s, s * 0.11, 'rgba(255,150,50,0.95)');
    case 'rocket': {
      const [x, y] = [a.x + (b.x - a.x) * Math.min(1, k * 1.5), a.y + (b.y - a.y) * Math.min(1, k * 1.5)];
      line(ctx, a.x + (x - a.x) * 0.3, a.y + (y - a.y) * 0.3, x, y, `rgba(190,180,170,${0.6 * (1 - k)})`, 2.5);
      return k < 0.66 ? blob(ctx, x, y, s * 0.07, 'rgba(255,220,120,0.95)') : blob(ctx, b.x, b.y, s * 0.3 * k, `rgba(255,150,60,${1 - k})`);
    }
    case 'puff':
      return blob(ctx, a.x, a.y - s * 0.3 * k, s * (0.2 + 0.4 * k), `rgba(120,100,80,${0.6 * (1 - k)})`);
    case 'ping':
    case 'pingAttack':
      return ring(ctx, a.x, a.y, s * (0.15 + 0.35 * k), f.kind === 'ping' ? `rgba(110,255,140,${1 - k})` : `rgba(255,90,90,${1 - k})`);
    case 'blast':
      return blast(ctx, a.x, a.y, k, s);
    case 'promo':
      return chevrons(ctx, a.x, a.y - s * (0.7 + 0.5 * k), Math.round(f.x1 - f.x0), Math.min(1, (1 - k) * 2.5));
    default:
      throw new Error(`unhandled: ${f.kind satisfies never}`);
  }
}

/** A squad's new rank: its chevrons rise over it (doc 232). */
function chevrons(ctx: CanvasRenderingContext2D, x: number, y: number, n: number, alpha: number): void {
  for (let i = 0; i < n; i++) {
    for (const [color, w] of [['rgba(20,16,8,', 6], ['rgba(255,214,90,', 3]] as const) {
      ctx.strokeStyle = `${color}${alpha})`;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x - 9, y - i * 8);
      ctx.lineTo(x, y - 6 - i * 8);
      ctx.lineTo(x + 9, y - i * 8);
      ctx.stroke();
    }
  }
}

/** A barrel runner's blast: a cloud of smoke rising over a short burst of fire. */
function blast(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, s: number): void {
  blob(ctx, x, y - s * 0.6 * k, s * (0.6 + 1.4 * k), `rgba(70,60,55,${0.7 * (1 - k)})`);
  if (k < 0.4) blob(ctx, x, y, s * (0.5 + k * 1.5), `rgba(255,170,60,${0.9 * (1 - k / 0.4)})`);
}

function line(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, color: string, w: number): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * DEPTH, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function blob(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * Math.max(DEPTH, 0.75), 0, 0, Math.PI * 2);
  ctx.fill();
}
