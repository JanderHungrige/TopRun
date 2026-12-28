import { RADIAL_CHOICES, RADIAL_IN, RADIAL_OUT, radialCentre, radialOrders, wedgeAngle, wedgeAt, type RadialChoice } from '../../game/rts/radial';
import { screenToWorld, type Point } from '../../game/rts/view';
import { t } from '../../i18n/i18n';
import type { UiKey } from '../../i18n/ui-en';
import { text } from '../../render/text';
import { order, type Session } from './match-session';
import type { Tap } from './touch-camera';

// The touch radial in the match (doc 178): a long press on the field opens five big orders around the finger; the
// core slows time while it is open. The rules are in src/game/rts/radial.ts.

type Ctx = CanvasRenderingContext2D;

/** An open ring: its centre, the press point on screen and on the ground. */
export interface Radial {
  c: Point;
  p: Point;
  at: Point;
}

const LABEL: Readonly<Record<RadialChoice, UiKey>> = {
  attack: 'rts.r.attack', move: 'rts.r.move', retreat: 'rts.r.retreat', stop: 'rts.r.stop', army: 'rts.r.army',
};
const TINT: Readonly<Record<RadialChoice, string>> = {
  attack: '#ef6a4f', move: '#5fd0f0', retreat: '#f2a848', stop: '#b4bcc8', army: '#ffc83d',
};
const MID = (RADIAL_IN + RADIAL_OUT) / 2;

/** A long press on the open field opens the ring (the caller has ruled out the HUD, the panel and placing). */
export function openRadial(s: Session, p: Tap): Radial | null {
  if (!p.long || p.alt || s.mode.type !== 'normal') return null;
  return { c: radialCentre(p), p: { x: p.x, y: p.y }, at: screenToWorld(s.cam, p.x, p.y) };
}

/** A tap while the ring is open: the wedge's order, if any; the caller closes the ring either way. */
export function radialTap(s: Session, r: Radial, p: Point): void {
  const w = wedgeAt(r.c, p);
  if (!w || w === 'cancel') return;
  const { ids, commands } = radialOrders(s.m, s.selected, w, r.at);
  if (commands.length === 0) return;
  s.selected = ids;
  for (const c of commands) order(s, c);
  const first = commands[0];
  if (first && 'x' in first) s.fx.ping(first.x, first.y, w === 'attack' || w === 'army');
}

export function drawRadial(ctx: Ctx, r: Radial, time: number): void {
  ctx.save();
  marker(ctx, r, time);
  RADIAL_CHOICES.forEach((choice, i) => wedge(ctx, r.c, i, choice));
  ctx.fillStyle = 'rgba(14,20,30,0.9)';
  ctx.beginPath();
  ctx.arc(r.c.x, r.c.y, RADIAL_IN - 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e8eef6';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (const [dx, dy] of [[-1, -1], [1, -1]] as const) {
    ctx.moveTo(r.c.x + dx * 12, r.c.y + dy * 12);
    ctx.lineTo(r.c.x - dx * 12, r.c.y - dy * 12);
  }
  ctx.stroke();
  ctx.restore();
  text(ctx, t('rts.r.slow'), r.c.x, r.c.y - RADIAL_OUT - 10, { size: 15, align: 'center', color: '#e8eef6', display: true, shadow: true });
}

/** Where the order goes: a pulsing ring at the press point, a dashed line to it when the ring was moved inward. */
function marker(ctx: Ctx, r: Radial, time: number): void {
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(r.p.x, r.p.y, 12 + Math.sin(time * 6) * 3, 0, Math.PI * 2);
  ctx.stroke();
  if (Math.hypot(r.p.x - r.c.x, r.p.y - r.c.y) < RADIAL_IN) return;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(r.c.x, r.c.y);
  ctx.lineTo(r.p.x, r.p.y);
  ctx.stroke();
  ctx.setLineDash([]);
}

function wedge(ctx: Ctx, c: Point, i: number, choice: RadialChoice): void {
  const half = Math.PI / RADIAL_CHOICES.length - 0.03;
  const a = wedgeAngle(i) - Math.PI / 2; // canvas angles start at 3 o'clock
  ctx.beginPath();
  ctx.arc(c.x, c.y, RADIAL_OUT, a - half, a + half);
  ctx.arc(c.x, c.y, RADIAL_IN, a + half, a - half, true);
  ctx.closePath();
  ctx.fillStyle = 'rgba(14,20,30,0.86)';
  ctx.fill();
  ctx.strokeStyle = TINT[choice];
  ctx.lineWidth = 3;
  ctx.stroke();
  const x = c.x + Math.cos(a) * MID;
  const y = c.y + Math.sin(a) * MID;
  const lines = t(LABEL[choice]).split(' '); // two words go on two lines, to fit the wedge
  const top = y + 20 - (lines.length - 1) * 8;
  icon(ctx, choice, x, top - 34, TINT[choice]);
  lines.forEach((l, j) => text(ctx, l, x, top + j * 17, { size: 15, align: 'center', color: TINT[choice], display: true, maxWidth: 100 }));
}

/** A small sign for each order, drawn in its tint. */
function icon(ctx: Ctx, choice: RadialChoice, x: number, y: number, tint: string): void {
  ctx.strokeStyle = tint;
  ctx.fillStyle = tint;
  ctx.lineWidth = 3;
  ctx.beginPath();
  switch (choice) {
    case 'attack': // a crosshair
      ctx.arc(x, y, 10, 0, Math.PI * 2);
      for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]] as const) {
        ctx.moveTo(x + dx * 5, y + dy * 5);
        ctx.lineTo(x + dx * 15, y + dy * 15);
      }
      return void ctx.stroke();
    case 'move': // a chevron
      ctx.moveTo(x - 8, y - 10);
      ctx.lineTo(x + 6, y);
      ctx.lineTo(x - 8, y + 10);
      return void ctx.stroke();
    case 'retreat': // the HQ's roof and walls
      ctx.moveTo(x - 12, y);
      ctx.lineTo(x, y - 11);
      ctx.lineTo(x + 12, y);
      ctx.moveTo(x - 8, y - 2);
      ctx.lineTo(x - 8, y + 10);
      ctx.lineTo(x + 8, y + 10);
      ctx.lineTo(x + 8, y - 2);
      return void ctx.stroke();
    case 'stop': // a square
      return void ctx.fillRect(x - 9, y - 9, 18, 18);
    case 'army': // three chevrons, a rank badge
      for (const dy of [-8, 0, 8]) {
        ctx.moveTo(x - 11, y + dy + 4);
        ctx.lineTo(x, y + dy - 3);
        ctx.lineTo(x + 11, y + dy + 4);
      }
      return void ctx.stroke();
    default:
      throw new Error(`unhandled: ${choice satisfies never}`);
  }
}
